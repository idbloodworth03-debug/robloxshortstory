"""Every overlay and caption of one video, per frame, in the B2 compositing order (screen overlays, then the spoken
captions on top; in-world tracked text goes on the picture before the edit fx).

    from overlays.layer import Layer
    L = Layer(resolved, tracks, fx, carry)   # tracks: {shot: tracks.json}; fx: post.edit_fx.EditFx; carry: carry.yaml
    L.world(img, fi)                          # in-world text onto the clip frame (source pixels), before fx.picture
    rgba, boxes = L.screen(fi, win)           # the screen layer of frame fi (None when empty) + its layout boxes
    L.records()                               # captions + overlay specs for edit/captions.json

Box: {name, kind (caption | sfx_caption | overlay | endcard | tracked | ring), group, box [x0 y0 x1 y1], settled}.
"""
import math

from PIL import Image

from overlays.captions import Captions
from overlays.draw import Draw, ring
from overlays.kinds import EndCard, ListOverlay, SfxCaption, TrackedText, make


class Env:
    """What overlays need to know about the video and the frame: timing, the safe zone, tracked boxes on screen."""

    def __init__(self, resolved, tracks, fx, carry):
        self.r, self.cfg, self.spec, self.timeline = resolved, resolved['cfg'], resolved['spec'], resolved['timeline']
        tl = self.timeline
        self.fps, self.W, self.H, self.N = tl['fps'], tl['w'], tl['h'], tl['frames']
        z = self.cfg['safeZone'][tl.get('aspect', '9:16')]
        self.safe = (z['x'][0], z['y'][0], z['x'][1], z['y'][1])
        self.caption_band = tuple(z.get('captionBand') or ())  # (y0, y1): where spoken captions sit
        self.tracks, self.fx, self.carry = tracks, fx, carry or {}
        self.cast = resolved.get('cast') or {}
        self.freeze_hide = set(fx.freeze_cfg.get('hide', [])) if fx.freeze else set()
        self.keep_parts = self.cfg.get('captions', {}).get('keepClear', ['features'])
        self.overlays = []
        self._kc = {}

    def fr(self, t):
        return int(math.floor(t * self.fps + 0.5 + 1e-7))

    def shot_of(self, fi):
        return next((s for s in self.timeline['shots'] if s['f0'] <= fi < s['f1']), self.timeline['shots'][-1])

    def shot_at(self, fi):
        return self.shot_of(fi)['id']

    def shot_start(self, fi):
        return self.shot_of(fi)['f0']

    def beat_end_frame(self, fi):
        t = fi / self.fps
        b = next((b for b in self.timeline['beats'] if b['start'] <= t + 1e-6 < b['end']), self.timeline['beats'][-1])
        return b['f1']

    def track_src(self, shot, lf, name):
        objs = (self.tracks.get(shot) or {}).get('objects') or {}
        v = objs.get(name)
        if not v:
            return None
        v = v[min(max(lf, 0), len(v) - 1)]
        if not v:
            return None
        return list(v) if len(v) == 4 else [v[0], v[1], v[0], v[1]]

    def track(self, fi, name, win=None):
        shot, lf = self.fx.src(fi)
        b = self.track_src(shot, lf, name)
        return self.fx.to_screen(fi, b, win) if b else None

    def keep_clear(self, fi, heads=False):
        """Screen boxes of the keep-clear parts (cfg.captions.keepClear, default faces) of every cast member on frame fi;
        heads=True adds the heads (stamps and sound captions never go over heads)."""
        k = (fi, heads)
        if k not in self._kc:
            if len(self._kc) > 4000:
                self._kc.clear()
            parts = list(self.keep_parts) + (['head'] if heads else [])
            out = []
            for who in self.cast:
                for p in parts:
                    b = self.track(fi, f'{who}.{p}')
                    if b and b[2] > b[0] and b[3] > b[1]:
                        out.append(b)
            self._kc[k] = out
        return self._kc[k]

    def overlay_up(self, type_, fi):
        return any(o.s.get('type') == type_ and o.active(fi) for o in self.overlays)

    def end_card_up(self, fi):
        return any(isinstance(o, EndCard) and o.f0 <= fi < o.f1 for o in self.overlays)

    def document_bottom(self, fi):
        """The bottom of a list/document overlay up on frame fi (captions go below it), else 0."""
        return max([o.bottom() for o in self.overlays if isinstance(o, ListOverlay) and o.f0 <= fi < o.f1] or [0])


class Layer:
    def __init__(self, resolved, tracks, fx, carry=None):
        self.env = env = Env(resolved, tracks, fx, carry)
        self.d = Draw(resolved)
        self.problems = []
        allowed = set(resolved['cfg'].get('overlays', {}).get('use') or [])
        for i, s in enumerate(resolved['spec'].get('overlays') or []):
            try:
                o = make(s, env, self.d, i)
            except Exception as e:  # a bad overlay spec is a problem, not a crash: the rest of the video still builds
                self.problems.append(f'overlays[{i}] ({s.get("type")}): {e}')
                continue
            if allowed and s.get('type') not in allowed:
                self.problems.append(f"overlays[{i}]: type {s.get('type')!r} is not in this format's overlays.use")
            env.overlays.append(o)
        self.caps = Captions(resolved, env, self.d)
        self.problems += [p for p in self.caps.problems if not p.startswith('note:')]
        self.notes = [p for p in self.caps.problems if p.startswith('note:')] + list(fx.problems)
        # F5: a sound caption ends early at the next hit or spoken caption
        sfx = [o for o in env.overlays if isinstance(o, SfxCaption)]
        starts = [c['f0'] for c in self.caps.chunks if c['f1'] > c['f0']] + [o.f0 for o in sfx]
        for o in sfx:
            o.end_early([f for f in starts if f != o.f0])
        self.world_ovs = [o for o in env.overlays if isinstance(o, TrackedText)]
        self.screen_ovs = [o for o in env.overlays if not isinstance(o, TrackedText)]

    def world(self, img, fi):
        """In-world tracked text onto the clip frame (source pixels). Returns [box] in source pixels."""
        shot, lf = self.env.fx.src(fi)
        out = []
        for o in self.world_ovs:
            if o.active(fi):
                b = o.draw_world(img, fi, shot, lf)
                if b:
                    out.append((o.name, b))
        return out

    def screen(self, fi, win, world_boxes=()):
        """The screen layer for frame fi: the freeze ring (edit fx), the overlays, then the spoken captions."""
        env = self.env
        boxes = [{'name': n, 'kind': 'tracked', 'group': None, 'box': env.fx.to_screen(fi, b, win), 'settled': True}
                 for n, b in world_boxes]
        active = [o for o in self.screen_ovs if o.active(fi)]
        rn = env.fx.ring_now(fi, win)
        caps_up = any(c['f0'] <= fi < c['f1'] for c in self.caps.chunks)
        if not active and not caps_up and not rn:
            return None, boxes
        ov = Image.new('RGBA', (env.W, env.H), (0, 0, 0, 0))
        if rn:
            fz = env.fx.freeze['cfg']['ring']
            b = ring(ov, rn[0], rn[1], rn[2], 'red', outline=2, p=rn[3])
            if b:
                boxes.append({'name': 'freeze ring', 'kind': 'ring', 'group': 'freeze', 'box': list(b), 'settled': rn[3] >= 1})
        for o in active:
            boxes += o.draw(ov, fi)
        boxes += self.caps.draw(ov, fi)
        return ov, boxes

    def records(self):
        return {'captions': self.caps.records(), 'problems': self.problems, 'notes': self.notes,
                'overlays': [{'name': o.name, 'type': o.s.get('type'), 'f0': o.f0, 'f1': o.f1,
                              **({'values': o.steps} if hasattr(o, 'steps') else {}),
                              **({'start': o.start} if hasattr(o, 'start') else {})} for o in self.env.overlays]}
