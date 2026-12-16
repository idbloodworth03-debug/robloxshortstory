"""The SFX library: every id in engine/CONTRACTS.md, synthesized locally (modal hits, stick-slip creaks, filtered noise;
ported from tools/animatic/sound_design.py and the Part 4 sfx), seeded and cached.

    from audio import sfx
    x = sfx.make('door.knock', seed=0, params={'count': 3}, cache_dir='cache')   # 48 kHz float
    sfx.IDS, sfx.REGISTRY['boing'].kind ('cue' | 'bed'), sfx.family('step.wood') -> 'step'

Cues come back peak-normalised to 1 (mono, or stereo for moving sounds); beds (ambiences: params.dur seconds) come back
stereo at unit RMS. The mix sets the level. `seed` picks a variation (the same seed is the same sound every build);
`params` are per-id (see each function's docstring). Cache: cache/sfx/<hash>.wav (the key covers id, seed, params and
this code). Unknown ids raise with the list of valid ones.
"""
from pathlib import Path

import numpy as np
import soundfile as sf

from audio import dsp
from audio.dsp import (SR, n_, t_, undb, seeded, minphase, lp, hp, bp, bump, chain, tilt, env_ad, smoothstep, smooth_rand,
                       raised, lay, norm, modal, dense_modes, click, crackle, shaped_noise, friction, sub_thump, additive,
                       saturate, fit, unit_rms)

HERE = Path(__file__).resolve().parent
CODE = dsp.code_hash(HERE / 'sfx.py', HERE / 'dsp.py')


class Entry:
    def __init__(self, fn, kind, doc):
        self.fn, self.kind, self.doc = fn, kind, doc


REGISTRY = {}


def sound(sid, kind='cue'):
    def deco(fn):
        REGISTRY[sid] = Entry(fn, kind, (fn.__doc__ or '').strip().split('\n')[0])
        return fn
    return deco


def family(sid):
    return sid.split('.')[0] if '.' in sid else sid


# ----------------------------------------------------------------------------- materials: modes (Hz, decay s, amp)
DOOR = [(68, .10, .5), (112, .085, .85), (165, .07, 1.0), (228, .055, .85), (297, .045, .7), (386, .036, .55), (512, .028, .45),
        (660, .022, .34), (845, .017, .25), (1090, .013, .17), (1420, .010, .11), (1850, .008, .07), (2400, .006, .045)]
THOCK = [(150, .11, .8), (196, .10, 1.0), (248, .085, .95), (312, .07, .8), (395, .055, .6), (505, .04, .45)]
FLOOR = [(58, .09, .55), (91, .075, 1.0), (137, .06, .9), (204, .045, .7), (298, .035, .5), (430, .026, .35), (620, .019, .22),
         (890, .013, .12), (1300, .009, .07)]
LOWFLOOR = [(48, .14, .7), (74, .12, 1.0), (108, .1, .9), (152, .08, .75), (214, .06, .55), (300, .045, .4), (420, .032, .25),
            (600, .022, .14), (850, .015, .08)]
TILE = [(380, .012, .6), (900, .009, 1.0), (1800, .006, .7), (3300, .004, .4)]
CONCRETE = [(240, .008, .6), (520, .006, 1.0), (1100, .004, .7), (2300, .003, .4)]
LATCH = [(2300, .008, 1.0), (3600, .006, .7), (5200, .004, .4)]
TONGUE = [(1900, .010, 1.0), (3150, .007, .8), (4600, .005, .5), (6800, .003, .3)]
BRASS_KNOB = [(760, .02, 1.0), (1230, .016, .8), (1880, .012, .6), (2650, .009, .45), (3420, .007, .3), (4700, .005, .18),
              (215, .03, .3), (330, .025, .25)]
DESK = [(85, .08, .8), (130, .07, 1.0), (190, .05, .8), (270, .04, .6), (390, .03, .4), (560, .02, .25), (800, .014, .15)]
PHONE_BODY = [(240, .010, .7), (520, .008, .6), (1450, .004, .5), (2900, .003, .35)]


def P(p, **defaults):
    return {**defaults, **(p or {})}


def soft(f, d, dur):
    """A damped sine with a 7 ms raised-cosine attack: a round thump with energy a phone speaker plays (E2)."""
    t = t_(n_(dur))
    return np.sin(2 * np.pi * f * t) * np.exp(-t / d) * raised(t, 0.007)


def layered_hit(rng, body_modes, tau, thock_w=1.4, click_band=(900, 6000), click_w=0.8, drive=3.5, sub=None, rattles=2):
    """E2's layered hit: contact click, body resonances, the low-mid thock, small rattles, soft saturation, a separate sub."""
    body = modal(body_modes, 0.7, tau=tau, rng=rng, jitter=(0.015, 0.08, 1.0))
    body = lay((0, body, 1.0), (0, modal(dense_modes(rng, 450, 5000, 28, 0.12), 0.2, tau=tau), 1.0))
    th = norm(modal([(f, d * 2.0, a) for f, d, a in THOCK], 0.8, tau=tau, rng=rng, jitter=(0.02, 0.08, 1.0)))
    mid = lay((0, norm(body), 1.0), (0, th, thock_w), (0, norm(click(rng, 0.0025, click_band)), click_w))
    for dt in rng.uniform(0.004, 0.016, rattles):
        mid = lay((0, mid, 1.0), (dt, norm(modal([(2800, .006, 1), (4400, .004, .7), (6100, .003, .4)], 0.04, tau=1.5e-4,
                                                   rng=rng, jitter=(.05, .1, 1))), 0.06))
    parts = [(0, saturate(mid, drive), 1.0)]
    if sub:
        parts.append((0, sub_thump(*sub), 0.7))
    return norm(lay(*parts))


# ============================================================================ hits
@sound('hit.light')
def hit_light(rng, p):
    """A light tap or knock on wood: knuckle click, a small board's modes, a little thock; no sub."""
    board = [(235, .035, 1.0), (512, .028, .8), (905, .02, .55), (1440, .014, .35), (2100, .01, .2)]
    x = lay((0, norm(modal(board, 0.3, tau=0.7e-3, rng=rng, jitter=(.03, .1, 1))), 1.0),
            (0, norm(click(rng, 0.002, (1200, 7000))), 0.6), (0, norm(soft(rng.uniform(200, 260), 0.03, 0.2)), 0.5))
    return saturate(x, 2.0)


@sound('hit.heavy')
def hit_heavy(rng, p):
    """A big hit on a hollow panel: the full layered hit (click, body, thock, rattles, tanh 3.5) plus a sub thump."""
    return layered_hit(rng, DOOR, 0.8e-3, sub=(62, 42, 0.05, 0.16, 0.8, 2.2))


@sound('hit.thud')
def hit_thud(rng, p):
    """A body hitting a wooden floor: soft heavy contact on low floor modes, cloth, a sub thump, small things jumping."""
    parts = []
    for dt, a in ((0, 1.0), (rng.uniform(0.018, 0.03), 0.7)):
        floor = modal(LOWFLOOR, 0.9, tau=rng.uniform(6e-3, 8e-3), rng=rng, jitter=(.03, .1, 1))
        m = n_(0.15)
        cloth = minphase(rng.standard_normal(m) * env_ad(m, 0.002, 0.035), bp(150, 1500))
        parts += [(dt, norm(floor), a), (dt, norm(cloth), 0.3 * a), (dt, sub_thump(62, 40, 0.05, 0.17, 0.9, drive=1.8), 0.55 * a),
                  (dt, norm(soft(rng.uniform(190, 230), 0.05, 0.3)), 0.5 * a)]
    for _ in range(3):
        f = rng.uniform(1100, 3000)
        parts.append((rng.uniform(0.05, 0.2), norm(modal([(f, .01, 1), (f * 2.3, .006, .5)], 0.06, tau=2e-4)), 0.03))
    return norm(lay(*parts))


@sound('hit.slam')
def hit_slam(rng, p):
    """A hard slam on a desk or table: hard contact on heavy wood, a slap, a sub and a short rattle of things on it."""
    x = lay((0, norm(modal(DESK, 0.6, tau=1.6e-3, rng=rng, jitter=(.02, .1, 1))), 1.0), (0, norm(click(rng, 0.008, (400, 4500))), 0.6),
            (0, norm(soft(240, 0.06, 0.4)), 0.6), (0, sub_thump(75, 45, 0.04, 0.12, 0.6), 0.6),
            *[(rng.uniform(0.02, 0.12), norm(modal([(f, .012, 1), (f * 2.4, .007, .5)], 0.08, tau=2e-4)), 0.08)
              for f in rng.uniform(900, 3500, 5)])
    return saturate(x, 2.5)


# ============================================================================ footsteps, jump, land
def _step(rng, modes, tau, click_band, w, heel_toe=(0.022, 0.042)):
    heel = modal(modes, 0.4, tau=tau * rng.uniform(0.9, 1.15), rng=rng, jitter=(.04, .1, 1.5))
    toe = modal(modes, 0.3, tau=tau * 0.7 * rng.uniform(0.9, 1.15), rng=rng, jitter=(.05, .1, 1.5))
    x = lay((0, norm(heel), 1.0), (rng.uniform(*heel_toe), norm(toe), rng.uniform(0.35, 0.55)),
            (rng.uniform(0, 0.004), norm(click(rng, 0.005, click_band)), 0.18),
            (0, norm(soft(rng.uniform(190, 250), 0.025, 0.12)), 0.35))
    return norm(x) * w


@sound('step.wood')
def step_wood(rng, p):
    """One footstep on a wooden floor (heel, toe, a sole slap); params: weight 0..1."""
    return _step(rng, FLOOR, 3.4e-3, (800, 4500), P(p, weight=1.0)['weight'])


@sound('step.tile')
def step_tile(rng, p):
    """One footstep on hard tile: brighter, shorter, a crisp sole tick; params: weight."""
    return _step(rng, TILE + FLOOR[3:6], 1.2e-3, (1500, 8000), P(p, weight=1.0)['weight'], (0.018, 0.03))


@sound('step.concrete')
def step_concrete(rng, p):
    """One footstep on concrete or a sidewalk: dull, gritty (a little grit crackle); params: weight."""
    x = _step(rng, CONCRETE + LOWFLOOR[4:7], 1.6e-3, (1000, 6000), 1.0, (0.02, 0.035))
    grit = crackle(0.08, rng, 900, (2000, 9000), sigma=0.8) * np.exp(-t_(n_(0.08)) / 0.03)
    return norm(lay((0, x, 1.0), (0.003, norm(grit), 0.25))) * P(p, weight=1.0)['weight']


@sound('step.grass')
def step_grass(rng, p):
    """One footstep on grass: blades crushed (soft crackle 1-7 kHz) over a soft low thump; params: weight."""
    n = n_(0.22)
    t = t_(n)
    rate = 2500 * np.exp(-((t - 0.04) / 0.035) ** 2) + 400 * np.exp(-t / 0.08)
    blades = crackle(0.22, rng, rate, (1000, 7000), sigma=0.7)
    thump = minphase(rng.standard_normal(n_(0.1)) * env_ad(n_(0.1), 0.004, 0.025), bp(80, 500))
    return norm(lay((0, norm(blades), 0.8), (0, norm(thump), 0.7), (0, norm(soft(170, 0.03, 0.15)), 0.4))) * P(p, weight=1.0)['weight']


@sound('jump')
def jump(rng, p):
    """A jump take-off: the soles scuffing off the floor and a short upward cloth whoosh."""
    scuff = friction(0.12, rng, np.full(n_(0.12), 60.0), np.exp(-t_(n_(0.12)) / 0.04), TILE, first_slip=0.8)
    dur = 0.3
    wh = shaped_noise(dur, rng, lambda tt, f: np.exp(-0.5 * (np.log2(np.maximum(f, 20) / (500 * 3 ** (tt / dur))) / 0.8) ** 2))
    wh = norm(wh) * np.sin(np.pi * np.clip(t_(len(wh)) / dur, 0, 1)) ** 1.5
    return norm(lay((0, norm(scuff), 0.7), (0.01, wh, 0.6), (0, norm(soft(220, 0.03, 0.15)), 0.4)))


@sound('land')
def land(rng, p):
    """Landing on both feet: two soft heavy steps a few ms apart, cloth and a small sub."""
    parts = []
    for dt, a in ((0, 1.0), (rng.uniform(0.008, 0.02), 0.8)):
        parts += [(dt, norm(modal(FLOOR, 0.5, tau=rng.uniform(4e-3, 5.5e-3), rng=rng, jitter=(.04, .1, 1))), a),
                  (dt, norm(soft(rng.uniform(200, 240), 0.04, 0.25)), 0.5 * a)]
    m = n_(0.12)
    parts += [(0, norm(minphase(rng.standard_normal(m) * env_ad(m, 0.002, 0.03), bp(200, 2000))), 0.25),
              (0, sub_thump(58, 42, 0.04, 0.1, 0.5, drive=1.6), 0.4)]
    return norm(lay(*parts))


# ============================================================================ the comedy palette
def brassy(f, fc, rng, kmax_hz=6000.0, slope=0.7):
    """A muted brass tone: harmonics of f under a moving low-pass formant fc (both per-sample arrays)."""
    return additive(f, lambda k, fk: k ** -slope / np.sqrt(1 + (fk / fc) ** 4), kmax_hz, rng)


@sound('boing')
def boing(rng, p):
    """A cartoon spring boing: a twangy tone whose pitch wobbles fast and settles, ringing out (about 0.7 s)."""
    dur = 0.7
    n = n_(dur)
    t = t_(n)
    f0 = P(p, hz=190.0)['hz'] * rng.uniform(0.97, 1.03)
    f = f0 * (1 + 0.55 * np.exp(-t / 0.035)) * (1 + 0.12 * np.sin(2 * np.pi * 16 * t) * np.exp(-t / 0.35))
    fc = 900 + 2600 * np.exp(-t / 0.12) * (0.6 + 0.4 * np.sin(2 * np.pi * 16 * t + 1.0))
    x = additive(f, lambda k, fk: k ** -0.8 / np.sqrt(1 + (fk / fc) ** 4), 8000, rng)
    return norm(x) * env_ad(n, 0.003, 0.22) * np.clip((dur - t) / 0.08, 0, 1)


@sound('bwomp')
def bwomp(rng, p):
    """A tiny comedic muted-brass 'bwomp' that opens and closes while its pitch drops; params: dur (0.36)."""
    dur = P(p, dur=0.36)['dur']
    n = n_(dur)
    t = t_(n)
    k = min(1.0, dur / 0.36 * 1.6)
    f = 155 + (207 - 155) * np.exp(-t / (0.09 * k))
    fc = 300 + 1200 * np.exp(-((t - 0.06 * k) / (0.07 * k)) ** 2) + 100 * (t < 0.06 * k)
    rel = min(0.12, dur / 3)
    return norm(brassy(f, fc, rng) * np.minimum(1, t / 0.01) * smoothstep(np.clip((dur - t) / rel, 0, 1)))


@sound('womp')
def womp(rng, p):
    """A tiny, low, sad 'womp' (lower and smaller than the bwomp)."""
    n = n_(0.34)
    t = t_(n)
    f = 82 + (110 - 82) * np.exp(-t / 0.1)
    fc = 220 + 600 * np.exp(-((t - 0.07) / 0.08) ** 2)
    return norm(brassy(f, fc, rng, 4000) * np.minimum(1, t / 0.012) * np.clip((0.34 - t) / 0.14, 0, 1))


@sound('slide.whistle')
def slide_whistle(rng, p):
    """A slide whistle down (0.6 s, 1.9 kHz -> 520 Hz, with breath); params: up (false), glide_at (0: hold the top)."""
    q = P(p, up=False, glide_at=0.0)
    dur, ga = 0.6, q['glide_at']
    t = t_(n_(dur))

    def shape(tt):
        s = np.clip((tt - ga) / (dur - ga), 0, 1)
        return smoothstep(s) * 0.7 + 0.3 * s

    lo_hi = (520, 1900) if q['up'] else (1900, 520)
    fr = lambda tt: lo_hi[0] * (lo_hi[1] / lo_hi[0]) ** shape(tt)
    f = fr(t) * (1 + 0.025 * np.exp(-t / 0.02)) * (1 + 0.008 * np.sin(2 * np.pi * 6 * t))
    tone = additive(f, lambda k, fk: [1.0, 0.12, 0.05][k - 1] if k <= 3 else 0.0, 6000, rng)
    breath = shaped_noise(dur, rng, lambda tt, ff: np.exp(-0.5 * (np.log2(np.maximum(ff, 20) / fr(tt)) / 0.15) ** 2))
    x = norm(tone) + 0.08 * norm(breath)
    return norm(x * np.minimum(1, t / 0.012) * np.clip((dur - t) / 0.05, 0, 1))


@sound('record.scratch')
def record_scratch(rng, p):
    """A vinyl scratch made from our own music (a goofy bed): the record pulled back and pushed, stylus hiss and crackle."""
    from audio import music
    src = dsp.mono(music.render('goofy', 1.0, seed=7)[0])
    dur = 0.3
    n = n_(dur)
    t = t_(n)
    v = np.interp(t, [0, 0.035, 0.09, 0.14, 0.2, 0.26, 0.3], [1.0, -3.0, -1.4, 0.0, 3.2, 1.0, 0.0])
    src = minphase(src, lp(5000, 2))
    pos = n_(0.25) + np.cumsum(v)
    y = np.interp(pos, np.arange(len(src)), src) * (0.3 + 0.7 * np.abs(v) / 3.2)
    hiss = minphase(rng.standard_normal(n), bp(1000, 7000)) * np.abs(v) / 3.2
    x = norm(y) + 0.12 * norm(hiss) + 0.15 * norm(crackle(dur, rng, 60, (1500, 8000)))
    return norm(x * np.minimum(1, t / 0.002) * np.clip((dur - t) / 0.02, 0, 1))


@sound('pop')
def pop(rng, p):
    """A cartoon pop: a tiny bubble burst (a pitch sweep up 300 -> 1400 Hz in 20 ms) and a lip click."""
    n = n_(0.09)
    t = t_(n)
    f = 300 + 1100 * smoothstep(t / 0.02)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ad(n, 0.001, 0.018)
    return norm(lay((0, norm(x), 1.0), (0, norm(click(rng, 0.0008, (2000, 9000))), 0.4)))


@sound('squeak')
def squeak(rng, p):
    """A squeezed rubber toy squeak: a reedy tone rising then falling (about 0.25 s), a little rough."""
    dur = P(p, dur=0.25)['dur']
    n = n_(dur)
    t = t_(n)
    f = 1750 * rng.uniform(0.95, 1.05) * (1 + 0.18 * np.sin(np.pi * np.clip(t / dur, 0, 1))) * (1 + 0.01 * smooth_rand(n, 40, rng))
    x = additive(f, lambda k, fk: 1 / k if k % 2 else 0.5 / k, 9000, rng) * (1 + 0.25 * smooth_rand(n, 90, rng))
    x = minphase(x, chain(bump(2200, 3, 6), bump(3600, 3, 4), lp(9000)))
    return norm(x * raised(t, 0.01) * np.clip((dur - t) / 0.04, 0, 1))


# ============================================================================ UI
@sound('ui.ding')
def ui_ding(rng, p):
    """An app chime: two bell-like notes (D6, then G6)."""
    def note(f, d):
        m = modal([(f, d, 1.0), (2 * f, d * .55, .35), (3 * f, d * .33, .12), (4.16 * f, d * .2, .08)], d * 7)
        return m * np.minimum(1, t_(len(m)) / 0.002)
    return norm(lay((0, note(1174.66, 0.16), 0.8), (0.085, note(1567.98, 0.30), 1.0)))


@sound('ui.notify')
def ui_notify(rng, p):
    """A message notification: two quick glassy notes rising a fifth (E6, B6), 70 ms apart."""
    def note(f, d):
        t = t_(n_(d * 5))
        y = sum(a * np.exp(-t / (d * dd)) * np.sin(2 * np.pi * f * r * t + 0.4 * i) for i, (r, dd, a) in
                enumerate(((1.0, 1.0, 1.0), (2.0, .5, .25), (3.0, .3, .08))))
        return y * raised(t, 0.002)
    return norm(fit(lay((0, note(1318.5, 0.07), 0.8), (0.07, note(1975.5, 0.09), 1.0)), 0.42, 0.06))


@sound('ui.tap')
def ui_tap(rng, p):
    """A fingertip tapping a phone screen: the nail tick on the glass, the pad on the body."""
    glass = [(2950, .0045, 1.0), (4250, .0035, .85), (5600, .003, .6), (7300, .0022, .4), (9100, .0016, .22)]
    return norm(lay((0, norm(modal(glass, 0.04, tau=6e-5, rng=rng, jitter=(.03, .1, 1.5))), 1.0),
                    (0, norm(click(rng, 0.0006, (2500, 10000))), 0.35),
                    (0.0008, norm(modal(PHONE_BODY, 0.05, tau=1.1e-3, rng=rng, jitter=(.04, .1, 1))), 0.55)))


@sound('ui.buzz')
def ui_buzz(rng, p):
    """A wrong-answer buzzer: two raspy tones a semitone apart through a cheap little speaker."""
    dur = 0.42
    n = n_(dur)
    x = np.zeros(n)
    for f0 in (98.0, 103.8):
        x += additive(np.full(n, f0), lambda k, fk: (1 / k if k % 2 else 0.35 / k), 7000, rng)
    x *= np.minimum(1, t_(n) / 0.004) * np.minimum(1, (dur - t_(n)) / 0.02)
    return norm(minphase(x, chain(hp(160, 2), bump(1100, 1.2, 6), lp(4200, 2))))


@sound('ui.cha-ching')
def ui_cha_ching(rng, p):
    """A cash register: the drawer release ('cha') and its bell ('ching', struck twice)."""
    m = n_(0.06)
    cha = lay((0, norm(minphase(rng.standard_normal(m) * env_ad(m, 0.001, 0.025), bp(300, 4500))), 0.7),
              (0, norm(modal([(520, .04, .8), (1300, .03, 1.0), (2400, .02, .6)], 0.2, tau=5e-4, rng=rng)), 0.8),
              *[(t, norm(modal([(f, .01, 1), (f * 1.5, .006, .5)], 0.05, tau=1e-4)), 0.15)
                for t, f in zip(rng.uniform(0, 0.07, 6), rng.uniform(3000, 6000, 6))])
    bell = [(2380, .32, 1.0), (4950, .18, .5), (6310, .12, .35), (8120, .08, .2), (1190, .22, .15)]
    ching = lay((0, modal(bell, 1.6, tau=2e-4, rng=rng), 1.0), (0.011, modal(bell, 1.6, tau=2e-4, rng=rng), 0.5))
    return norm(lay((0, norm(cha), 1.0), (0.06, norm(ching), 0.8)))


@sound('ui.error')
def ui_error(rng, p):
    """A soft UI error: two short rounded beeps stepping down a tritone."""
    def beep(f, d):
        t = t_(n_(d))
        y = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t) + 0.1 * np.sin(6 * np.pi * f * t)
        return y * raised(t, 0.005) * np.clip((d - t) / 0.03, 0, 1)
    return norm(lay((0, beep(622.25, 0.11), 1.0), (0.13, beep(440.0, 0.16), 1.0)))


# ============================================================================ whooshes
def _whoosh(rng, dur, lo, top, end, peak_at, width=0.75):
    def fc(t):
        return lo * (top / lo) ** (t / peak_at) if t < peak_at else top * (end / top) ** ((t - peak_at) / (dur - peak_at))
    x = shaped_noise(dur, rng, lambda t, f: np.exp(-0.5 * (np.log2(np.maximum(f, 20) / fc(t)) / width) ** 2))
    t = t_(len(x))
    a = np.where(t < peak_at, (t / peak_at) ** 1.5, np.clip((dur - t) / (dur - peak_at), 0, 1) ** 1.6)
    x = norm(x * a)
    th = np.pi / 4 + 0.35 * (2 * t / dur - 1)  # it passes across, left to right
    return np.stack([x * np.cos(th), x * np.sin(th)], 1) * np.sqrt(2)


@sound('whoosh.short')
def whoosh_short(rng, p):
    """A fast whoosh for a cut or a quick move (0.48 s), a band sweeping up and down, panned across; params: dur."""
    d = P(p, dur=0.48)['dur']
    return norm(_whoosh(rng, d, 380, 1900, 520, 0.11 * d / 0.48))


@sound('whoosh.long')
def whoosh_long(rng, p):
    """A long, airy whoosh (1.2 s): something big passing; params: dur."""
    d = P(p, dur=1.2)['dur']
    return norm(_whoosh(rng, d, 250, 1500, 300, 0.55 * d, 0.9))


@sound('swish')
def swish(rng, p):
    """A short high swish (an arm, a stick, a cape: 0.18 s, 2-8 kHz)."""
    return norm(_whoosh(rng, 0.18, 1800, 6500, 2500, 0.06, 0.5))


# ============================================================================ heartbeat, stingers, riser
def _lub_dub(rng, gap):
    def thump(f, d, dur):
        m = n_(dur)
        tt = t_(m)
        return np.sin(2 * np.pi * np.cumsum(f * (1 + 0.15 * np.exp(-tt / 0.02))) / SR) * env_ad(m, 0.005, d)
    x = lay((0, thump(52, .08, .4), 1.0), (0, thump(34, .1, .4), 0.5), (0, thump(105, .045, .3), 0.35),
            (gap, thump(64, .06, .3), 0.72), (gap, thump(128, .035, .2), 0.29))
    low = minphase(np.tanh(2.2 * norm(x)), lp(420, 2))
    mid = lay((0, norm(soft(190, .045, .3)), 1.0), (0, norm(soft(255, .03, .25)), 0.45),
              (gap, norm(soft(215, .035, .25)), 0.75), (gap, norm(soft(290, .022, .2)), 0.3))
    return lay((0, norm(low), 1.0), (0, norm(mid), 1.4))


@sound('heartbeat')
def heartbeat(rng, p):
    """Lub-dub heartbeats through the chest (clean 180-290 Hz layer for phones, no noise); params: bpm (72), beats (1),
    level_jitter_db (0.5), gap_jitter (0.05). A run of beats is one continuous take."""
    q = P(p, bpm=72, beats=1, level_jitter_db=0.5, gap_jitter=0.05)
    period = 60.0 / q['bpm']
    gap = min(0.3, 0.35 * period)
    parts = [(i * period, _lub_dub(rng, gap * (1 + rng.normal(0, q['gap_jitter']))), undb(rng.normal(0, q['level_jitter_db'])))
             for i in range(int(q['beats']))]
    return norm(lay(*parts))


def strings(notes, dur, rng, trem_hz=14.0, gliss=None, dyn=None, players=3, kmax_hz=8000.0):
    """A string section playing tremolo: per note several detuned players with vibrato, bow strokes, a violin body."""
    n = n_(dur)
    t = t_(n)
    g = gliss(t) if gliss else 1.0
    d = dyn(t) if dyn else 1.0
    x = np.zeros(n)
    for f0, lvl in notes:
        for _ in range(players):
            f = f0 * g * 2 ** (rng.normal(0, 6) / 1200) * (1 + 0.004 * np.sin(2 * np.pi * rng.uniform(5, 6.2) * t + rng.uniform(0, 6.28)))
            tone = additive(f, lambda k, fk: 1 / k, kmax_hz, rng)
            tp = np.cumsum(trem_hz * (1 + 0.08 * smooth_rand(n, 3, rng))) / SR + rng.uniform(0, 1)
            stroke = 0.35 + 0.65 * (0.5 + 0.5 * np.cos(2 * np.pi * (tp % 1))) ** 3
            bow = minphase(rng.standard_normal(n), bp(2000, 7000)) * stroke
            x += lvl * (norm(tone) + 0.04 * norm(bow)) * stroke
    return minphase(x, chain(bump(290, 2, 4), bump(480, 2, 3), bump(1500, 2, -3), bump(2900, 1.5, 5), lp(9000))) * d


@sound('sting.horror')
def sting_horror(rng, p):
    """The horror stinger: a sharp high string screech sliding up (peak 3.5 dB under) and a deep boom falling 72 -> 30 Hz
    (gently driven, low-passed 160 Hz) ringing about 1 s (E1). Mono, 2 s."""
    dur = 2.0
    n = n_(dur)
    x = strings([(1397.0, 1.0), (1480.0, 0.9), (1568.0, 0.85), (1661.0, 0.8)], dur, rng, trem_hz=22,
                gliss=lambda tt: 2 ** ((-1 + 3 * smoothstep(tt / 0.12)) / 12), players=3, kmax_hz=12000)
    scrape = minphase(rng.standard_normal(n_(0.1)) * env_ad(n_(0.1), 0.002, 0.05), bp(2000, 8000))
    screech = lay((0, norm(x) * env_ad(n, 0.008, 0.35), 1.0), (0, norm(scrape), 0.45))
    boom = minphase(sub_thump(72, 30, 0.45, 0.42, 1.8, drive=1.3, attack=0.004), lp(160, 2))
    m = n_(0.5)
    boom = lay((0, norm(boom), 1.0), (0, norm(minphase(rng.standard_normal(m) * env_ad(m, 0.002, 0.1), lp(400))), 0.35),
               (0, norm(soft(190, 0.12, 0.8)), 0.35))
    return norm(lay((0, norm(screech), float(undb(-3.5))), (0, norm(boom), 1.0)))


def _drum(rng, f0, decay, dur, noise=0.3):
    t = t_(n_(dur))
    f = f0 * (1 + 0.5 * np.exp(-t / 0.015))
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / decay)
    nz = minphase(rng.standard_normal(len(t)) * env_ad(len(t), 0.001, decay * 0.4), bp(f0 * 2, 6000))
    return norm(tone) + noise * norm(nz)


def _cymbal(rng, dur, decay):
    n = n_(dur)
    x = minphase(rng.standard_normal(n), chain(hp(4000, 2), bump(7000, 1, 4), lp(14000, 2))) * env_ad(n, 0.001, decay)
    ring = modal(dense_modes(rng, 3000, 11000, 40, 0.3, q=400, slope=0.2), dur, tau=1e-4)
    return norm(norm(x) + 0.3 * norm(ring))


@sound('sting.comedy')
def sting_comedy(rng, p):
    """A rimshot sting (ba-dum-tss): two tom hits and a cymbal splash."""
    return norm(lay((0, _drum(rng, 160, 0.12, 0.3), 0.9), (0.16, _drum(rng, 115, 0.16, 0.35), 1.0),
                    (0.36, _drum(rng, 200, 0.05, 0.15, 1.2), 0.7), (0.36, _cymbal(rng, 1.2, 0.35), 0.8)))


def piano(f0, dur, rng):
    """A piano note: two detuned stiff strings (inharmonic partials), hammer felt, two-stage decay, a soundboard colour."""
    n = n_(dur)
    t = t_(n)
    B = 0.00025
    x = np.zeros(n)
    for det in (-0.12, 0.12):
        for k in range(1, int(5000 / f0)):
            fk = k * f0 * np.sqrt(1 + B * k * k) + det * k
            ak = abs(np.sin(np.pi * k / 7.3)) / k ** 0.8 / np.sqrt(1 + (fk / 1100) ** 2)
            T1, T2 = 0.6 / (1 + fk / 500), 4.0 / (1 + fk / 400)
            x += ak * (0.6 * np.exp(-t / T1) + 0.4 * np.exp(-t / T2)) * np.sin(2 * np.pi * fk * t + rng.uniform(0, 6.28))
    x = norm(x) * np.minimum(1, t / 0.003)
    m = n_(0.05)
    x[:m] += 0.15 * norm(minphase(rng.standard_normal(m) * env_ad(m, 0.001, 0.02), lp(400)))
    return minphase(x, chain(bump(120, 1, 3), bump(320, 1, 2), bump(800, 1.2, 2), lp(6000)))


@sound('sting.sad')
def sting_sad(rng, p):
    """A sad sting: three soft piano notes falling through a minor chord (E4, C4, A3) over a low A, ringing out."""
    notes = [(0.0, 329.63, 0.8), (0.32, 261.63, 0.8), (0.64, 220.0, 1.0)]
    parts = [(t0, piano(f, 2.2, rng), a) for t0, f, a in notes] + [(0.64, piano(110.0, 2.2, rng), 0.6)]
    return norm(fit(lay(*parts), 2.8, 0.4))


@sound('sting.hype')
def sting_hype(rng, p):
    """A hype hit: a bright brass stab chord (E major), a kick-and-snare hit, a cymbal crash and a sub boom."""
    dur = 1.2
    n = n_(0.5)
    t = t_(n)
    fc = 900 + 3500 * np.exp(-t / 0.08)
    chord = sum(norm(brassy(np.full(n, f), fc, rng, 7000, 0.6)) for f in (164.81, 207.65, 246.94, 329.63))
    chord = chord * env_ad(n, 0.006, 0.18)
    return norm(lay((0, norm(chord), 1.0), (0, _drum(rng, 60, 0.18, 0.5, 0.2), 0.8), (0, _drum(rng, 190, 0.07, 0.25, 1.4), 0.5),
                    (0, _cymbal(rng, dur, 0.45), 0.5), (0, sub_thump(70, 40, 0.06, 0.25, 0.8), 0.6)))


@sound('riser')
def riser(rng, p):
    """A noise riser into a cut (E1: a band climbing 600 Hz -> 7 kHz) with a sine gliding up under it; params: dur (2.0).
    Its end is the sync point's lead-in: place it so it ends on the cut."""
    dur = P(p, dur=2.0)['dur']
    n = n_(dur)
    t = t_(n)
    pr = np.minimum(t / dur, 1.0)
    x = shaped_noise(dur, rng, lambda tt, f: np.exp(-0.5 * (np.log2(np.maximum(f, 20) / (600 * (7000 / 600) ** min(tt / dur, 1.0))) / 0.6) ** 2))
    tone = np.sin(2 * np.pi * np.cumsum(300 * 4 ** pr) / SR)
    return norm((norm(x) + 0.25 * tone) * pr ** 2 * np.clip((dur - t) / 0.01, 0, 1))


# ============================================================================ doors
@sound('door.knock')
def door_knock(rng, p):
    """Knuckle knocks on a hollow door (layered hit + latch rattle + sub); params: count (3), gap (0.22 s), sub (true)."""
    q = P(p, count=3, gap=0.22, sub=True)
    parts = []
    for i in range(int(q['count'])):
        x = layered_hit(rng, DOOR, 1.0e-3, sub=(60, 44, 0.04, 0.12, 0.7, 2.4) if q['sub'] else None)
        parts.append((i * q['gap'] * (1 + rng.normal(0, 0.04)) if i else 0.0, x, float(undb(rng.normal(0, 0.8)))))
    return norm(lay(*parts))


@sound('door.creak')
def door_creak(rng, p):
    """A door creaking open on its hinges (stick-slip through the knob and slab modes, a slow squeal); params: dur (1.3)."""
    dur = P(p, dur=1.3)['dur']
    n = n_(dur)
    t = t_(n)
    rate = 30 + 26 * np.sin(np.pi * t / dur) + 12 * smooth_rand(n, 3, rng)
    amp = smoothstep(t / 0.12) * (1 - smoothstep((t - (dur - 0.25)) / 0.25)) * (0.75 + 0.25 * smooth_rand(n, 5, rng))
    fq = 900 * (1 + 0.08 * t / dur + 0.02 * smooth_rand(n, 4, rng))
    x = friction(dur, rng, rate, amp, BRASS_KNOB[:4] + DOOR[3:8], squeal=(fq, 0.3 * np.clip(smooth_rand(n, 2.5, rng) + 0.4, 0, 1)))
    return norm(lay((0, norm(modal(LATCH, 0.05, tau=2e-4, rng=rng)), 0.4), (0.002, norm(x), 1.0)))


@sound('door.slam')
def door_slam(rng, p):
    """A door slammed shut: the slab hitting the frame hard (layered hit), the latch snapping, a rattle and a sub."""
    hit = layered_hit(rng, DOOR, 0.5e-3, thock_w=1.8, drive=3.0, sub=(66, 36, 0.2, 0.35, 1.2, 2.6), rattles=6)
    return norm(lay((0, hit, 1.0), (0.004, door_latch(rng, {}), 0.25), (0, norm(soft(230, 0.08, 0.6)), 0.4)))


@sound('door.latch')
def door_latch(rng, p):
    """A door latch: the brass tongue snapping into the strike plate, the slab's knock, a small second tick."""
    slab = norm(modal([(f, d * 0.6, a) for f, d, a in DOOR[2:10]], 0.25, tau=0.9e-3, rng=rng, jitter=(.02, .1, 1)))
    x = lay((0, norm(modal(TONGUE, 0.06, tau=1.2e-4, rng=rng, jitter=(.02, .1, 1))), 1.0),
            (0.0006, slab, 0.5), (0, norm(click(rng, 0.0015, (1500, 8000))), 0.35),
            (rng.uniform(0.003, 0.005), norm(modal(TONGUE, 0.05, tau=1.5e-4, rng=rng, jitter=(.04, .1, 1))), 0.3))
    return saturate(x, 1.8)



@sound('lights.on')
def lights_on(rng, p):
    """Big lights slamming back on (Part 5's breaker): a heavy contactor clunk, then the tubes' mains buzz surging in
    (120 Hz with raspy odd harmonics and a bright ballast edge), two quick flicker dips, a 0.45 s hold and a settle; 1.0 s.
    Sustained, so it carries loudness at a scare peak without a tall transient."""
    dur = 1.0
    n = n_(dur)
    t = t_(n)
    buzz = additive(np.full(n, 120.0), lambda k, fk: (1 / k if k % 2 else 0.3 / k), 6000, rng)
    buzz = minphase(buzz, chain(hp(100, 2), bump(1800, 1.0, 5), lp(6000, 2)))
    env = np.minimum(1, t / 0.004) * np.where(t < 0.45, 1.0, np.exp(-(t - 0.45) / 0.25)) * np.minimum(1, (dur - t) / 0.05)
    env *= 1 - 0.55 * ((t > 0.05) & (t < 0.075)) - 0.4 * ((t > 0.11) & (t < 0.13))
    clunk = lay((0, norm(click(rng, 0.006, (300, 4000))), 1.0), (0, sub_thump(70, 40, 0.03, 0.1, 0.5), 0.7))
    return norm(saturate(lay((0, norm(clunk), 0.8), (0.004, norm(buzz * env), 1.0)), 1.6))

# ============================================================================ ambience beds (stereo, unit RMS; params.dur)
def _dur(p):
    return float(P(p, dur=10.0)['dur'])


@sound('room.tone', 'bed')
def room_tone(rng, p):
    """A quiet room: very soft broadband air, decorrelated left/right."""
    n = n_(_dur(p))
    mag = chain(hp(45, 2), tilt(100, -3), lp(5000, 1), bump(120, 0.7, 4))
    return np.stack([minphase(rng.standard_normal(n), mag) for _ in range(2)], 1)


@sound('hvac', 'bed')
def hvac(rng, p):
    """A building's HVAC: a low duct rumble, the blower's faint tone, air hiss."""
    n = n_(_dur(p))
    t = t_(n)
    out = []
    for _ in range(2):
        rumble = minphase(rng.standard_normal(n), chain(lp(160, 2), hp(28, 2)))
        hiss = minphase(rng.standard_normal(n), chain(bp(400, 1800, 1), tilt(400, -3)))
        blower = sum(a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28)) for f, a in ((87, 1.0), (174, 0.4), (261, 0.15)))
        out.append(norm(rumble) + 0.35 * norm(hiss) * (0.85 + 0.15 * smooth_rand(n, 0.2, rng)) + 0.12 * norm(blower))
    return np.stack(out, 1)


@sound('fridge.hum', 'bed')
def fridge_hum(rng, p):
    """A fridge compressor: 60 Hz mains hum and harmonics (120 Hz strongest), a 120 Hz buzz rattle, the fan; slow drift."""
    n = n_(_dur(p))
    t = t_(n)
    f = 60 * (1 + 0.0008 * smooth_rand(n, 0.2, rng))
    ph = 2 * np.pi * np.cumsum(f) / SR
    hum = sum(undb(g) * np.sin(k * ph + rng.uniform(0, 6.28)) for k, g in
              ((1, -8), (2, 0), (3, -6), (4, -9), (5, -16), (6, -14), (8, -20), (10, -24), (12, -27)))
    out = []
    for _ in range(2):
        buzz = minphase(rng.standard_normal(n), bp(700, 3000)) * (0.5 + 0.5 * np.sin(2 * ph)) ** 4
        fan = minphase(rng.standard_normal(n), chain(bp(150, 1200, 1), tilt(150, -3)))
        out.append((norm(hum) + undb(-22) * norm(buzz) + undb(-24) * norm(fan)) * (1 + 0.05 * np.sin(2 * np.pi * 0.23 * t)))
    return np.stack(out, 1)


@sound('crowd.murmur', 'bed')
def crowd_murmur(rng, p):
    """A room of people talking, no words: many voice-band noises with syllable-rate envelopes and moving formants."""
    q = P(p, voices=14)
    n = n_(_dur(p))
    out = np.zeros((n, 2))
    for i in range(int(q['voices'])):
        f1, f2 = rng.uniform(350, 800), rng.uniform(1100, 2400)
        src = minphase(rng.standard_normal(n), chain(bp(180, 4000, 1), bump(f1, 2, 8), bump(f2, 2.5, 6), lp(3200, 2)))
        syl = np.clip(smooth_rand(n, rng.uniform(4, 6.5), rng), 0, 1) ** 1.5
        phrase = np.clip(smooth_rand(n, 0.4, rng) + 0.5, 0, 1)
        v = norm(src) * syl * phrase
        pan = rng.uniform(-0.8, 0.8)
        out += v[:, None] * dsp.pan_gains(pan)[None, :] * undb(rng.normal(0, 3))
    return minphase(out, lp(5000, 1))


@sound('birds', 'bed')
def birds(rng, p):
    """Birds outside: short chirps and trills at random over soft air, spread across the stereo field."""
    dur = _dur(p)
    n = n_(dur)
    out = np.stack([minphase(rng.standard_normal(n), chain(hp(300, 1), lp(3000, 1))) for _ in range(2)], 1) * 0.05
    t = 0.2 + rng.exponential(0.6)
    while t < dur - 0.4:
        f0, k = rng.uniform(2600, 5200), int(rng.integers(1, 6))
        call = []
        for j in range(k):
            d = rng.uniform(0.04, 0.11)
            tt = t_(n_(d))
            f = f0 * (1 + rng.uniform(0.15, 0.45) * (1 - tt / d) * rng.choice([-1, 1]))
            y = (np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.12 * np.sin(4 * np.pi * np.cumsum(f) / SR)) * np.sin(np.pi * tt / d) ** 2
            call.append((j * rng.uniform(0.07, 0.13), y, 1.0))
        c = dsp.pan_bal(norm(lay(*call)), rng.uniform(-0.9, 0.9)) * undb(rng.uniform(-14, 0))
        i = n_(t)
        m = min(len(c), n - i)
        out[i:i + m] += c[:m]
        t += rng.exponential(0.7) + 0.15
    return out


@sound('rain', 'bed')
def rain(rng, p):
    """Steady rain: dense droplet crackle, a soft hiss and a low rumble; decorrelated left/right."""
    n = n_(_dur(p))
    out = []
    for _ in range(2):
        drops = crackle(n / SR, rng, 3500, (900, 9000), sigma=0.8)
        hiss = minphase(rng.standard_normal(n), chain(bp(500, 7000, 1), tilt(1000, -2)))
        rumble = minphase(rng.standard_normal(n), chain(lp(250, 2), hp(30, 2)))
        out.append(norm(drops) * 0.8 + 0.5 * norm(hiss) * (0.9 + 0.1 * smooth_rand(n, 0.3, rng)) + 0.25 * norm(rumble))
    return np.stack(out, 1)


@sound('wind.ash', 'bed')
def wind_ash(rng, p):
    """Open-ground wind: a soft roar (90-900 Hz) and a whistle band that rises and brightens with slow gusts; no sub-bass.
    The gust crosses the stereo field (the right side lags 0.18 s). params: gust (0.6: 0 steady, 1 gusty), rate (0.22 Hz)."""
    q = P(p, gust=0.6, rate=0.22)
    dur = _dur(p)
    n = n_(dur)
    g = np.clip(0.5 + 0.45 * smooth_rand(n, q['rate'], rng) + 0.15 * smooth_rand(n, 4 * q['rate'], rng), 0, 1)
    lag = n_(0.18)
    out = []
    for ch in range(2):
        gc = g if ch == 0 else np.concatenate([np.full(lag, g[0]), g[:n - lag]])
        roar = minphase(rng.standard_normal(n), chain(hp(90, 2), lp(900, 2), tilt(200, -2)))

        def mag(t, f, gc=gc):
            fc = 380 + 560 * gc[min(n - 1, n_(t))]
            return np.exp(-0.5 * (np.log2(np.maximum(f, 20) / fc) / 0.32) ** 2)
        whistle = shaped_noise(dur, rng, mag)[:n]
        level = 1 - q['gust'] + q['gust'] * gc
        out.append(norm(roar) * level + 0.4 * norm(whistle) * gc ** 1.5)
    return minphase(np.stack(out, 1), hp(80, 4))


def _beep(f0, f1, dur, ring=0.05):
    """A short electronic tone gliding f0 -> f1 with a faint 2nd harmonic, a 3 ms ramp and a short ring-out."""
    n = n_(dur + 5 * ring)
    t = t_(n)
    f = f0 + (f1 - f0) * np.clip(t / dur, 0, 1)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.where(t < dur, 1.0, np.exp(-(t - dur) / ring))
    return (np.sin(ph) + 0.18 * np.sin(2 * ph)) * body * raised(t, 0.003)


@sound('scanner.chirp')
def scanner_chirp(rng, p):
    """A patrol scanner: a cold two-tone chirp (up a fourth, each tone gliding up) with a short ring-out.
    params: count (1) chirps `gap` (0.42 s) apart; far (true: low-passed and thinner, as across a street);
    lock (false: instead a fast three-step stutter into a held high tone, 0.6 s: the scanner locking on)."""
    q = P(p, count=1, gap=0.42, far=True, lock=False)
    if q['lock']:
        x = lay((0, _beep(1700, 1760, 0.05, 0.01), 0.8), (0.075, _beep(1700, 1760, 0.05, 0.01), 0.9),
                (0.15, _beep(2250, 2330, 0.45, 0.08), 1.0))
    else:
        one = lay((0, _beep(1250, 1350, 0.07), 0.85), (0.09, _beep(1660, 1790, 0.09), 1.0))
        x = lay(*[(i * q['gap'], one, undb(rng.normal(0, 0.5))) for i in range(int(q['count']))])
    mag = chain(hp(400, 2), lp(2600, 2)) if q['far'] else chain(hp(300, 2), lp(7000, 1))
    return norm(minphase(x, mag, tail=0.05))


@sound('siren.far')
def siren_far(rng, p):
    """A curfew siren far off: a slow rising and falling wail (two horns a little apart in pitch and place), low-passed
    with a big outdoor tail, no sub-bass; starts low and swells in. params: dur (3.0 s), period (3.2 s), lo (420 Hz),
    hi (760 Hz). The mix's `until` cuts it (the siren stopping is a hard cut)."""
    q = P(p, dur=3.0, period=3.2, lo=420.0, hi=760.0)
    dur = float(q['dur'])
    n = n_(dur)
    t = t_(n)
    horns = []
    for k, (det, lag, pan) in enumerate(((1.0, 0.0, -0.35), (1.013, 0.35, 0.4))):
        ph = np.clip(t - lag, 0, None)
        f = (q['lo'] + (q['hi'] - q['lo']) * (0.5 - 0.5 * np.cos(2 * np.pi * ph / q['period']))) * det
        y = additive(f, lambda kk, fk: 1 / kk ** 1.2, 4000, rng) * raised(ph, 0.4) * (t >= lag)
        horns.append(dsp.pan_bal(norm(y), pan) * (1.0 if k == 0 else 0.7))
    x = minphase(horns[0] + horns[1], chain(hp(250, 2), lp(1600, 2), bump(900, 1.0, 3)))
    wet = dsp.fft_conv(dsp.mono(x), dsp.ir('big'))[:n + n_(1.5)]
    dry = np.concatenate([x, np.zeros((len(wet) - n, 2))])
    y = 0.55 * norm(dry) + 0.8 * norm(wet)
    return y * np.clip((len(y) - np.arange(len(y))) / n_(0.3), 0, 1)[:, None]


@sound('radio.static')
def radio_static(rng, p):
    """A hand radio's static burst: band-limited hiss (300-3500 Hz) with crackle and a fast flutter, a click as it keys on.
    params: dur (0.6 s), flutter (12 Hz)."""
    q = P(p, dur=0.6, flutter=12.0)
    dur = float(q['dur'])
    n = n_(dur)
    t = t_(n)
    hiss = minphase(rng.standard_normal(n), chain(bp(300, 3500, 2), bump(1200, 1.0, 4)))[:n]
    cr = crackle(dur, rng, 60, (800, 5000))[:n]
    flut = 0.6 + 0.4 * np.abs(smooth_rand(n, q['flutter'], rng))
    x = (norm(hiss) * flut + 0.6 * norm(cr)) * raised(t, 0.004) * np.clip((dur - t) / 0.03, 0, 1)
    return norm(lay((0, x, 1.0), (0, norm(click(rng, 0.002, (1500, 6000))), 0.7)))


# ============================================================================ village and creatures
SHELL = [(430, .016, .7), (610, .013, 1.0), (790, .011, .8), (980, .009, .6), (1190, .007, .45)]   # a big eggshell
BELL = [(0.5, .9, .45), (1.0, .75, .5), (1.2, .65, .8), (1.5, .45, .4), (2.0, .55, 1.0), (2.5, .4, .6),  # (ratio to the
        (2.67, .38, .6), (3.0, .32, .55), (4.0, .24, .5), (5.03, .17, .4), (5.95, .14, .3), (6.8, .11, .22),  # strike note,
        (8.1, .08, .15)]                                                                # decay time constant s at 4.5 s, amp)
OH = [(470, 5, 13), (850, 5, 11), (2450, 7, 5)]   # vowel formants (Hz, q, dB)
CHEERS = {  # a shout's vowel: formants it starts on, formants it glides to, and when (fractions of the shout)
    'yay': ([(600, 5, 14), (1850, 6, 11), (2600, 7, 7)], [(400, 5, 13), (2250, 6, 12), (2950, 7, 8)], (0.6, 0.95)),
    'hey': ([(580, 5, 14), (1800, 6, 11), (2550, 7, 7)], [(400, 5, 13), (2200, 6, 12), (2900, 7, 8)], (0.6, 0.95)),
    'woo': ([(360, 5, 13), (700, 5, 11), (2350, 7, 5)], [(430, 5, 14), (950, 5, 11), (2450, 7, 5)], (0.0, 0.2)),
    'yeah': ([(450, 5, 13), (1950, 6, 11), (2700, 7, 7)], [(780, 5, 14), (1300, 5, 12), (2600, 7, 7)], (0.0, 0.3)),
}


def _vowel(fs, hi=4200.0):
    """A vowel's colour: formant peaks [(Hz, q, dB)] on a voice band (100 Hz to hi)."""
    return chain(hp(100, 2), *[bump(f, q, g) for f, q, g in fs], lp(hi, 2))


def _glottal(f0, slope=1.0, bright=3000.0, kmax_hz=5000.0):
    """A sawtooth-like glottal source on the pitch track f0 (zero-phase harmonics, so it buzzes in pulses), peak 1."""
    return norm(additive(f0, lambda k, fk: k ** -slope / np.sqrt(1 + (fk / bright) ** 2), kmax_hz))


def _crack(rng, size=1.0, dense=1.0):
    """One crack of a big eggshell: a run of brittle micro-fractures (crackle at 1.5-7 kHz, tiny shard ticks) exciting the
    hollow shell's fast-dying modes (400-1200 Hz); a bigger shell is lower and longer, `dense` packs more fractures."""
    run = 0.045 * size * dense ** 0.5
    n = n_(run + 0.12 * size)
    t = t_(n)
    hit = rng.random(n) < 2200 * dense / size * np.exp(-t / (0.4 * run)) * (t < run) / SR
    train = np.zeros(n)
    train[hit] = rng.lognormal(0, 0.8, int(hit.sum())) * rng.choice([-1.0, 1.0], int(hit.sum()))
    train[0] = 3.0
    sz = size ** 0.4
    cr = minphase(train, chain(bp(1500 / sz, 7000 / sz, 2), bump(3200 / sz, 1.2, 5)))
    body = dsp.fft_conv(train, modal([(f / size, d * size, a) for f, d, a in SHELL], 0.15 * size, rng=rng,
                                     jitter=(.04, .15, 1)))[:n]
    shards = [(rng.uniform(0, run), norm(modal([(f, .003, 1), (f * 1.63, .002, .5)], 0.02, tau=1e-4)), rng.uniform(.15, .35))
              for f in rng.uniform(2500, 6500, 4) / sz]
    x = lay((0, norm(cr), 1.0), (0, norm(body), 0.55), (0, norm(click(rng, 0.001, (1500, 8000))), 0.5), *shards)
    return minphase(saturate(x, 2.0), lp(10000, 2))       # the low-pass keeps the clipped snaps' inter-sample peaks down


@sound('egg.crack')
def egg_crack(rng, p):
    """A big egg's shell cracking (dry crackle bursts on a hollow shell); params: count (2), size (1, 0.5-1.5: bigger = lower)."""
    q = P(p, count=2, size=1.0)
    s = float(np.clip(q['size'], 0.5, 1.5))
    k = max(1, int(q['count']))
    parts, t0 = [], 0.0
    for i in range(k):
        t0 += rng.uniform(0.12, 0.2) if i else 0.0
        parts.append((t0, _crack(rng, s * rng.uniform(0.93, 1.07), rng.uniform(0.8, 1.2)),
                      1.0 if i == k - 1 else rng.uniform(0.75, 0.95)))
    return fit(norm(lay(*parts)), t0 + 0.2 * s, 0.03)


@sound('egg.hatch')
def egg_hatch(rng, p):
    """An egg bursting open: a crisp crunch, a soft round pop, falling bits, a tiny shimmer; params: gold (false: golden)."""
    q = P(p, gold=False)
    dur = 0.85 if q['gold'] else 0.5
    m = n_(0.12)
    t = t_(m)
    pop_ = np.sin(2 * np.pi * np.cumsum(150 + 330 * smoothstep(t / 0.03)) / SR) * raised(t, 0.004) * np.exp(-t / 0.035)
    puff = minphase(rng.standard_normal(m) * env_ad(m, 0.004, 0.03), bp(150, 1200))
    parts = [(0, _crack(rng, 1.1, 2.2), 1.0), (0.018, _crack(rng, 0.9, 1.3), 0.6), (0.012, norm(pop_), 0.7),
             (0.01, norm(puff), 0.25)]
    parts += [(rng.uniform(0.12, 0.36), norm(modal([(f, .005, 1), (f * 1.7, .003, .5)], 0.03, tau=2e-4)), rng.uniform(.06, .14))
              for f in rng.uniform(1600, 4200, 4)]
    parts += [(rng.uniform(0.05, 0.22), norm(modal([(f, rng.uniform(.05, .1), 1)], 0.5) * raised(t_(n_(0.5)), 0.001)),
               rng.uniform(.06, .12)) for f in rng.uniform(3500, 8000, 6)]
    if q['gold']:
        sh = modal(dense_modes(rng, 2600, 9500, 40, 1.0, q=4000, slope=0.3), 0.8, tau=5e-5, rng=rng)
        tt = t_(len(sh))
        sh = sh * raised(tt, 0.03) * (0.75 + 0.25 * np.sin(2 * np.pi * 9 * tt))
        chime = modal([(2637.0, .25, 1.0), (3951.1, .2, .7), (5274.0, .16, .5)], 0.8, rng=rng) * raised(tt, 0.002)
        parts += [(0.03, norm(sh), 0.35), (0.04, norm(chime), 0.3)]
    return fit(norm(lay(*parts)), dur, 0.08)


def _laugh_voice(rng, n, t0, f0, rate, fs):
    """One person laughing 'ha-ha-ha': breathy 'h' onsets, short voiced 'ah's at `rate` per second (jittered), the pitch
    falling over the run and within each syllable, getting softer; sometimes a gasp of breath and a second, smaller run."""
    t = t_(n)
    end = n / SR
    fv, ev, eh = np.full(n, f0), np.zeros(n), np.zeros(n)
    ts = t0
    for run in range(2):
        k = int(rng.integers(5, 10)) if run == 0 else int(rng.integers(2, 5))
        lift = 1.12 if run == 0 else 1.04
        for i in range(k):
            if ts > end - 0.12:
                break
            a = 0.92 ** i * rng.lognormal(0, 0.15) * (0.6 if run else 1.0)
            hd, vd = rng.uniform(0.025, 0.045), rng.uniform(0.065, 0.095) * 5 / rate
            i0, i1 = n_(ts), min(n, n_(ts + hd + vd + 0.04))
            tt = t[i0:i1] - ts
            eh[i0:i1] += a * smoothstep(tt / 0.01) * (1 - smoothstep((tt - hd) / 0.025))
            ev[i0:i1] += (a * smoothstep((tt - 0.6 * hd) / 0.015) * (1 - smoothstep((tt - hd - vd) / 0.03))
                          * np.exp(-np.maximum(tt - hd, 0) / 0.2))
            fv[i0:i1] = f0 * (lift - 0.25 * i / max(k - 1, 1)) * (1.05 - 0.09 * np.clip((tt - hd) / vd, 0, 1))
            ts += (1 + 0.03 * i) / (rate * rng.lognormal(0, 0.08))
        if run or rng.random() < 0.5 or ts > end - 0.4:
            break
        d = rng.uniform(0.1, 0.16)                                    # a gasp of breath, then a smaller run
        i0, i1 = n_(ts), min(n, n_(ts + d))
        eh[i0:i1] += 0.35 * np.sin(np.pi * np.clip((t[i0:i1] - ts) / d, 0, 1)) ** 2
        ts += d + rng.uniform(0.03, 0.08)
    src = _glottal(fv * (1 + 0.012 * smooth_rand(n, 30, rng)))
    nz = minphase(rng.standard_normal(n), hp(600, 1))
    return minphase(src * ev + nz * (0.15 * eh + 0.03 * ev), _vowel(fs))[:n]


@sound('crowd.laugh')
def crowd_laugh(rng, p):
    """A village crowd laughing together (kids and adults, no words) that swells then dies away; params: dur (2.2), voices (14),
    attack (0.12: seconds of fade-in; ~0.03 lands the laugh on its cue frame)."""
    q = P(p, dur=2.2, voices=14, attack=0.12)
    dur = float(q['dur'])
    n = n_(dur)
    t = t_(n)
    out = np.zeros((n, 2))
    for i in range(int(q['voices'])):
        kid = rng.random() < 0.4
        f0 = rng.uniform(250, 380) if kid else rng.uniform(110, 220)
        k = 1.05 if kid else 1.0
        fs = [(rng.uniform(700, 900) * k, 5, 14), (rng.uniform(1100, 1400) * k, 6, 11), (rng.uniform(2450, 2850) * k, 7, 7)]
        rate = rng.uniform(4.6, 6.0) if kid else rng.uniform(4.0, 5.4)
        v = norm(_laugh_voice(rng, n, 0.0 if i == 0 else 0.3 * rng.beta(1.3, 2.2), f0, rate, fs))
        if i >= 3:                                                    # the first three are near; the rest further off
            v = minphase(v, lp(3200, 1))[:n]
        out += dsp.pan_bal(v, rng.uniform(-0.85, 0.85)) * undb(rng.normal(4 if i < 3 else -4, 1.5))
    out *= (smoothstep(t / max(float(q['attack']), 0.005)) * np.exp(-np.maximum(t - 0.6, 0) / max((dur - 0.6) / 2.0, 0.2)))[:, None]
    wet = dsp.fft_conv(dsp.mono(out), dsp.ir('hall'))[:n]
    return fit(norm(out) + 0.22 * norm(wet), dur, 0.2)


def _shout(rng, n, t0, d, f0, word):
    """One voice cheering a held open vowel ('yay', 'hey', 'woo', 'yeah'): the pitch scoops up and holds with a little
    vibrato, the vowel glides, then the voice falls away."""
    a_fs, b_fs, (w0, w1) = CHEERS[word]
    t = t_(n)
    tt = t - t0
    rise = rng.uniform(0.15, 0.35)
    f = (f0 * (0.78 + 0.22 * smoothstep(tt / rise)) * (1 - 0.07 * smoothstep((tt - d + 0.2) / 0.2))
         * (1 + 0.015 * np.sin(2 * np.pi * rng.uniform(5, 6.5) * tt) * smoothstep((tt - rise) / 0.2))
         * (1 + 0.012 * smooth_rand(n, 20, rng)))
    env = smoothstep(tt / 0.05) * (1 - smoothstep((tt - d + 0.18) / 0.18)) * (0.8 + 0.2 * np.exp(-np.maximum(tt, 0) / 0.25))
    nz = minphase(rng.standard_normal(n), hp(600, 1))
    src = _glottal(f, slope=0.8, bright=3500) * env + 0.02 * nz * env
    if word == 'hey':
        src = src + 0.12 * nz * smoothstep((tt + 0.04) / 0.01) * (1 - smoothstep(tt / 0.03))
    w = smoothstep((tt / d - w0) / max(w1 - w0, 1e-3))
    return minphase(src * (1 - w), _vowel(a_fs))[:n] + minphase(src * w, _vowel(b_fs))[:n]


def _claps(rng, n, hands, env):
    """Many hands clapping at their own pace (4-6 claps a second, a little loose), each hand pair its own colour, spread."""
    dur = n / SR
    out = np.zeros((n, 2))
    m = n_(0.03)
    for _ in range(hands):
        ks = [minphase(rng.standard_normal(m) * env_ad(m, 0.0003, rng.uniform(0.004, 0.009)),
                       chain(bp(600, 7000, 2), bump(rng.uniform(900, 2200), 2.0, 9)))[:m] for _ in range(3)]
        tr = np.zeros((3, n))
        rate, t0, end = rng.uniform(4.0, 6.0), rng.uniform(0.05, 0.4), dur - rng.uniform(0.1, 0.5)
        while t0 < end:
            tr[rng.integers(3), n_(t0)] += rng.lognormal(0, 0.25) * env[n_(t0)]
            t0 += (1 + rng.normal(0, 0.04)) / rate
        y = sum(dsp.fft_conv(a, b)[:n] for a, b in zip(tr, ks))
        out += dsp.pan_bal(y, rng.uniform(-0.9, 0.9)) * undb(rng.normal(0, 2))
    return out


@sound('crowd.cheer')
def crowd_cheer(rng, p):
    """A crowd cheering (held 'yay', 'woo', 'hey' rising then held, many hands clapping); params: dur (2.5), voices (16), claps (true)."""
    q = P(p, dur=2.5, voices=16, claps=True)
    dur = float(q['dur'])
    n = n_(dur)
    t = t_(n)
    env = smoothstep(t / 0.25) * (1 - 0.6 * smoothstep((t - dur + 0.7) / 0.7))
    voices = np.zeros((n, 2))
    for i in range(int(q['voices'])):
        kid = rng.random() < 0.4
        f0 = rng.uniform(300, 480) if kid else rng.uniform(170, 300)
        t0 = 0.0 if i == 0 else 0.35 * rng.beta(1.2, 2.0)
        v = np.zeros(n)
        while t0 < dur - 0.6:
            d = rng.uniform(0.7, 1.6)
            v += _shout(rng, n, t0, d, f0 * rng.uniform(0.97, 1.03), rng.choice(list(CHEERS))) * rng.uniform(0.7, 1.0)
            t0 += d + rng.uniform(0.1, 0.35) if rng.random() < 0.4 else dur
        voices += dsp.pan_bal(norm(v), rng.uniform(-0.85, 0.85)) * undb(rng.normal(0, 2.5))
    roar = np.stack([minphase(rng.standard_normal(n), chain(bp(220, 3800, 1), bump(650, 2, 6), bump(1500, 2, 5)))[:n]
                     for _ in range(2)], 1) * (env * (0.85 + 0.15 * smooth_rand(n, 3, rng)))[:, None]
    x = norm(voices) + 0.25 * norm(roar)
    if q['claps']:
        x = x + 0.4 * norm(_claps(rng, n, max(4, int(q['voices']) // 2), env))
    return fit(x, dur, 0.3)


@sound('crowd.gasp')
def crowd_gasp(rng, p):
    """A whole crowd's sharp gasp 'oh!' (breathy inhales rising 600 Hz -> 3 kHz, a few voiced 'oh's), 0.85 s; params: voices (14)."""
    q = P(p, voices=14)
    dur = 0.85
    out = np.zeros((n_(dur), 2))
    parts = []
    for i in range(int(q['voices'])):
        t0 = 0.0 if i == 0 else abs(rng.normal(0, 0.04))
        d, sc, bw = rng.uniform(0.22, 0.36), rng.uniform(0.9, 1.2), rng.uniform(0.45, 0.65)

        def mag(tt, f, d=d, sc=sc, bw=bw):
            fc = 600 * sc * 5.0 ** (min(tt / d, 1.0) ** 0.8)
            return np.exp(-0.5 * (np.log2(np.maximum(f, 20) / fc) / bw) ** 2) + 0.12 * hp(400)(f) * lp(5000)(f)
        x = shaped_noise(d, rng, mag)
        tt = t_(len(x))
        x = x * smoothstep(tt / rng.uniform(0.02, 0.04)) * (1 - smoothstep((tt - 0.4 * d) / (0.6 * d)))
        parts.append((t0, dsp.pan_bal(norm(x), rng.uniform(-0.85, 0.85)), float(undb(rng.normal(0, 2)))))
        if i < max(3, int(q['voices']) // 3):                                # a few voices catch an 'oh' as they gasp
            d2 = rng.uniform(0.35, 0.5)
            m = n_(d2)
            tv = t_(m)
            f0 = rng.uniform(300, 400) if rng.random() < 0.4 else rng.uniform(170, 260)
            src = _glottal(f0 * (1.08 - 0.15 * smoothstep(tv / d2))) + 0.04 * minphase(rng.standard_normal(m), hp(600, 1))
            oh = minphase(src * smoothstep(tv / 0.02) * np.exp(-tv / 0.25) * (1 - smoothstep((tv - 0.5 * d2) / (0.5 * d2))),
                          _vowel(OH))[:m]
            parts.append((t0 + d * rng.uniform(0.6, 0.9), dsp.pan_bal(norm(oh), rng.uniform(-0.7, 0.7)), rng.uniform(0.6, 0.8)))
    return fit(lay((0, out, 1.0), *parts), dur, 0.08)


def _flap(rng, s):
    """One wing beat (size s): the downstroke's air push (60-300 Hz) and a low thump, the feathers or skin fluttering fast
    as the wing sweeps through, a soft leathery snap at the bottom, a faint upstroke."""
    d = 0.45 * s
    n = n_(d)
    t = t_(n)
    a = 0.05 * s
    push = minphase(rng.standard_normal(n), chain(hp(60 / s ** 0.5, 2), lp(300 / s ** 0.5, 2), bump(120 / s, 1.5, 6)))[:n]
    push = push * smoothstep(t / a) * np.exp(-np.maximum(t - a, 0) / (0.07 * s))
    thump = np.sin(2 * np.pi * 70 / s ** 0.5 * t) * smoothstep(t / (0.6 * a)) * np.exp(-np.maximum(t - 0.6 * a, 0) / (0.07 * s))
    fr = rng.uniform(22, 32) / s ** 0.5 * (1 + 0.15 * smooth_rand(n, 12, rng))
    am = (0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(fr) / SR)) ** 2
    flut = minphase(rng.standard_normal(n), chain(bp(450 / s ** 0.5, 5000 / s ** 0.3, 1), bump(1400 / s ** 0.5, 1.2, 4)))[:n]
    flut = flut * am * smoothstep((t - 0.01 * s) / (0.04 * s)) * np.exp(-np.maximum(t - 0.05 * s, 0) / (0.09 * s))
    up = minphase(rng.standard_normal(n), bp(300, 2200))[:n] * np.sin(np.pi * np.clip((t - 0.2 * s) / (0.2 * s), 0, 1)) ** 2
    x = lay((0, norm(push), 1.0), (0, norm(thump), 0.6), (0, norm(flut), 0.9),
            (0.055 * s, norm(click(rng, 0.005 * s, (250, 2500))), 0.2), (0, norm(up), 0.12))
    return saturate(x, 1.6)


@sound('wing.flap')
def wing_flap(rng, p):
    """A big creature's wing beat (low air whump and a feather flutter); params: count (1), rate (2.2 beats/s), size (1: bigger = lower)."""
    q = P(p, count=1, rate=2.2, size=1.0)
    s = max(0.3, float(q['size']))
    parts = [(i / q['rate'] * (1 + rng.normal(0, 0.03)) if i else 0.0, _flap(rng, s * rng.uniform(0.96, 1.04)),
              float(undb(rng.normal(0, 0.8)))) for i in range(max(1, int(q['count'])))]
    return fit(norm(lay(*parts)), parts[-1][0] + 0.45 * s, 0.04)


@sound('bell.big')
def bell_big(rng, p):
    """A big bronze tower bell struck once, BONG (beating hum-to-nominal partials, a hard strike); params: note (220 Hz), dur (4.5)."""
    q = P(p, note=220.0, dur=4.5)
    f0, dur = float(q['note']), float(q['dur'])
    n = n_(dur)
    t = t_(n)
    x = np.zeros(n)
    for r, d, a in BELL:
        f = f0 * r * (1 + rng.normal(0, 0.002))
        if f > 0.45 * SR:
            continue
        beat = rng.uniform(0.4, 1.6) * (0.4 if r < 0.8 else 1.0)      # each partial is a close pair: a slow beat
        for df, g in ((0.0, 1.0), (beat, rng.uniform(0.35, 0.6))):
            x += a * g * np.exp(-t / (d * dur / 4.5)) * np.sin(2 * np.pi * (f + df) * t + rng.uniform(0, 2 * np.pi))
    # Loud for its peak: the partials (random phases, so no one tall spike) are limited 6 dB, the hard strike goes on top
    # and the whole is driven (tanh 3), so the ring stays dense; then the tower's air.
    x = norm(dsp.true_peak_limit(norm(x * raised(t, 0.0015)), -6.0, look=0.002, release=0.12)[0])
    strike = lay((0, norm(click(rng, 0.0012, (1500, 11000))), 1.0),
                 (0, norm(modal(dense_modes(rng, 1800, 10000, 36, 1.0, q=250, slope=0.35), 0.4, tau=4e-5, rng=rng)), 0.8))
    x = saturate(lay((0, x, 1.0), (0, norm(strike), 0.6), (0, sub_thump(f0 * 0.32, f0 * 0.25, 0.06, 0.3, 1.5), 0.2)), 3.0)
    wet = dsp.fft_conv(x, dsp.ir('big'))[:n]
    return fit(dsp.stereo(x) + 0.3 * norm(wet), dur, 0.8)


@sound('sparkle')
def sparkle(rng, p):
    """A magical twinkle: a quick rising run of bright bell tinkles (2-7 kHz) moving across, a soft shimmer tail; 1 s, stereo."""
    dur = 1.0
    run = np.array([2093.0, 2349.3, 2637.0, 3136.0, 3520.0, 4186.0, 4698.6, 5274.0, 6271.9]) * 2 ** (rng.integers(-1, 2) / 12)
    parts = []
    for i, f in enumerate(run):
        d = rng.uniform(0.12, 0.22)
        y = modal([(f, d, 1.0), (f * 2.0, d * .4, .12), (f * 2.76, d * .3, .08)], d * 6) * raised(t_(n_(d * 6)), 0.0015)
        u = i / (len(run) - 1)
        parts.append((max(0.0, 0.3 * u ** 0.85 + rng.normal(0, 0.006)), dsp.pan_bal(norm(y), -0.6 + 1.2 * u + rng.normal(0, 0.1)),
                      0.55 + 0.45 * u))
    for _ in range(26):
        t0 = 0.2 + rng.exponential(0.22)
        if t0 < dur - 0.1:
            d = rng.uniform(0.03, 0.08)
            y = modal([(rng.uniform(3500, 9000), d, 1.0)], d * 6) * raised(t_(n_(d * 6)), 0.001)
            parts.append((t0, dsp.pan_bal(y, rng.uniform(-0.9, 0.9)), 0.25 * np.exp(-(t0 - 0.2) / 0.35)))
    n = n_(dur)
    t = t_(n)
    air = np.stack([minphase(rng.standard_normal(n), chain(hp(5000, 2), lp(12000, 1)))[:n] for _ in range(2)], 1)
    parts.append((0, norm(air) * (np.sin(np.pi * np.clip((t - 0.1) / 0.9, 0, 1)) ** 2)[:, None], 0.06))
    return fit(norm(lay(*parts)), dur, 0.12)


@sound('chomp')
def chomp(rng, p):
    """A cartoon creature bite: a teeth clack, a crunchy crackle and a short low thock; params: count (1, about 0.22 s apart)."""
    q = P(p, count=1)

    def one():
        m = n_(0.1)
        cr = crackle(0.1, rng, 5000 * np.exp(-t_(m) / 0.03), (900, 6500), sigma=0.6)
        teeth = modal([(2700, .006, 1), (4100, .004, .7), (5900, .003, .4)], 0.04, tau=1e-4, rng=rng, jitter=(.04, .1, 1))
        thock = modal([(f * 0.75, d * 0.7, a) for f, d, a in THOCK], 0.2, tau=1.4e-3, rng=rng, jitter=(.03, .1, 1))
        x = lay((0, norm(thock), 0.7), (0, norm(soft(rng.uniform(120, 150), 0.025, 0.15)), 0.3), (0.002, norm(cr), 1.0),
                (0, norm(teeth), 0.45), (0, norm(click(rng, 0.001, (2000, 9000))), 0.3))
        return minphase(saturate(x, 2.4), lp(10000, 2))
    parts = [(i * 0.22 * (1 + rng.normal(0, 0.04)) if i else 0.0, one(), float(undb(rng.normal(0, 0.8))))
             for i in range(max(1, int(q['count'])))]
    return fit(norm(lay(*parts)), parts[-1][0] + 0.26, 0.03)


@sound('sneeze')
def sneeze(rng, p):
    """A tiny creature's comic sneeze, no words: two rising squeaky intakes ('ah-ah'), then a sharp noisy 'tchoo'; 0.7 s."""
    dur = 0.7
    k = rng.uniform(0.95, 1.06)
    parts = []
    for t0, d, fa, fb, a in ((0.0, 0.11, 720, 1000, 0.55), (0.17, 0.14, 860, 1320, 0.8)):
        m = n_(d)
        tt = t_(m)
        tone = additive(k * (fa + (fb - fa) * smoothstep(tt / d)), lambda kk, fk: 1 / kk if kk % 2 else 0.5 / kk, 9000, rng)
        tone = minphase(tone, chain(bump(1800 * k, 2.5, 8), bump(3000 * k, 3, 5), lp(7000)))[:m]
        breath = minphase(rng.standard_normal(m), chain(bp(1200, 6000, 1), bump(2500, 2, 6)))[:m]
        env = smoothstep(tt / (0.4 * d)) ** 1.5 * (1 - smoothstep((tt - 0.75 * d) / (0.25 * d)))
        parts.append((t0, (norm(tone) + 0.35 * norm(breath)) * env, a))
    m = n_(0.3)
    tt = t_(m)
    ch = minphase(rng.standard_normal(m), chain(hp(1800, 2), bump(3800 * k, 2, 8), lp(9000, 1)))[:m] * env_ad(m, 0.003, 0.045)
    blast = minphase(rng.standard_normal(m), chain(bp(500, 7000, 1), bump(1200, 1.5, 4)))[:m]
    blast = blast * smoothstep(tt / 0.01) * np.exp(-tt / 0.08)
    sq = additive(k * (1750 - 600 * smoothstep(tt / 0.16)), lambda kk, fk: 1 / kk if kk % 2 else 0.5 / kk, 8000, rng)
    sq = minphase(sq, chain(bump(1500, 2, 6), lp(4500, 2)))[:m]
    sq = sq * smoothstep((tt - 0.015) / 0.015) * np.exp(-np.maximum(tt - 0.04, 0) / 0.07)
    parts += [(0.4, norm(click(rng, 0.0008, (2000, 9000))), 0.6), (0.4, norm(ch), 0.9), (0.41, norm(blast), 0.7),
              (0.412, norm(sq), 0.65)]
    return fit(norm(lay(*parts)), dur, 0.06)


@sound('fire.catch')
def fire_catch(rng, p):
    """A campfire catching: a soft low whoomp as it lights, the flame's breath settling, crackles and pops going on; 1.2 s."""
    dur = 1.2
    n = n_(dur)
    t = t_(n)
    low = minphase(rng.standard_normal(n), chain(hp(40, 2), lp(320, 2), bump(110, 1.2, 5)))[:n]
    low = low * smoothstep(t / 0.07) * np.exp(-np.maximum(t - 0.07, 0) / 0.16)
    flame_env = (0.25 * smoothstep(t / 0.05) * np.exp(-t / 0.25) + 0.22 * smoothstep((t - 0.05) / 0.25)
                 * (0.8 + 0.2 * smooth_rand(n, 7, rng)) * (1 - 0.5 * smoothstep((t - 0.7) / 0.5)))
    flame = minphase(rng.standard_normal(n), chain(bp(180, 2200, 1), bump(600, 1.2, 3)))[:n] * flame_env
    cr = crackle(dur, rng, 45 * smoothstep((t - 0.06) / 0.15) * (1 - 0.5 * t / dur), (1200, 7000), sigma=1.1)
    pops = [(rng.uniform(0.15, 1.05), norm(lay((0, norm(modal([(f, .008, 1), (f * 1.9, .005, .5)], 0.05, tau=1.5e-4, rng=rng)), 1.0),
                                              (0, norm(click(rng, 0.0015, (800, 6000))), 0.8))), rng.uniform(0.25, 0.5))
            for f in rng.uniform(900, 2600, 4)]
    x = lay((0, norm(low), 1.0), (0, sub_thump(95, 55, 0.08, 0.18, dur, drive=1.3, attack=0.04), 0.5), (0, norm(flame), 0.5),
            (0, norm(cr), 0.45), *pops)
    return fit(norm(x), dur, 0.15)


@sound('fire.roar')
def fire_roar(rng, p):
    """A big fire flaring up (a beacon, a bonfire): a hard WHOOMPH that blooms into a bright, sustained roaring rush with a
    low rumble under it and crackle all through, then settles; params: dur (2.2), hold (0.9: seconds at full roar)."""
    q = P(p, dur=2.2, hold=0.9)
    dur, hold = float(q['dur']), float(q['hold'])
    n = n_(dur)
    t = t_(n)
    flutter = 0.82 + 0.12 * smooth_rand(n, 9, rng) + 0.06 * smooth_rand(n, 3, rng)
    body_env = (smoothstep(t / 0.012) * (0.55 + 0.45 * smoothstep((t - 0.02) / 0.1))
                * (1 - 0.75 * smoothstep((t - hold) / max(dur - hold - 0.2, 0.3))) * flutter)
    roar = minphase(rng.standard_normal(n), chain(bp(160, 5200, 1), bump(520, 1.0, 4), bump(1800, 1.5, 2)))[:n] * body_env
    roar = np.tanh(2.5 * roar / (np.abs(roar).max() + 1e-12))       # soft-clipped: a dense roar, not a spiky hiss
    rumble = minphase(rng.standard_normal(n), chain(hp(35, 2), lp(260, 2), bump(90, 1.2, 4)))[:n]
    rumble *= smoothstep(t / 0.015) * (1 - 0.8 * smoothstep((t - hold) / max(dur - hold, 0.3))) * (0.85 + 0.15 * smooth_rand(n, 5, rng))
    cr = crackle(dur, rng, 70 * smoothstep(t / 0.08) * (1 - 0.6 * t / dur), (1300, 7500), sigma=1.1)
    x = lay((0, norm(roar), 1.0), (0, norm(rumble), 0.55), (0, sub_thump(85, 45, 0.06, 0.25, dur, drive=1.4, attack=0.006), 0.45),
            (0, norm(cr), 0.35))
    wet = dsp.fft_conv(dsp.mono(x), dsp.ir('big'))[:n]
    return fit(norm(np.stack([x, x], 1)) + 0.18 * norm(wet), dur, 0.25)



@sound('horn')
def horn(rng, p):
    """A long medieval signal horn from a tower, HOOO-HOOOO (two brassy notes that scoop up into pitch, a lip buzz, open air);
    params: notes ([147, 220] Hz), lens ([0.55, 1.1] s), gap (0.08)."""
    q = P(p, notes=[147.0, 220.0], lens=[0.55, 1.1], gap=0.08)
    notes, lens = [float(f) for f in q['notes']], [float(d) for d in q['lens']]
    parts, t0 = [], 0.0
    for i, (f0, d) in enumerate(zip(notes, lens)):
        m = n_(d)
        t = t_(m)
        f = f0 * 2 ** ((-1.2 * np.exp(-t / 0.05)) / 12) * (1 + 0.004 * smooth_rand(m, 5, rng)
                                                         + 0.006 * np.sin(2 * np.pi * 5.2 * t) * smoothstep((t - 0.25) / 0.3))
        swell = smoothstep(t / 0.09) * (0.82 + 0.18 * smoothstep((t - 0.1) / (0.5 * d))) * (1 - smoothstep((t - d + 0.16) / 0.16))
        fc = 380 + 1500 * swell ** 1.6
        tone = brassy(f, fc, rng, 6000, slope=0.55)
        buzz = minphase(rng.standard_normal(m), chain(bp(300, 3000, 1), bump(f0 * 4, 2, 4)))[:m] * (0.25 + 0.75 * np.exp(-t / 0.06))
        parts.append((t0, (norm(tone) + 0.12 * norm(buzz)) * swell, 1.0 if i else 0.85))
        t0 += d + float(q['gap'])
    x = norm(lay(*parts))
    dur = t0 + 1.2
    x = fit(x, dur, 0.02)
    wet = dsp.fft_conv(x, dsp.ir('big'))[:n_(dur)]
    return fit(dsp.stereo(x) + 0.35 * norm(wet), dur, 0.3)


# ============================================================================ impact stories and farm animals (Nine Hours)
CUP = [(2150, .022, 1.0), (3380, .016, .75), (4950, .011, .45), (6900, .007, .25)]   # a small ceramic cup on a shelf
CART = [(95, .06, .7), (140, .055, 1.0), (205, .045, .85), (290, .035, .7), (410, .026, .5), (590, .019, .3)]  # a loaded cart


@sound('rumble')
def rumble(rng, p):
    """A deep earth rumble (a quake far off, something huge coming): a 22-140 Hz roll that swells and fades in slow pulses,
    a 120-600 Hz body so a phone speaker carries it, a faint grit of things rattling; params: dur (2.5), swell (0.4: share of
    dur to full), grit (0.3)."""
    q = P(p, dur=2.5, swell=0.4, grit=0.3)
    dur = float(q['dur'])
    n = n_(dur)
    t = t_(n)
    env = (smoothstep(t / max(float(q['swell']) * dur, 0.05)) * (1 - smoothstep((t - 0.65 * dur) / (0.35 * dur)))
           * (0.72 + 0.28 * smooth_rand(n, 2.5, rng)))
    roll = minphase(rng.standard_normal(n), chain(hp(22, 2), lp(140, 3), bump(55, 1.0, 6)))[:n]
    body = minphase(rng.standard_normal(n), bp(120, 600, 1))[:n] * (0.6 + 0.4 * smooth_rand(n, 6, rng))
    grit = crackle(dur, rng, 45 * env, (900, 4200), sigma=1.0)[:n]
    x = saturate(norm(norm(roll) * env + 0.7 * norm(body) * env + 0.35 * float(q['grit']) * norm(grit)), 1.6)
    return fit(np.stack([x, np.roll(x, n_(0.011))], 1), dur, 0.2)


@sound('cups.rattle')
def cups_rattle(rng, p):
    """Cups chattering on a wooden shelf as the ground shakes: fast, uneven ceramic ticks (2-7 kHz rings) from each cup, soft
    wood knocks under them, swelling and fading; stereo; params: dur (1.6), cups (5), rate (30 ticks a second in all)."""
    q = P(p, dur=1.6, cups=5, rate=30.0)
    dur, k = float(q['dur']), max(1, int(q['cups']))
    n = n_(dur)
    t = t_(n)
    env = (smoothstep(t / (0.3 * dur)) * (1 - smoothstep((t - 0.62 * dur) / (0.38 * dur)))
           * (0.55 + 0.45 * np.abs(smooth_rand(n, 6, rng))))
    out = np.zeros((n, 2))
    for _ in range(k):
        sc = rng.uniform(0.82, 1.25)
        ring = norm(modal([(f * sc, d, a) for f, d, a in CUP], 0.08, tau=9e-5, rng=rng, jitter=(.03, .1, .3)))
        tr = np.zeros(n)
        hit = rng.random(n) < float(q['rate']) / k * 2.0 * env / SR
        tr[hit] = rng.lognormal(0, 0.5, int(hit.sum()))
        if hit.any():
            out += dsp.pan_bal(norm(dsp.fft_conv(tr, ring)[:n]), rng.uniform(-0.6, 0.6)) * undb(rng.normal(0, 2))
    wood = crackle(dur, rng, 9 * env, (200, 1400), sigma=0.6)[:n]
    x = lay((0, norm(out), 1.0), (0, norm(wood), 0.25))
    return fit(x, dur, 0.1)


def _bleat_voice(f, env, fs, rng, breath=0.05, hi=4500.0):
    """A voiced animal call on the pitch track f (array) through vowel formants fs, with a little breath noise."""
    n = len(f)
    src = _glottal(f, slope=0.75, bright=3200, kmax_hz=hi) + breath * minphase(rng.standard_normal(n), hp(800, 1))
    return minphase(src * env, _vowel(fs, hi))[:n]


@sound('goat.bleat')
def goat_bleat(rng, p):
    """A goat's bleat, mehh-eh-eh: a nasal 'm' opening into a quavering 'eh' (the pitch and loudness wobble 7-9 times a
    second), falling away at the end; params: pitch (380 Hz; a kid goat is higher), dur (0.75)."""
    q = P(p, pitch=380.0, dur=0.75)
    dur, f0 = float(q['dur']), float(q['pitch'])
    n = n_(dur)
    t = t_(n)
    wob = rng.uniform(7, 9)
    f = (f0 * (0.92 + 0.1 * smoothstep(t / 0.08)) * (1 - 0.12 * smoothstep((t - 0.55 * dur) / (0.45 * dur)))
         * (1 + 0.05 * np.sin(2 * np.pi * wob * t)) * (1 + 0.01 * smooth_rand(n, 25, rng)))
    am = (0.62 + 0.38 * np.sin(2 * np.pi * wob * t + 0.6)) * smoothstep(t / 0.03) * (1 - smoothstep((t - dur + 0.12) / 0.12))
    m = smoothstep(t / 0.09)                                                             # the 'm' opens into the vowel
    eh = _bleat_voice(f, am * m, [(560, 5, 13), (1750, 6, 11), (2550, 7, 7)], rng, breath=0.08)
    hum = _bleat_voice(f, am * (1 - m), [(260, 4, 10), (2200, 6, 2)], rng, breath=0.0, hi=1500)
    return fit(saturate(lay((0, norm(eh), 1.0), (0, norm(hum), 0.35)), 1.4), dur, 0.05)


@sound('chicken.cluck')
def chicken_cluck(rng, p):
    """A hen clucking, bok bok bok... b'gawk: short rough clucks at uneven gaps, the last one a longer rising squawk;
    params: count (4), squawk (true)."""
    q = P(p, count=4, squawk=True)
    parts, t0 = [], 0.0
    for i in range(max(1, int(q['count']))):
        last = bool(q['squawk']) and i == int(q['count']) - 1 and i > 0
        d = rng.uniform(0.28, 0.36) if last else rng.uniform(0.055, 0.08)
        m = n_(d)
        t = t_(m)
        f0 = rng.uniform(420, 520)
        f = f0 * ((1.0 + 0.55 * smoothstep((t - 0.06) / 0.08) - 0.25 * smoothstep((t - 0.18) / 0.1)) if last
                  else (1.12 - 0.25 * t / d)) * (1 + 0.04 * smooth_rand(m, 60, rng))
        env = smoothstep(t / 0.008) * (1 - smoothstep((t - d + 0.03) / 0.03))
        v = _bleat_voice(f, env, [(850, 4, 12), (1650, 5, 9), (3100, 6, 6)], rng, breath=0.25)
        parts.append((t0, norm(saturate(v, 2.5)), 1.0 if last else rng.uniform(0.6, 0.85)))
        t0 += d + rng.uniform(0.12, 0.3)
    return fit(norm(lay(*parts)), t0 + 0.05, 0.03)


@sound('dog.bark')
def dog_bark(rng, p):
    """A dog barking, ruff ruff: each bark a harsh, breathy burst whose pitch drops fast, through a big open mouth;
    params: count (2), size (1: bigger = lower and longer), gap (0.28)."""
    q = P(p, count=2, size=1.0, gap=0.28)
    s = max(0.5, float(q['size']))
    parts, t0 = [], 0.0
    for i in range(max(1, int(q['count']))):
        d = rng.uniform(0.13, 0.17) * s ** 0.5
        m = n_(d)
        t = t_(m)
        f = rng.uniform(420, 500) / s ** 0.6 * (0.55 + 0.45 * np.exp(-t / (0.04 * s))) * (1 + 0.05 * smooth_rand(m, 80, rng))
        env = smoothstep(t / 0.006) * np.exp(-np.maximum(t - 0.03, 0) / (0.06 * s))
        v = _bleat_voice(f, env, [(620 / s ** 0.3, 3, 12), (1350 / s ** 0.3, 4, 9), (2500 / s ** 0.3, 5, 5)], rng, breath=0.35)
        parts.append((t0, norm(saturate(v, 3.0)), 1.0 if i == 0 else rng.uniform(0.8, 0.95)))
        t0 += d + float(q['gap']) * rng.uniform(0.85, 1.15)
    x = norm(lay(*parts))
    wet = dsp.fft_conv(x, dsp.ir('big'))[:len(x)]
    return fit(dsp.stereo(x) + 0.12 * norm(wet), t0 + 0.15, 0.05)


@sound('flock.takeoff')
def flock_takeoff(rng, p):
    """A whole flock lifting off at once: dozens of small wings beating fast (8-13 beats a second) at their own moments,
    spread across, thinning as they climb away; stereo; params: birds (24), dur (2.2)."""
    q = P(p, birds=24, dur=2.2)
    dur = float(q['dur'])
    parts = []
    for _ in range(max(1, int(q['birds']))):
        s, rate = rng.uniform(0.16, 0.26), rng.uniform(8, 13)
        t0 = 0.6 * rng.beta(1.3, 2.5)
        pan = rng.uniform(-0.9, 0.9)
        beats = int(rng.uniform(0.6, 1.4) * rate)
        for b in range(beats):
            tb = t0 + b / rate * (1 + rng.normal(0, 0.03))
            if tb > dur - 0.1:
                break
            g = float(undb(rng.normal(0, 1.5))) * max(0.0, 1 - tb / dur) ** 1.3
            parts.append((tb, dsp.pan_bal(_flap(rng, s), pan), g))
    return fit(norm(lay(*parts)), dur, 0.3)


@sound('wood.crack')
def wood_crack(rng, p):
    """A loaded cart's wheel snapping off: a sharp splintering crack, the cart's corner slamming down a beat later (a heavy
    wooden thud with a sub), loose bits rattling after; params: drop (0.14 s from the crack to the slam)."""
    q = P(p, drop=0.14)
    tr = np.zeros(n_(0.09))
    hit = rng.random(len(tr)) < 2600 * np.exp(-t_(len(tr)) / 0.025) / SR
    tr[hit] = rng.lognormal(0, 0.8, int(hit.sum())) * rng.choice([-1.0, 1.0], int(hit.sum()))
    tr[0] = 4.0
    snap = minphase(tr, chain(bp(700, 7500, 2), bump(2600, 1.2, 6)))
    snap = lay((0, norm(snap), 1.0), (0, norm(modal(dense_modes(rng, 600, 6000, 30, 0.2, q=40), 0.15, tau=1e-4)), 0.6))
    slam = layered_hit(rng, CART, 1.2e-3, thock_w=1.2, drive=3.0, sub=(58, 38, 0.06, 0.22, 0.9, 2.2), rattles=4)
    bits = crackle(0.6, rng, 30 * np.exp(-t_(n_(0.6)) / 0.2), (800, 5000), sigma=0.9)
    dt = float(q['drop'])
    return fit(norm(lay((0, saturate(snap, 2.0), 0.9), (dt, slam, 1.0), (dt + 0.05, norm(bits), 0.25))), dt + 0.9, 0.1)


IDS = list(REGISTRY)
# Swells build up to their peak: `at` is where they start (or, with `align: peak` in video.yaml, where they peak);
# the mixer's first-audible-sample check (E2) skips them.
SWELLS = ('whoosh.short', 'whoosh.long', 'swish', 'riser', 'rumble', 'cups.rattle')  # sounds that build in on purpose (no onset check)


def make(sid, seed=0, params=None, cache_dir=None):
    """The sound for an id (cached). Cues: peak 1; beds: stereo, unit RMS, params.dur seconds long."""
    if sid not in REGISTRY:
        raise KeyError(f'unknown sfx id "{sid}"; valid ids: {" ".join(IDS)}')
    params = dict(params or {})
    f = None
    if cache_dir:
        d = Path(cache_dir) / 'sfx'
        d.mkdir(parents=True, exist_ok=True)
        f = d / f'{dsp.key_hash("sfx", CODE, sid, seed, params)}.wav'
        if f.exists():
            return sf.read(str(f), dtype='float64')[0]
    e = REGISTRY[sid]
    x = np.asarray(e.fn(seeded(f'{sid}#{seed}'), params), float)
    x = unit_rms(x) if e.kind == 'bed' else norm(x)
    if f:
        sf.write(str(f), x.astype(np.float32), SR, subtype='FLOAT')
    return x
