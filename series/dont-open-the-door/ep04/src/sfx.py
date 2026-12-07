#!/usr/bin/env python3
"""Part 4 ("Never Dark", story v2): the episode's own sound effects, ambience and music beds, synthesized locally
(numpy + the shared DSP in tools/animatic/sound_design.py; no samples, nothing downloaded, nothing copyrighted).
src/sound.py places them. (Locally synthesized sound, not AI output.)

The same physics as Parts 2-3: struck things are modal (a contact of some hardness exciting damped modes), creaks and
squeaks are stick-slip friction, rustles and clatters are band-limited crackle and trains of small modal hits, swishes
and whirrs are shaped noise and tones, hums are harmonic series. Every function is deterministic: its randomness comes
from sound_design.seeded(<name>), so every build is identical.

Reused as they are, not rebuilt (the series' shared sounds, the same functions and seeds): Part 3's rubber slide scuff
and socked step (sandal_scuff, sock_step), Part 2's rule-strip slide (strip_slide, seeded per rule), Part 2's freeze
stinger with Part 3's approved layers (freeze_hit, FREEZE_LAYERS), Part 1's soft pulse (pulse_run), Part 1's phone tap
(sound_design.phone_tap), Part 3's dark drone (night_drone, Part 4's own seed). New in Part 4: the old flashlight bulb's
thin buzz (frame 1's sound), the far fluorescent hum across the street, the laundromat's panels and its running dryer
(Part 4's signature sound: one function, one seed, one continuous take from the bell to the black), the brass door bell
(one bell, struck twice in the episode), the phones, the push bar, the scare hit and the glass door settling.
"""
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
sys.path.insert(0, str(ROOT / 'tools' / 'animatic'))
import sound_design as sd  # noqa: E402
from sound_design import (SR, n_, t_, undb, seeded, minphase, lp, hp, bp, bump, chain, env_ad, smoothstep, smooth_rand,  # noqa: E402
                          lay, norm, modal, click, crackle, shaped_noise, friction, sub_thump, additive, dense_modes)


def raised(t, dur):
    """A raised-cosine ramp 0 -> 1 over `dur` seconds (no corner, so no click)."""
    return 0.5 - 0.5 * np.cos(np.pi * np.clip(t / dur, 0, 1))


def pan_bal(x, p):
    """Stereo placement that never boosts (Part 3's): the far side is turned down (constant-power ratio), the near side
    stays at unity, so a cue's peak is never raised by its pan."""
    th = (p + 1) * np.pi / 4
    g = np.array([np.cos(th), np.sin(th)])
    g = g / g.max()
    x = np.asarray(x, float)
    return x[:, None] * g[None, :]


def tail_fade(x, dur):
    """The last `dur` seconds of x faded to zero (a raised cosine)."""
    x = np.array(x, float)
    k = min(len(x), n_(dur))
    if k:
        w = 0.5 + 0.5 * np.cos(np.pi * np.arange(k) / k)
        x[-k:] *= w if x.ndim == 1 else w[:, None]
    return x


def head_ramp(x, dur):
    """The first `dur` seconds of x faded in (a raised cosine)."""
    x = np.array(x, float)
    k = min(len(x), n_(dur))
    if k:
        w = 0.5 - 0.5 * np.cos(np.pi * np.arange(k) / k)
        x[:k] *= w if x.ndim == 1 else w[:, None]
    return x


def fit(x, dur, fade=0.02):
    """x cut or zero-padded to exactly `dur` seconds, its end faded over `fade`."""
    n = n_(dur)
    x = np.asarray(x, float)
    pad = np.zeros((max(0, n - len(x)),) + x.shape[1:])
    x = np.concatenate([x, pad])[:n]
    return tail_fade(x, fade)


def stereo_wide(dur, fn, seed):
    """Two decorrelated takes of a mono bed (left, right) from fn(rng, n)."""
    rng = seeded(seed)
    n = n_(dur)
    return np.stack([fn(rng, n) for _ in range(2)], 1)


# ---------------------------------------------------------------------------- objects: their modes (Hz, decay s, amp)
RUBBER = [(420, .02, .6), (780, .015, 1.0), (1350, .010, .8), (2200, .007, .5), (3400, .005, .3)]  # a rubber slide's sole
TORCH = [(900, .012, .6), (1700, .01, 1.0), (2800, .008, .8), (4200, .006, .5), (6000, .004, .3)]  # the old flashlight (Part 3's)
TVTOP = [(310, .03, .8), (540, .025, 1.0), (900, .018, .7), (1500, .012, .45), (2400, .008, .3)]  # the old TV's plastic top
BASKET = [(620, .02, .7), (1150, .015, 1.0), (1900, .012, .8), (2900, .008, .5), (4300, .006, .3)]  # a plastic laundry basket
TONGUE = [(1900, .010, 1.0), (3150, .007, .8), (4600, .005, .5), (6800, .003, .3)]  # a brass latch tongue (Parts 2-3)
BELL = [(2350, .55, 1.0), (2357, .50, .8), (3990, .32, .6), (5620, .20, .42), (7340, .12, .25), (1176, .30, .18)]  # a small
#   brass shop bell (split partials beat slowly, as a real bell's do)
ALU = [(180, .06, .7), (310, .05, 1.0), (520, .04, .8), (840, .03, .6), (1300, .02, .45), (2050, .014, .3)]  # the glass
#   door's aluminium frame and leaf
GLASS_PANE = [(1650, .03, .7), (2700, .025, 1.0), (3900, .018, .7), (5300, .012, .45), (7100, .008, .3)]  # its glass pane
STEEL = [(1250, .02, 1.0), (2300, .015, .8), (3700, .010, .6), (5400, .007, .4), (7600, .005, .25)]  # the push bar
PHONE_BODY = [(240, .010, .7), (520, .008, .6), (1450, .004, .5), (2900, .003, .35)]  # a phone's body on the table
FOLD_TABLE = [(160, .04, .8), (330, .03, 1.0), (610, .02, .6), (1050, .014, .4)]  # the folding table's plastic top
TABLE_LEG = [(780, .02, .8), (1650, .015, 1.0), (2900, .010, .7), (4400, .007, .4)]  # its steel legs
TILE = [(380, .012, .6), (900, .009, 1.0), (1800, .006, .7), (3300, .004, .4)]  # the laundromat's floor tile
DRUM = [(95, .06, 1.0), (140, .05, .8), (210, .04, .6), (320, .03, .4), (470, .02, .25)]  # a dryer drum, clothes landing
PIVOT = [(300, .04, .7), (520, .035, 1.0), (880, .025, .8), (1400, .018, .5), (2200, .012, .3)]  # the door's pivot and closer
CONCRETE = [(240, .008, .6), (520, .006, 1.0), (1100, .004, .7), (2300, .003, .4)]  # the sidewalk


def ease_out_speed(t, t0, t1):
    """The speed (normalised to 1 at its peak) of an EASE.out move from t0 to t1 (fastest at the start, zero at the end)."""
    p = np.clip((t - t0) / max(t1 - t0, 1e-6), 0, 1)
    return np.where((t >= t0) & (t <= t1), 1 - p, 0.0)


# ============================================================================ B01-B08: the apartment, flashlight only
BUZZ_F0 = 117.0  # Hz: the buzz's fundamental (its harmonics from ~700 Hz up are what is heard: a thin buzz, no low end)


def bulb_buzz(f0, seed='ep04-bulb-buzz'):
    """Frame 1's sound (A3): the thin buzz of the old flashlight bulb, a loose filament on weak batteries. A harmonic
    series on the per-sample fundamental `f0` (array, Hz; the pitch sags with the dim in B05) shaped as a thin buzz
    (harmonics weighted k^-0.55 with a formant near 2.8 kHz and a second near 5 kHz), high-passed at 600 Hz (4th order:
    no sub-bass, no low end at all, so nothing under the hook line), plus the filament's faint hiss (3-8 kHz) riding a
    slow flutter of the contact (2-6 Hz). Mono, unit RMS; the level curve is the caller's."""
    rng = seeded(seed)
    n = len(f0)
    t = t_(n)
    tone = additive(f0, lambda k, fk: k ** -0.55 * (1 + 2.5 * np.exp(-0.5 * (np.log2(np.maximum(fk, 1) / 2800) / 0.5) ** 2)
                                                        + 1.2 * np.exp(-0.5 * (np.log2(np.maximum(fk, 1) / 5000) / 0.4) ** 2)),
                    7500, rng)
    flutter = 1 + 0.06 * smooth_rand(n, 4, rng) + 0.03 * smooth_rand(n, 11, rng)
    hiss = minphase(rng.standard_normal(n), bp(3000, 8000, 2))
    x = (norm(tone) + 0.05 * norm(hiss)) * flutter
    x = minphase(x, hp(600, 4))
    return x / np.sqrt(np.mean(x[: min(n, SR)] ** 2) + 1e-20)


def sandal_scuff(rng, weight=1.0):
    """Part 3's: one rubber slide sandal scuffing the wooden floor (the sole's flat slap through the floor's upper modes,
    a short rubber squeak-drag, a light heel tap)."""
    slap = norm(modal(sd.FLOOR[3:9], 0.15, tau=rng.uniform(1.6e-3, 2.4e-3), rng=rng, jitter=(.05, .1, 1.5)))
    m = n_(0.06)
    drag = minphase(rng.standard_normal(m) * env_ad(m, 0.006, 0.02), bp(900, 4500))
    x = lay((0, slap, 1.0), (0, norm(click(rng, 0.003, (700, 4200))), 0.5), (rng.uniform(0.004, 0.012), norm(drag), 0.35))
    return norm(x) * weight * undb(rng.normal(0, 0.8))


def slide_drag(dur, seed, rate=(40, 95), squeal_hz=1250, slow=False):
    """Brody's rubber slide pivoting on the boards as he turns: the sole's stick-slip (a rubbery chatter through the
    sole's and the floor's upper modes, its rate following the move: fastest at once, easing out) and a soft rubber
    squeal; the first slip is the biggest (the sole breaking free on the frame). slow: a long, slower, softer drag."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    sp = ease_out_speed(t, 0, dur) ** (0.6 if slow else 0.8)
    r0, r1 = rate
    rr = r0 + (r1 - r0) * sp + 6 * smooth_rand(n, 5, rng)
    amp = raised(t, 0.003) * (0.3 + 0.7 * sp) * (0.8 + 0.2 * smooth_rand(n, 9, rng))
    modes = RUBBER + [(f, d * 0.6, a * 0.5) for f, d, a in sd.FLOOR[4:9]]
    x = friction(dur, rng, rr, amp, modes, squeal=(squeal_hz * (1 + 0.04 * smooth_rand(n, 4, rng) - 0.05 * (1 - sp)), 0.10 * sp),
                 first_slip=1.4)
    x = minphase(norm(x), chain(hp(350, 2), lp(7000, 2)))
    return fit(x, dur, min(0.06, dur / 3))


def brody_turn_scuff(dur, seed, sets=(), slow=False):
    """A slide drag from the cue's start (the turn) plus the sandal's set-downs at `sets` (seconds from the start):
    one rubber scuff per foot contact (Part 3's sandal_scuff)."""
    rng = seeded(seed + '-sets')
    drag = slide_drag(dur, seed, slow=slow)
    return lay((0, drag, 1.0), *[(s, sandal_scuff(rng, w), 0.8) for s, w in sets])


def sock_squeak(dur, seed, f0=1500.0, tile=False):
    """A white sock squeaking on the floor as the weight comes onto it (Milo has no shoes): cotton on varnished boards
    (or glazed tile: brighter and longer) in stick-slip, a thin squeal rising a little as the foot loads, a soft
    cotton drag under it; starts on its frame with the first slip."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    body = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.7
    amp = raised(t, 0.004) * (0.45 + 0.55 * body)
    fq = f0 * (1 + 0.07 * smoothstep(t / dur) + 0.015 * smooth_rand(n, 7, rng))
    modes = (TILE if tile else [(f, d, a) for f, d, a in sd.FLOOR[3:9]])
    x = friction(dur, rng, (70 if tile else 95) + 40 * body, amp, modes, squeal=(fq, 0.5 * body), first_slip=1.2)
    drag = minphase(rng.standard_normal(n), bp(800, 5000, 2)) * amp
    x = lay((0, norm(x), 1.0), (0, norm(drag), 0.25))
    x = minphase(x, chain(hp(700 if tile else 600, 2), lp(9000 if tile else 6500, 2)))
    return fit(x, dur, 0.04)


def sock_step(rng, weight=1.0):
    """Part 3's: Milo's socked foot on the wooden floor (a soft heel through the floor's modes, the toe a moment later,
    a little cotton scuff)."""
    heel = modal(sd.FLOOR, 0.35, tau=rng.uniform(4.0e-3, 5.5e-3), rng=rng, jitter=(.04, .1, 1.5))
    toe = modal(sd.FLOOR, 0.3, tau=rng.uniform(3.0e-3, 4.0e-3), rng=rng, jitter=(.05, .1, 1.5))
    m = n_(0.05)
    scuff = minphase(rng.standard_normal(m) * env_ad(m, 0.004, 0.012), bp(700, 4000))
    x = lay((0, norm(heel), 1.0), (rng.uniform(0.02, 0.035), norm(toe), rng.uniform(0.35, 0.5)), (0, norm(scuff), rng.uniform(0.18, 0.26)))
    return norm(x) * weight * undb(rng.normal(0, 0.8))


def back_off_steps(steps, seed='ep04-back-off'):
    """B08 'back-off': Milo backing away from the propped flashlight one soft step at a time: on the event his weight
    shifts back (a soft cotton scuff and the board ticking under the heel), then one socked step on each foot contact
    (`steps`: (seconds from the cue's start, weight)); soft, the last two a close."""
    rng = seeded(seed)
    m = n_(0.07)
    scuff = minphase(rng.standard_normal(m) * env_ad(m, 0.003, 0.02), bp(900, 5000))
    tick = norm(modal(sd.BOARD, 0.15, tau=6e-4, rng=rng, jitter=(.03, .1, 1)))
    shift = lay((0, norm(scuff), 1.0), (0, tick, 0.8))
    return lay((0, norm(shift), 0.7), *[(s, sock_step(rng, w), 1.0) for s, w in steps])


def far_fluorescent_hum(dur, seed='ep04-far-hum'):
    """B06 'cut-so': the laundromat's lights across the street heard faintly through the bare window glass: the panels'
    120 Hz hum and its harmonics (the strongest at 240 Hz), the ballasts' faint buzz riding on it, all through the glass
    and the distance (low-passed 1.6 kHz, high-passed 90 Hz). Two decorrelated sides. Unit RMS, a 3 ms head ramp (it is
    there on the cut)."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    out = np.zeros((n, 2))
    for ch in range(2):
        f = 120 * (1 + 0.0006 * smooth_rand(n, 0.3, rng))
        ph = 2 * np.pi * np.cumsum(f) / SR
        hum = sum(undb(g) * np.sin(k * ph + rng.uniform(0, 6.28)) for k, g in ((1, -3), (2, 0), (3, -4), (4, -7), (5, -11), (6, -12),
                                                                                (7, -16), (8, -18), (10, -22)))
        buzz = minphase(rng.standard_normal(n), bp(500, 1500)) * (0.5 + 0.5 * np.sin(ph)) ** 6
        x = norm(hum) + undb(-14) * norm(buzz)
        out[:, ch] = minphase(x, chain(hp(90, 2), lp(1600, 2))) * (1 + 0.04 * np.sin(2 * np.pi * 0.17 * t + rng.uniform(0, 6.28)))
    out = out / np.sqrt(np.mean(out ** 2))
    return head_ramp(out, 0.003)


def basket_creak(dur=0.36, seed='ep04-basket'):
    """B07 'step-in': the plain plastic laundry basket on Brody's hip creaking as he steps in: the basket's plastic
    flexing in stick-slip through its modes (0.6-4.3 kHz, a faint squeal near 1.6 kHz), a soft rustle of the clothes in
    it. Starts with the first slip on the event."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    sp = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.5
    amp = raised(t, 0.003) * (0.45 + 0.55 * sp)
    x = friction(dur, rng, 28 + 30 * sp + 5 * smooth_rand(n, 6, rng), amp, BASKET,
                 squeal=(1600 * (1 + 0.04 * smooth_rand(n, 5, rng)), 0.08 * sp), first_slip=1.4)
    cloth = crackle(dur, rng, 150 + 500 * sp, (900, 6000), sigma=0.7)[:n] * amp
    x = lay((0, norm(x), 1.0), (0, norm(cloth), 0.3))
    return fit(minphase(x, hp(500, 2)), dur, 0.06)


def boop(seed='ep04-boop'):
    """B07's tiny comic 'boop' just after 'laundry': a soft round blip, a sine with a little of its octave dropping
    520 -> 390 Hz, a 4 ms attack and a 0.13 s life (it isn't in frame: the comedy is the line's)."""
    rng = seeded(seed)
    dur = 0.16
    n = n_(dur)
    t = t_(n)
    f = 390 + 130 * np.exp(-t / 0.045)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sin(ph) + 0.25 * np.sin(2 * ph + 0.7) + 0.06 * np.sin(3 * ph)) * raised(t, 0.004) * np.exp(-np.maximum(t - 0.03, 0) / 0.045)
    x = x * (1 + 0.0 * rng.normal())
    return fit(x, dur, 0.04)


def torch_set_down(seed='ep04-torch-down'):
    """B08 'prop-down': the old flashlight's plastic base clicking down on the TV's plastic top: a hollow plastic knock
    (the TV top's modes, a fairly hard contact) under the barrel's own click, and the cells inside settling (two tiny
    ticks after it)."""
    rng = seeded(seed)
    knock = lay((0, norm(modal(TVTOP, 0.12, tau=4e-4, rng=rng, jitter=(.03, .1, 1))), 1.0),
                (0, norm(modal(TORCH, 0.06, tau=1.6e-4, rng=rng, jitter=(.03, .1, 1))), 0.8),
                (0, norm(click(rng, 0.0015, (1200, 7000))), 0.35))
    cells = lay(*[(dt, norm(modal(TORCH[1:], 0.03, tau=2e-4, rng=rng, jitter=(.05, .1, 1.5))), g)
                  for dt, g in ((rng.uniform(0.009, 0.013), 0.3), (rng.uniform(0.022, 0.03), 0.15))])
    return sd.saturate(lay((0, norm(knock), 1.0), (0, norm(cells), 0.5)), 1.5)


def pack_clatter(dur=0.32, seed='ep04-pack'):
    """B08 'pack' (off frame, Brody by the hall mouth): the two phones and their cables dropped into the plastic basket
    in the gap after 'gone.': each phone a dull thump on the clothes with the basket's rim ticking, the cables' plugs
    clicking on each other and slithering in. Distant: low-passed at 5 kHz; over in `dur`."""
    rng = seeded(seed)

    def phone(g):
        m = n_(0.08)
        thump = minphase(rng.standard_normal(m) * env_ad(m, 0.002, 0.018), bp(180, 1400))
        return norm(lay((0, norm(thump), 1.0), (0.003, norm(modal(BASKET, 0.06, tau=5e-4, rng=rng, jitter=(.04, .1, 1))), 0.5),
                        (0.001, norm(modal(PHONE_BODY, 0.04, tau=8e-4, rng=rng)), 0.4))) * g
    plugs = [(rng.uniform(0.07, 0.24), norm(modal([(3100, .004, 1.0), (4700, .003, .6), (6300, .002, .3)], 0.02, tau=1e-4, rng=rng,
                                                    jitter=(.05, .1, 2))), rng.uniform(0.15, 0.35)) for _ in range(6)]
    m = n_(0.16)
    slither = minphase(rng.standard_normal(m), bp(1200, 5000)) * raised(t_(m), 0.02) * np.exp(-t_(m) / 0.06)
    x = lay((0, phone(1.0), 1.0), (rng.uniform(0.08, 0.1), phone(0.75), 1.0), (0.05, norm(slither), 0.25), *plugs)
    x = minphase(x, lp(5000, 2))
    return fit(x, dur, 0.06)


def latch_click(seed, slab_weight=0.55):
    """Part 3's latch_click (its seed and the slab's weight made parameters): the brass tongue snapping out of (or into) the strike plate (bright, short), the hollow slab's
    knock and the tongue's small second tick a few ms later. Dry."""
    rng = seeded(seed)
    slab = norm(modal([(f, d * 0.6, a) for f, d, a in sd.DOOR[2:10]], 0.25, tau=0.9e-3, rng=rng, jitter=(.02, .1, 1)))
    x = lay((0, norm(modal(TONGUE, 0.06, tau=1.2e-4, rng=rng, jitter=(.02, .1, 1))), 1.0),
            (0.0006, slab, slab_weight), (0, norm(click(rng, 0.0015, (1500, 8000))), 0.35),
            (rng.uniform(0.003, 0.005), norm(modal(TONGUE, 0.05, tau=1.5e-4, rng=rng, jitter=(.04, .1, 1))), 0.3))
    return sd.saturate(x, 1.8)


def soft_shut(latch_at, seed='ep04-front-shut'):
    """B08 'door-shut': Milo pulling the front door shut by its corridor-side knob, carefully (no slam): the knob turning
    in his hand on the event (the latch tongue drawn back: a small brass tick), the hinges' soft creak as the leaf moves
    (EASE.inOut over the shut), the air it pushes, the slab meeting the stop softly 15 ms before the latch, and the
    tongue released home into the strike at `latch_at` (S07's last frame): a crisp, small click. Then still."""
    rng = seeded(seed)
    dur = latch_at + 0.12
    n = n_(dur)
    t = t_(n)
    p = np.clip(t / latch_at, 0, 1)
    sp = np.where(t <= latch_at, np.sin(np.pi * p) ** 1.5, 0.0)
    creak = friction(latch_at, rng, 10 + 22 * sp[:n_(latch_at)], (0.25 + 0.75 * sp[:n_(latch_at)]) * raised(t[:n_(latch_at)], 0.01),
                     [(240, .05, .8), (430, .04, 1.0), (760, .03, .8), (1280, .02, .5), (2100, .014, .3)],
                     squeal=(600 * (1 + 0.03 * smooth_rand(n_(latch_at), 3, rng)), 0.05), first_slip=0.6)
    air = minphase(rng.standard_normal(n), bp(150, 900)) * sp
    knob = lay((0, norm(modal(TONGUE, 0.05, tau=1.5e-4, rng=rng, jitter=(.03, .1, 1))), 1.0),
               (0.004, norm(click(rng, 0.002, (900, 6000))), 0.6))
    meet = norm(modal(sd.DOOR, 0.3, tau=4e-3, rng=rng, jitter=(.03, .1, 1)))
    home = latch_click(seed + '-home', slab_weight=0.3)
    x = lay((0, norm(knob), 0.7), (0, norm(creak), 0.35), (0, norm(air), 0.15), (latch_at - 0.015, meet, 0.45), (latch_at, home, 1.0))
    return fit(x, dur, 0.05)


# ============================================================================ B09-B16: the laundromat
def shop_bell(strikes, seed='ep04-shop-bell'):
    """The small brass bell on the laundromat's glass door, rung by the door's swing: its clapper striking at `strikes`
    ((seconds from the cue's start, force)), each strike a hard little contact on the bell's partials (BELL: split
    partials that beat slowly), ringing out about a second. One bell (one seed for its tuning) for the whole series of
    strikes; the strikes differ only by force and timing."""
    tune = seeded(seed + '-tuning')
    modes = [(f * (1 + tune.normal(0, 0.002)), d, a) for f, d, a in BELL]
    rng = seeded(seed + '-strikes-' + '-'.join(f'{s:.3f}' for s, _ in strikes))
    parts = []
    for s, g in strikes:
        ring = modal(modes, 1.6, tau=6e-5 + 4e-5 * (1 - g), rng=rng, jitter=(0.0005, 0.05, 0.8))
        parts.append((s, norm(ring) * g, 1.0))
        parts.append((s, norm(click(rng, 0.0008, (3000, 9000))) * g, 0.15))
    return lay(*parts)


def door_pull_open(seed='ep04-door-pull'):
    """B09 'door-open' frame 0: the laundromat's glass door pulled open from outside (it opens OUT): the pull handle's
    small metal clink in the hand, the door's sweep and weatherstrip coming free of the sill (a soft rubbery 'thup'
    through the aluminium leaf's low modes) and the closer arm starting to hiss as the leaf swings."""
    rng = seeded(seed)
    m = n_(0.09)
    thup = minphase(rng.standard_normal(m) * env_ad(m, 0.004, 0.025), bp(140, 700))
    leaf = norm(modal(ALU, 0.3, tau=2.5e-3, rng=rng, jitter=(.03, .1, 1)))
    clink = norm(modal(STEEL[1:], 0.05, tau=1.2e-4, rng=rng, jitter=(.03, .1, 1)))
    k = n_(0.5)
    hiss = minphase(rng.standard_normal(k), bp(700, 3500)) * raised(t_(k), 0.05) * np.exp(-t_(k) / 0.2)
    return lay((0, norm(thup), 1.0), (0, leaf, 0.6), (0, clink, 0.35), (0.02, norm(hiss), 0.08))


def panel_hum(dur, seed='ep04-panel-hum'):
    """The laundromat's ceiling of glowing panels, edge to edge: an even hum. 120 Hz and its harmonics (the 240 Hz
    strongest, a phone hears from there up), a faint ballast buzz riding the 120 Hz cycle (1-3 kHz) and the faintest
    high ballast whine (a 9.2 kHz tone); several panels slightly apart in phase on each side (stereo). Unit RMS."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    out = np.zeros((n, 2))
    for ch in range(2):
        x = np.zeros(n)
        for p in range(3):
            f = 120 * (1 + 0.0004 * smooth_rand(n, 0.2, rng))
            ph = 2 * np.pi * np.cumsum(f) / SR + rng.uniform(0, 6.28)
            x += sum(undb(g) * np.sin(k * ph + rng.uniform(0, 6.28)) for k, g in ((1, -6), (2, 0), (3, -7), (4, -9), (5, -14), (6, -13),
                                                                                    (8, -19), (10, -23), (12, -26), (16, -30)))
        buzz = minphase(rng.standard_normal(n), bp(1000, 3000)) * (0.5 + 0.5 * np.sin(2 * np.pi * 120 * t)) ** 8
        whine = np.sin(2 * np.pi * 9200 * (1 + 0.0003 * smooth_rand(n, 0.5, rng)) * t + rng.uniform(0, 6.28))
        x = norm(x) + undb(-22) * norm(buzz) + undb(-34) * whine
        out[:, ch] = minphase(x, hp(80, 2))
    return out / np.sqrt(np.mean(out ** 2))


DRYER_REV_HZ = 0.8  # the running dryer's drum: 0.8 rev/s from episode t 0 (lib/ep04-set.js dryerAngleAt, OPEN_P4.q14)


def dryer_tumble(dur, t0, seed='ep04-dryer'):
    """Part 4's signature sound: the laundromat's one running dryer, a steady tumble (q14: it never stops, not even
    under the voices, until the black). The motor's low hum (60/120 Hz) and the drum's rumble breathing with each turn,
    the blower's air through the vent, and the clothes: each turn of the drum (DRYER_REV_HZ, in phase with the drum the
    animation turns: `t0` is the cue's episode start, the drum's phase is 0.8 rev/s x episode t) the load is carried up
    and falls at about 0.38 of a turn (a soft heavy thump on the drum, a fabric 'flump'), a smaller item a little after
    (0.82, most turns), and now and then a button or zipper ticking on the steel. Stereo (one source, a little
    width). Unit RMS."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    T = t0 + t  # episode time
    rev = 2 * np.pi * DRYER_REV_HZ * T
    out = np.zeros((n, 2))
    motor_f = 60 * (1 + 0.001 * smooth_rand(n, 0.3, rng))
    mph = 2 * np.pi * np.cumsum(motor_f) / SR
    motor = np.sin(mph) + 0.5 * np.sin(2 * mph + 0.4) + 0.12 * np.sin(3 * mph + 1.1)
    falls = []
    k0, k1 = int(np.floor(DRYER_REV_HZ * t0)) - 1, int(np.ceil(DRYER_REV_HZ * (t0 + dur))) + 1
    for k in range(k0, k1):
        falls.append(((k + 0.38 + rng.normal(0, 0.025)) / DRYER_REV_HZ - t0, 1.0 * undb(rng.normal(0, 1.2)), 'load'))
        if rng.random() < 0.75:
            falls.append(((k + 0.82 + rng.normal(0, 0.04)) / DRYER_REV_HZ - t0, 0.45 * undb(rng.normal(0, 1.5)), 'item'))
        if rng.random() < 0.35:
            falls.append(((k + rng.uniform(0.4, 0.95)) / DRYER_REV_HZ - t0, 0.12 * undb(rng.normal(0, 2)), 'tick'))
    thumps = np.zeros(n + n_(1.0))
    for s, g, kind in falls:
        i = n_(s) if s >= 0 else -1
        if kind == 'tick':
            y = norm(modal([(2900, .01, 1.0), (4300, .007, .6), (6100, .005, .3)], 0.06, tau=1.5e-4, rng=rng, jitter=(.05, .1, 1.5)))
        else:
            m = n_(0.12)
            flump = minphase(rng.standard_normal(m) * env_ad(m, 0.006, 0.035), bp(150, 1200))  # 150-1200 Hz: the
            #   fabric falls read on a phone speaker (90-700 Hz was below its band)
            y = norm(lay((0, norm(modal(DRUM, 0.4, tau=rng.uniform(5e-3, 8e-3), rng=rng, jitter=(.03, .1, 1))), 1.0), (0, norm(flump), 0.7)))
        if s < 0:  # a fall that started before the cue: its tail only
            j = n_(-s)
            if j < len(y):
                thumps[:len(y) - j] += g * y[j:]
            continue
        if i >= n:
            continue
        m = min(len(y), len(thumps) - i)
        thumps[i:i + m] += g * y[:m]
    thumps = thumps[:n]
    for ch in range(2):
        rumble = minphase(rng.standard_normal(n), chain(bp(40, 260, 2), sd.tilt(60, -3))) * (0.8 + 0.2 * np.sin(rev + 0.6 * ch))
        air = minphase(rng.standard_normal(n), chain(bp(300, 2500, 1), sd.tilt(300, -2))) * (0.9 + 0.1 * smooth_rand(n, 0.4, rng))
        x = 0.55 * norm(motor) + 0.6 * norm(rumble) + 0.35 * norm(air) + 1.0 * norm(thumps) * (1.0 if ch else 0.92)
        out[:, ch] = minphase(x, hp(35, 2))
    return out / np.sqrt(np.mean(out ** 2))


def bright_air(dur, seed='ep04-laund-air'):
    """The laundromat's air (under the panels and the dryer): Part 2's room tone shape, a little brighter (tile and
    glass), decorrelated left/right."""
    rng = seeded(seed)
    n = n_(dur)
    mag = chain(hp(60, 2), sd.tilt(150, -2), lp(7000, 1))
    return np.stack([minphase(rng.standard_normal(n), mag) for _ in range(2)], 1)


def corridor_air(dur, seed='ep04-corridor-air'):
    """The dark building corridor (S07): a hollower, quieter air (a low-mid hallway resonance near 220 Hz)."""
    rng = seeded(seed)
    n = n_(dur)
    mag = chain(hp(45, 2), sd.tilt(100, -3), lp(4000, 1), bump(220, 1.2, 5))
    return np.stack([minphase(rng.standard_normal(n), mag) for _ in range(2)], 1)


def bloop(seed='ep04-bloop'):
    """B09's small comic 'bloop' just after 'shadow' (the last comic sound): a bubble, a sine sweeping up 330 -> 980 Hz
    in 70 ms with a quick decay, and a smaller second bubble 60 ms later."""
    rng = seeded(seed)

    def bub(f0, f1, d, g):
        n = n_(d)
        t = t_(n)
        f = f0 * (f1 / f0) ** smoothstep(t / (0.6 * d))
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * raised(t, 0.003) * np.exp(-np.maximum(t - 0.02, 0) / (0.3 * d)) * g
    x = lay((0, bub(330, 980, 0.11, 1.0), 1.0), (0.06, bub(520 * (1 + 0.02 * rng.normal()), 1300, 0.07, 0.35), 1.0))
    return fit(x, 0.17, 0.03)


def clock_spin(dur, seed='ep04-clock-spin'):
    """B10 'clock-spin': the corner clock spinning 6:03 -> 6:19 in the lead, as a sound: a small clock mechanism wound
    fast: its ratchet ticking (25 -> 70 ticks a second), a whirr over it (a light motor tone climbing 600 -> 1400 Hz
    and air), from the first frame (a sharp first tick). Steady to the end: the mixer cuts it dead at 0.4 s."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    rate = 25 + 45 * smoothstep(t / min(0.3, dur))
    ph = np.cumsum(rate) / SR
    idx = np.nonzero(np.diff(np.floor(ph)) > 0)[0] + 1
    tick = [(2650, .006, 1.0), (4150, .004, .7), (5900, .003, .5), (940, .01, .3)]
    parts = [(0, norm(modal(tick, 0.03, tau=1e-4, rng=rng, jitter=(.02, .1, 1))), 1.0)]
    parts += [(i / SR, norm(modal(tick, 0.03, tau=1.2e-4, rng=rng, jitter=(.04, .1, 1.5))), 0.55 * rng.lognormal(0, 0.2)) for i in idx]
    f = 600 * (1400 / 600) ** smoothstep(t / min(0.35, dur))
    whine = additive(f, lambda k, fk: [1.0, 0.4, 0.2][k - 1] if k <= 3 else 0.0, 6000, rng)
    air = minphase(rng.standard_normal(n), bp(1500, 6000))
    x = lay(*parts, (0, (0.5 * norm(whine) + 0.35 * norm(air)) * raised(t, 0.01), 0.6))
    return minphase(x[:n], hp(500, 2))


def phone_buzz(seed, f_motor, dur=0.26):
    """A phone vibrating face-up on the folding table (B10's screens lighting): the motor's buzz (`f_motor` Hz, each
    turn knocking the phone's body against the table top: a pulse train through the phone's and the table's modes) with
    a 15 ms rise and a 30 ms fall; a little rough (the knock varies)."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    f = f_motor * (1 + 0.01 * smooth_rand(n, 8, rng))
    ph = np.cumsum(f) / SR
    idx = np.nonzero(np.diff(np.floor(ph)) > 0)[0] + 1
    train = np.zeros(n)
    train[idx] = rng.lognormal(0, 0.25, len(idx))
    train[0] = 1.0
    body = sd.fft_conv(train, modal(PHONE_BODY + FOLD_TABLE, 0.08, rng=rng, jitter=(.02, .05, .5)))[:n]
    hum = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.4 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    x = (norm(body) + 0.3 * norm(hum)) * raised(t, 0.012) * np.clip((dur - t) / 0.03, 0, 1)
    return minphase(x, hp(120, 2))


def soft_ding(seed='ep04-ding'):
    """B10 'ding': a soft notification ding after 'delivered': one bell-like note (G6) with its upper partials, a 3 ms
    attack, ringing about 0.5 s (one note: Part 1's app ding has two)."""
    f = 1567.98
    t = t_(n_(0.6))
    x = sum(a * np.exp(-t / d) * np.sin(2 * np.pi * f * r * t + 0.5 * i) for i, (r, d, a) in
            enumerate(((1.0, .22, 1.0), (2.0, .12, .3), (3.01, .07, .12), (4.17, .05, .06))))
    return fit(x * raised(t, 0.003), 0.6, 0.08)


def thumb_tap(seed):
    """B10 'tap-1'/'tap-2': Brody's thumb hitting the phone screen hard (Part 1's phone tap: the nail tick on the cover
    glass, the pad on the body) with the nail's bright edge (a 5-11 kHz tick: above the voice, so a tap on a word still
    reads) and a little more of the phone knocking on the table under it."""
    rng = seeded(seed + '-table')
    return lay((0, norm(sd.phone_tap(seed)), 1.0), (0, norm(click(rng, 0.0005, (5000, 11000))), 0.6),
               (0.001, norm(modal(FOLD_TABLE, 0.08, tau=1.5e-3, rng=rng)), 0.3))


def order_chime(seed='ep04-order-chime'):
    """B10 'chime': a tiny 'order placed' chime after 'here': two quick glassy notes rising a fifth (E6, B6), 70 ms
    apart, each ringing about 0.25 s."""
    def note(f, d):
        t = t_(n_(d * 5))
        y = sum(a * np.exp(-t / (d * dd)) * np.sin(2 * np.pi * f * r * t + 0.4 * i) for i, (r, dd, a) in
                enumerate(((1.0, 1.0, 1.0), (2.0, .5, .25), (3.0, .3, .08))))
        return y * raised(t, 0.002)
    x = lay((0, note(1318.5, 0.07), 0.8), (0.07, note(1975.5, 0.09), 1.0))
    return fit(x, 0.42, 0.06)


def push_bar_bang(seed='ep04-push-bar'):
    """B16 'bang-open' frame 0: Brody hitting the glass door's push bar with both hands: the steel bar slammed in and the
    latch bolt snapping back (a hard metallic clack), the aluminium leaf and its glass jolting (low-mid thock, the pane
    rattling in its frame), saturated together (tanh 3), then the leaf swinging out fast (air)."""
    rng = seeded(seed)
    bar = lay((0, norm(modal(STEEL, 0.25, tau=9e-5, rng=rng, jitter=(.02, .1, 1))), 1.0), (0, norm(click(rng, 0.0012, (1500, 9000))), 0.6))
    leaf = norm(modal(ALU, 0.5, tau=1.2e-3, rng=rng, jitter=(.02, .1, 1)))
    pane = lay(*[(dt, norm(modal(GLASS_PANE, 0.08, tau=1.5e-4, rng=rng, jitter=(.03, .1, 1))), g)
                 for dt, g in ((0.0, 0.5), (rng.uniform(0.018, 0.026), 0.4), (rng.uniform(0.045, 0.06), 0.2))])
    hit = sd.saturate(lay((0, norm(bar), 1.0), (0, leaf, 0.85), (0, norm(pane), 0.45)), 3.0)
    k = n_(0.35)
    air = minphase(rng.standard_normal(k), bp(250, 1800)) * raised(t_(k), 0.02) * np.exp(-t_(k) / 0.12)
    return lay((0, hit, 1.0), (0.01, norm(air), 0.12))


def flip_slap(rng, weight=1.0, far=0.0):
    """One slide sandal slapping the sidewalk as Brody walks out: the sole slapping the concrete and snapping back up
    against his heel ('thwap': a broadband slap, a short flap tone near 260 Hz falling), a hard little contact on the
    concrete. far (0..1): distance and the door's glass swinging between (quieter, duller)."""
    m = n_(0.1)
    tt = t_(m)
    pitch = rng.uniform(0.92, 1.08)
    f = 260 * pitch * (1 + 0.6 * np.exp(-tt / 0.02))
    thwop = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ad(m, 0.0008, 0.022)
    x = lay((0, norm(click(rng, 0.0035, (600, 6000))), 1.0), (0, thwop, 0.55),
            (0, norm(modal(CONCRETE, 0.05, tau=4e-4, rng=rng, jitter=(.05, .1, 1))), 0.6),
            (rng.uniform(0.045, 0.07), norm(click(rng, 0.002, (900, 5000))), 0.25))
    if far > 0:
        x = minphase(x, lp(7000 - 3500 * far, 2))
    return norm(x) * weight * undb(rng.normal(0, 0.7))


def slide_slaps(times, seed='ep04-slaps'):
    """Brody's slides slapping the lit strip, one per foot contact: `times` = (seconds from the cue's start, weight,
    far)."""
    rng = seeded(seed)
    return lay(*[(s, flip_slap(rng, w, far), 1.0) for s, w, far in times])


def strip_slide(seed, dur=0.24):
    """Part 2's rule-strip slide (the same function as Parts 2-3; Part 4 seeds it 'rule-strip-6'): a quick paper 'fwip',
    fibre crackle riding on it, a small settle tick as it stops."""
    rng = seeded(seed)

    def mag(tt, f):
        fc = 1400 * (4800 / 1400) ** min(tt / dur, 1.0)
        return np.exp(-0.5 * (np.log2(np.maximum(f, 20) / fc) / 0.8) ** 2)
    x = shaped_noise(dur, rng, mag, size=1024, hop=128)
    n = len(x)
    t = t_(n)
    env = raised(t, 0.004) * (0.45 + 0.55 * np.exp(-t / 0.06)) * np.clip((dur - t) / 0.04, 0, 1)
    fib = crackle(dur, rng, 300 + 2200 * env, (1800, 9000), sigma=0.7)[:n] * env
    tick = norm(click(rng, 0.002, (1200, 6000)))
    return lay((0, norm(x) * env, 1.0), (0, norm(fib), 0.45), (dur - 0.035, tick, 0.25))


def sleeve_swish(seed='ep04-sleeve'):
    """B16 'arm-in': Milo's sleeve whipping into frame for the door: a cloth swish (a noise band sweeping 1.4 -> 5 kHz
    over 0.18 s, a 6 ms rise) with the fabric's crinkle, above the narrator's strongest band."""
    rng = seeded(seed)
    dur = 0.22

    def mag(tt, f):
        fc = 1400 * (5000 / 1400) ** min(tt / 0.18, 1.0)
        return np.exp(-0.5 * (np.log2(np.maximum(f, 20) / fc) / 0.7) ** 2)
    x = shaped_noise(dur, rng, mag, size=1024, hop=128)
    t = t_(len(x))
    env = raised(t, 0.006) * np.exp(-np.maximum(t - 0.05, 0) / 0.06)
    crink = crackle(dur, rng, 600 + 3000 * env, (2500, 9000), sigma=0.6)[:len(x)] * env
    return fit(minphase(lay((0, norm(x) * env, 1.0), (0, norm(crink), 0.35)), hp(1100, 2)), dur, 0.03)


def table_skid(dur=0.15, seed='ep04-table-skid'):
    """B15 'cut-thats': the folding table's rubber-capped steel feet skidding on the tile as Brody springs off it: the
    table top's knock on the push-off, the feet juddering (stick-slip at 60-110 slips a second through the legs' modes,
    a rubber squeal near 1.9 kHz), stopping; high-passed at 1 kHz so it sits over Brody's voice."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    sp = ease_out_speed(t, 0, dur) ** 0.7
    amp = raised(t, 0.002) * (0.35 + 0.65 * sp)
    x = friction(dur, rng, 60 + 50 * sp + 8 * smooth_rand(n, 7, rng), amp, TABLE_LEG + TILE[1:],
                 squeal=(1900 * (1 + 0.05 * smooth_rand(n, 5, rng)), 0.18 * sp), first_slip=1.5)
    knock = norm(modal(FOLD_TABLE + TABLE_LEG, 0.12, tau=8e-4, rng=rng, jitter=(.03, .1, 1)))
    x = lay((0, norm(x), 1.0), (0, knock, 0.5))
    return fit(minphase(x, hp(1000, 2)), dur + 0.05, 0.04)


# ============================================================================ B17-B18
def brass_ring(dur=0.6):
    """Part 3's: the hit's low-mid ring for phone speakers (VIDEO_RULES E2: clean damped sines 180-290 Hz, 7 ms
    raised-cosine attack): 186 / 231 / 287 Hz, decaying in 0.10-0.16 s."""
    t = t_(n_(dur))
    y = sum(a * np.exp(-t / d) * np.sin(2 * np.pi * f * t + 0.6 * i)
            for i, (f, d, a) in enumerate(((186, .16, 1.0), (231, .13, .85), (287, .10, .7))))
    return y * raised(t, 0.007)


def scare_sub():
    """The scare hit's sub drop (E2: 'a sub drop that rings for about 1 s'): 64 -> 31 Hz, a 12 ms attack (it blooms
    just after the contact, so the two peaks never stack), ringing about 1 s (Part 3's CLACK sub)."""
    return sub_thump(64, 31, 0.3, 0.45, 1.5, drive=2.0, attack=0.012)


SCARE_LAYERS = {'body': 1.0, 'metal': 1.0, 'thock': 0.85, 'rattle': 0.5, 'ring': 0.65, 'drive': 4.5, 'sub': 0.16}  # (the weights against the
#   body hit; as Part 3's CLACK: below 250 Hz the ring and the sub take peak headroom a phone never plays, so they stay
#   light; the metal layer (1-8 kHz, ringing up to 0.22 s) and the saturation give the hit its loudness on a phone under
#   the same -2 dBFS peak: without it the hit was 2.3 dB under the loudest line's momentary loudness through a 250 Hz
#   high-pass)
METAL = [(620, .18, .5), (1050, .2, .8), (1480, .22, 1.0), (2230, .18, .9), (3100, .14, .75), (4400, .1, .55), (5900, .07, .35),
         (7800, .05, .2)]  # a heavy metal body ringing (the scare's phone band)


def scare_hit(seed='ep04-scare-hit'):
    """B17 'scare-peak', the biggest scare (E2: the loudest sound on full range AND on a phone, dry and close, a sub drop
    ringing about 1 s). It is the cut's hit, not a sound in the scene: nothing in frame makes it (the door is already
    swinging, Brody is gone, nothing is in the dark; the monster is never heard moving, its only sound is the copied
    driver's voice in B15). E2's layers: a very hard contact click (0.9-9 kHz), a heavy metallic body (ALU's modes an
    octave down, ringing longer), a heavy metal ring over it (METAL: 0.6-7.8 kHz, 0.05-0.22 s: what a phone speaker
    hears), a low-mid thock (150-505 Hz), small rattling bounces after it (16-78 ms), the clean
    186/231/287 Hz ring for phones, saturated TOGETHER (tanh SCARE_LAYERS['drive']), plus the separate sub drop
    (scare_sub, faded out over its last 0.3 s). Peak 1."""
    rng = seeded(seed)
    w = SCARE_LAYERS
    contact = lay((0, norm(click(rng, 0.0012, (900, 9000))), 1.0),
                  (0, norm(modal(dense_modes(rng, 900, 9000, 30, 0.2, q=60), 0.3, tau=0.8e-4)), 0.6))
    body = lay((0, norm(modal([(f * 0.5, d * 2.2, a) for f, d, a in ALU] + ALU[2:], 0.8, tau=0.5e-3, rng=rng, jitter=(.015, .08, 1.0))), 1.0),
               (0, norm(contact), 0.8))
    thock = norm(modal(sd.THOCK, 0.8, tau=0.9e-3, rng=rng, jitter=(.02, .08, 1.0)))
    rattle = lay(*[(dt, norm(modal(GLASS_PANE, 0.1, tau=1.2e-4, rng=rng, jitter=(.03, .1, 1))), g)
                   for dt, g in ((rng.uniform(0.016, 0.022), 1.0), (rng.uniform(0.04, 0.05), 0.5), (rng.uniform(0.068, 0.078), 0.25))])
    metal = norm(modal(METAL, 1.2, tau=1.5e-4, rng=rng, jitter=(.01, .08, 1.0)))
    mids = sd.saturate(lay((0, norm(body), w['body']), (0, thock, w['thock']), (0, norm(rattle), w['rattle']), (0, norm(brass_ring()), w['ring']),
                           (0, metal, w['metal'])),
                       w['drive'])
    sub = scare_sub()
    sub = sub * np.clip((len(sub) - np.arange(len(sub))) / n_(0.3), 0, 1)
    return norm(lay((0, mids, 1.0), (0, norm(sub), w['sub'])))


def door_settle(dur, seed='ep04-door-settle'):
    """B17 'door-settles': the glass door swinging and slowing as it settles shut, under the lines: the pivot and the
    closer creaking slowly (stick-slip whose rate and level follow the door's speed: open = 0.35 e^(-1.2t) cos^2(2.2t),
    the timeline's state), a low squeal sagging as it slows, and each time the leaf comes back to the frame (t = 0.714,
    2.142, 3.570 s) its weatherstrip meeting the jamb softly (a rubbery tap, weaker each time). From the first frame."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    ang = 0.35 * np.exp(-1.2 * t) * np.cos(2.2 * t) ** 2
    spd = np.abs(np.gradient(ang, 1 / SR))
    sp = spd / spd.max()
    amp = raised(t, 0.003) * (0.15 + 0.85 * sp ** 0.7) * np.exp(-t / 2.5)
    creak = friction(dur, rng, 8 + 26 * sp + 3 * smooth_rand(n, 3, rng), amp, PIVOT,
                     squeal=(520 * (1 - 0.12 * t / dur) * (1 + 0.03 * smooth_rand(n, 3, rng)), 0.1 * sp), first_slip=1.0)
    touches = [(np.pi / 2 + k * np.pi) / 2.2 for k in range(3)]
    taps = []
    for k, tt in enumerate(touches):
        if tt < dur - 0.05:
            m = n_(0.06)
            thup = minphase(rng.standard_normal(m) * env_ad(m, 0.003, 0.012), bp(200, 1200))
            g = np.exp(-1.2 * tt) * 0.35 / 0.35
            taps.append((tt, norm(lay((0, norm(thup), 1.0), (0, norm(modal(ALU, 0.12, tau=2e-3, rng=rng)), 0.5))) * g, 0.8))
    x = lay((0, norm(creak), 1.0), *taps)
    return fit(x, dur, 0.15)


FREEZE_LAYERS = {'boom': 0.6, 'body': 1.0, 'crack': 0.6, 'stab': 1.3, 'drive': 2.0}  # Part 3's approved stinger layers (the
#   creator approved the reviewer's weights at Part 3's rough cut; Part 2's were boom 1.0, body 0.55, crack 0.35, stab 0.5):
#   the series' freeze sound, unchanged


def freeze_hit(dur=0.5, seed='freeze-hit'):
    """B18's stinger: 'a 0.5 s dry hit with a short tail', on the freeze frame. Part 2's freeze stinger with Part 3's
    approved layers, the same function and seed (the series' freeze sound): a sharp contact crack, a deep boom (72 -> 34
    Hz, gently driven, low-passed at 160 Hz), a clean low-mid body for phone speakers (186-287 Hz damped sines, 7 ms
    raised-cosine attack) and a short high string stab, saturated together (tanh FREEZE_LAYERS['drive']). Peak 1."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    boom = minphase(sub_thump(72, 34, 0.25, 0.16, dur, drive=1.3, attack=0.004), lp(160, 2))[:n]
    body = sum(a * np.exp(-t / d) * np.sin(2 * np.pi * f * t + 0.6 * i) for i, (f, d, a) in enumerate(((186, .09, 1.0), (231, .075, .85), (287, .06, .7))))
    body = body * raised(t, 0.007)
    crack = norm(click(rng, 0.003, (900, 7000)))
    stab = sd.strings([(1397.0, 1.0), (1480.0, 0.9), (1568.0, 0.85), (1661.0, 0.8)], dur, seed + '-stab', trem_hz=24,
                      gliss=lambda tt: 2 ** (1.0 * smoothstep(tt / 0.08) / 12),
                      dyn=lambda tt: np.minimum(1, tt / 0.004) * np.exp(-tt / 0.09), players=3, kmax_hz=12000)
    w = FREEZE_LAYERS
    x = lay((0, norm(boom), w['boom']), (0, norm(body), w['body']), (0, crack, w['crack']), (0, norm(stab), w['stab']))[:n]
    x = x * np.clip((dur - t_(len(x))) / 0.04, 0, 1)
    return norm(np.tanh(w['drive'] * norm(x)))


# ============================================================================ music (all original, no melody)
def night_drone(dur, seed='ep04-night-drone'):
    """B01-B06: a very low dark drone (Part 3's: sound_design.drone on G1, dark 1.3), Part 4's own seed. Unit RMS."""
    d = sd.drone(dur, seed, root=49.0, dark=1.3)
    return d / np.sqrt(np.mean(d ** 2))


def pulse_run(times, dur, seed):
    """Part 3's: a run of the soft low pulse (Part 1's soft_pulse: a muted low A), one beat at each of `times` (s from
    the run's start), each beat's level varied a little (seeded, SD 0.5 dB), in `dur` s. Stereo, peak 1."""
    rng = seeded(seed)
    beat = sd.soft_pulse()
    x = lay((0, np.zeros(n_(dur)), 0.0), *[(t, beat, undb(rng.normal(0, 0.5))) for t in times])[:n_(dur)]
    return np.stack([x, x], 1) / (np.abs(x).max() + 1e-12)


def thin_cold_tone(dur, seed='ep04-cold-tone'):
    """B06 on the window -> B07: 'a thin cold tone' (E1's creeping dread: a faint high whine): two high sines a hair
    apart (1318 Hz and 7 cents over, beating slowly) with a soft vibrato and a faint cold air near 5 kHz, a little
    wider on each side. No melody. Unit RMS."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    out = np.zeros((n, 2))
    for ch in range(2):
        vib = 1 + 0.0015 * np.sin(2 * np.pi * 4.3 * t + rng.uniform(0, 6.28))
        f1 = 1318.5 * (1 + rng.normal(0, 0.0005)) * vib
        f2 = f1 * 2 ** (7 / 1200)
        x = np.sin(2 * np.pi * np.cumsum(f1) / SR) + 0.7 * np.sin(2 * np.pi * np.cumsum(f2) / SR + 1.0) + 0.08 * np.sin(4 * np.pi * np.cumsum(f1) / SR)
        air = minphase(rng.standard_normal(n), bp(4000, 6500, 2)) * (0.5 + 0.5 * smooth_rand(n, 0.25, rng))
        out[:, ch] = (norm(x) + 0.05 * norm(air)) * (0.85 + 0.15 * np.sin(2 * np.pi * 0.09 * t + rng.uniform(0, 6.28)))
    return out / np.sqrt(np.mean(out ** 2))


def bright_tone(dur, seed='ep04-bright-tone'):
    """B09-B11: 'a thin bright room tone': the laundromat's flat white light as a sound, high, thin and even: soft sines
    on E5, B5, E6 and G#6 (a bright open chord, no melody), each shimmering slowly (0.07-0.2 Hz) in level, high-passed
    at 500 Hz, a little detuned on each side. Unit RMS."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    out = np.zeros((n, 2))
    for ch in range(2):
        x = np.zeros(n)
        for f, a in ((659.26, 1.0), (987.77, 0.7), (1318.5, 0.45), (1661.2, 0.25)):
            ff = f * (1 + rng.normal(0, 0.0008))
            x += a * np.sin(2 * np.pi * ff * t + rng.uniform(0, 6.28)) * (0.8 + 0.2 * np.sin(2 * np.pi * rng.uniform(0.07, 0.2) * t + rng.uniform(0, 6.28)))
        out[:, ch] = minphase(x, hp(500, 2))
    return out / np.sqrt(np.mean(out ** 2))


def very_low_pulse(beats, dur, seed='ep04-low-pulse'):
    """B11-B14: 'a very low pulse': a low F#1 (46.25 Hz) with its harmonics to about 400 Hz (low-passed, so a phone hears
    its upper harmonics), continuous but pulsing: each beat (`beats`, s from the start) swells it in 45 ms and lets it
    sag over 0.35 s to a floor 10 dB down (it never stops between beats, so every line has the bed under it). Stereo,
    unit RMS."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    env = np.full(n, undb(-10))
    for b in beats:
        i = n_(b)
        if i >= n:
            continue
        m = min(n - i, n_(1.5))
        e = env_ad(m, 0.045, 0.35)
        env[i:i + m] = np.maximum(env[i:i + m], undb(-10) + (1 - undb(-10)) * e)
    out = np.zeros((n, 2))
    for ch in range(2):
        f = 46.25 * (1 + rng.normal(0, 0.001))
        x = sum(k ** -1.3 * np.sin(2 * np.pi * f * k * t + rng.uniform(0, 6.28)) for k in range(1, 10))
        out[:, ch] = minphase(x, lp(420, 2)) * env
    return out / np.sqrt(np.mean(out ** 2))


RISE = (185.0, 246.94, 233.08)  # Hz: the idea note rises F#3 -> B3 (a 4th up: sus over the F# pulse) and resolves to A#3


def rising_note(dur, resolve_at, seed='ep04-idea-note'):
    """B13 'idea-note' -> B14 'lights-back': 'the low pulse's one rising note under again (the idea)', which 'resolves on
    back': a soft tone (a sine with its 2nd and 3rd harmonics, for a phone speaker, and a slow vibrato) that starts on its frame (a
    12 ms attack) on F#3, rises a fourth to B3 over 0.7 s (ease in-out), holds there (the suspension: the plan) and on
    `resolve_at` s steps down a semitone to A#3 over 0.12 s (the major third over the F# pulse: the lights come back).
    Stereo, unit RMS."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    f0, f1, f2 = RISE
    f = f0 * (f1 / f0) ** smoothstep(t / 0.7)
    f = f * (f2 / f1) ** smoothstep((t - resolve_at) / 0.12)
    out = np.zeros((n, 2))
    for ch in range(2):
        vib = 1 + 0.002 * np.sin(2 * np.pi * 4.6 * t + rng.uniform(0, 6.28)) * smoothstep((t - 0.8) / 0.5)
        ph = 2 * np.pi * np.cumsum(f * vib * (1 + (0.0007 if ch else -0.0007))) / SR
        x = np.sin(ph) + 0.6 * np.sin(2 * ph + 0.5) + 0.25 * np.sin(3 * ph + 1.0)  # the 2nd and 3rd harmonics (370-740
        #   Hz) carry the note on a phone speaker, whose band starts above its 185-247 Hz fundamental
        out[:, ch] = x * raised(t, 0.012) * (0.9 + 0.1 * np.sin(2 * np.pi * 0.12 * t + rng.uniform(0, 6.28)))
    return out / np.sqrt(np.mean(out ** 2)), f
