#!/usr/bin/env python3
"""Part 3 ("It Looks Back", story v3): the episode's own sound effects and music beds, synthesized locally (numpy + the
shared DSP in tools/animatic/sound_design.py; no samples, nothing downloaded, nothing copyrighted). src/sound.py places
them. (Locally synthesized sound, not AI output.)

The same physics as Part 2's src/sfx.py and the shared library: struck things are modal (a contact of some hardness
exciting damped modes), creaks and squeaks are stick-slip friction, tears and rattles are band-limited crackle and
trains of small modal hits, whooshes and whirrs are shaped noise and tones. Every function is deterministic: its
randomness comes from sound_design.seeded(<name>), so every build is identical.

Reused as they are, not rebuilt: Part 1's brass tick (sound_design.brass_tick: every blink of the [TELL]), Part 1's
bwomp (sound_design.bwomp: B08's gag), Part 1's flashlight click (sound_design.flashlight_click: the same old
flashlight, dead in B15 and on in B16), Part 2's rule-strip slide, wall switch, stamp thud and freeze stinger (copied
from series/dont-open-the-door/ep02/src/sfx.py with the same seeds, so the series' strip, switch, stamp and freeze
sound the same in every part; the stamp adds one small 3-6 kHz contact on top, seeded on its own, so the phone hears it).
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
    """Stereo placement that never boosts: the far side is turned down (constant-power ratio), the near side stays at
    unity, so a cue's peak is never raised by its pan (sound_design.stereo boosts the near side by up to 3 dB)."""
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


def fit(x, dur, fade=0.02):
    """x cut or zero-padded to exactly `dur` seconds, its end faded over `fade`."""
    n = n_(dur)
    x = np.concatenate([x, np.zeros(max(0, n - len(x)))])[:n]
    return tail_fade(x, fade)


# ---------------------------------------------------------------------------- objects: their modes (Hz, decay s, amp)
BEDROOM_DOOR = sd.DOOR  # Milo's and Brody's bedroom doors: hollow doors like the front door (Part 1's modes)
TONGUE = [(1900, .010, 1.0), (3150, .007, .8), (4600, .005, .5), (6800, .003, .3)]  # a brass latch tongue (Part 2's latch)
CASING = [(260, .03, .8), (410, .025, 1.0), (640, .02, .8), (980, .015, .55), (1500, .011, .35), (2300, .008, .2)]  # door casing, painted wood
PLASTIC_JOINT = [(1350, .006, .8), (2150, .005, 1.0), (3300, .004, .8), (4700, .003, .55), (6400, .002, .3)]  # a stiff toy-plastic joint
SLAT = [(1850, .03, 1.0), (2900, .022, .7), (4300, .016, .5), (6100, .011, .3), (820, .02, .35)]  # a thin aluminium blind slat
CORD_LOCK = [(1600, .006, .7), (2700, .005, 1.0), (4100, .0035, .7), (5800, .0025, .4)]  # the plastic cord lock's teeth
RAIL = [(310, .05, .7), (690, .04, 1.0), (1240, .03, .8), (2050, .02, .5), (3300, .014, .3)]  # the blind's bottom rail
CHAIR = [(180, .05, .7), (290, .045, 1.0), (460, .035, .85), (720, .025, .6), (1100, .018, .4), (1700, .012, .25), (2600, .008, .15)]  # a wooden kitchen chair
PLATE = [(420, .014, .7), (900, .010, .55), (1500, .007, .35)]  # the switch plate and the box behind it (Part 2's)
REMOTE = [(780, .012, .8), (1450, .01, 1.0), (2400, .008, .8), (3600, .006, .55), (5200, .004, .3)]  # a TV remote's plastic shell
TABLE = [(110, .07, .8), (170, .06, 1.0), (260, .05, .8), (390, .04, .55), (580, .03, .35), (860, .02, .2)]  # the coffee table
AA_CELL = [(2950, .05, 1.0), (4800, .035, .7), (6900, .025, .45), (9100, .015, .25)]  # an AA cell ringing (steel can)
GLASS = [(2950, .0045, 1.0), (4250, .0035, .85), (5600, .003, .6), (7300, .0022, .4), (9100, .0016, .22)]  # a phone's cover glass (Part 1's)
TORCH = [(900, .012, .6), (1700, .01, 1.0), (2800, .008, .8), (4200, .006, .5), (6000, .004, .3)]  # the old plastic flashlight's barrel
BRASS = [(410, .09, .45), (870, .13, .75), (1430, .15, 1.0), (2210, .13, .9), (3150, .10, .75), (4380, .075, .55), (5900, .05, .35),
         (7800, .03, .2)]  # heavy brass hardware (the peephole's ring and the plate it bites into), lower than Part 1's flap


def ease_out_speed(t, t0, t1):
    """The speed (normalised to 1 at its peak) of an EASE.out move from t0 to t1 (a quadratic ease-out: fastest at the
    start, zero at the end)."""
    p = np.clip((t - t0) / max(t1 - t0, 1e-6), 0, 1)
    return np.where((t >= t0) & (t <= t1), 1 - p, 0.0)


# ============================================================================ B01: the door, the curl
def latch_click(seed='bedroom-latch'):
    """B01 frame 0 'latch': the latch of Milo's bedroom door giving under Brody's hand: the brass tongue snapping out of
    the strike plate (bright, short), the hollow slab's knock as it comes free (the door's low-mid modes, a hard-ish
    contact so it reads on a phone), and the tongue's small second tick a few ms later. Dry."""
    rng = seeded(seed)
    slab = norm(modal([(f, d * 0.6, a) for f, d, a in BEDROOM_DOOR[2:10]], 0.25, tau=0.9e-3, rng=rng, jitter=(.02, .1, 1)))
    x = lay((0, norm(modal(TONGUE, 0.06, tau=1.2e-4, rng=rng, jitter=(.02, .1, 1))), 1.0),
            (0.0006, slab, 0.55), (0, norm(click(rng, 0.0015, (1500, 8000))), 0.35),
            (rng.uniform(0.003, 0.005), norm(modal(TONGUE, 0.05, tau=1.5e-4, rng=rng, jitter=(.04, .1, 1))), 0.3))
    return sd.saturate(x, 1.8)


def door_creak(swing_from, swing_to, dur, seed='bedroom-door-creak'):
    """B01 'door-swing': the hinge of Milo's bedroom door creaking as it swings in (the timeline: the door moves from
    the door-swing event, EASE.out, to the cut; it drifts on a hair after). `swing_from` / `swing_to` are seconds from
    the cue's start; the creak's stick-slip rate and level follow the door's speed (fastest at once, easing out), with
    one sharper slip as it starts (static friction breaking: the cue's onset on its frame) and a slower, quieter drift
    to `dur`. Low hinge modes and a squeal near 640 Hz that sags as the door slows."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    sp = ease_out_speed(t, swing_from, swing_to)
    drift = 0.28 * np.exp(-np.maximum(t - swing_to, 0) / 0.12) * (t > swing_to)
    speed = np.maximum(sp, drift)
    rate = 9 + 38 * speed + 5 * smooth_rand(n, 4, rng)
    amp = raised(t, 0.004) * (0.25 + 0.75 * speed) * (0.8 + 0.2 * smooth_rand(n, 7, rng))
    hinge = [(430, .035, 1.0), (760, .026, .8), (1280, .018, .55), (2100, .012, .35), (3300, .008, .2)]
    sq = 640 * (1 + 0.12 * speed + 0.02 * smooth_rand(n, 5, rng))
    x = friction(dur, rng, rate, amp, hinge, squeal=(sq, 0.16 * np.clip(smooth_rand(n, 3, rng) + 0.5, 0, 1)), first_slip=1.6)
    return fit(norm(x), dur, 0.08)


def plaster_creak(dur, seed='casing-curl'):
    """B01 'curl-start': three long putty-gray fingers curling slowly round the painted door casing (f18-f27): the
    fingertips' slow stick-slip on the paint (a low, dry creak through the casing's modes, the slips slowing as the curl
    tightens) and fine grains of plaster crackling under the grip. Soft; over in `dur` (the curl) plus a short tail."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    sp = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.6
    rate = 12 + 26 * sp + 5 * smooth_rand(n, 5, rng)
    amp = raised(t, 0.005) * (0.35 + 0.65 * sp) * (0.75 + 0.25 * smooth_rand(n, 8, rng))
    creak = friction(dur, rng, rate, amp, CASING, squeal=(380 * (1 + 0.03 * smooth_rand(n, 4, rng)), 0.06), first_slip=1.2)
    grains = crackle(dur, rng, 90 + 260 * sp, (900, 6000), sigma=0.8)[:n] * amp
    x = lay((0, norm(creak), 1.0), (0, norm(grains), 0.35))
    return fit(x, dur + 0.03, 0.05)


# ============================================================================ B03: Brody's slides
def sandal_scuff(rng, weight=1.0):
    """One rubber slide sandal scuffing the wooden floor as Brody backpedals: the sole's flat slap (a soft rubbery
    contact through the floor's upper modes), a short rubber squeak-drag, a light heel tap."""
    slap = norm(modal(sd.FLOOR[3:9], 0.15, tau=rng.uniform(1.6e-3, 2.4e-3), rng=rng, jitter=(.05, .1, 1.5)))
    m = n_(0.06)
    drag = minphase(rng.standard_normal(m) * env_ad(m, 0.006, 0.02), bp(900, 4500))
    x = lay((0, slap, 1.0), (0, norm(click(rng, 0.003, (700, 4200))), 0.5), (rng.uniform(0.004, 0.012), norm(drag), 0.35))
    return norm(x) * weight * undb(rng.normal(0, 0.8))


def shuffle(times, seed='b03-slides'):
    """B03: Brody's slides shuffling on the boards: one scuff per step (`times`: seconds from the cue's start)."""
    rng = seeded(seed)
    return lay(*[(t, sandal_scuff(rng, w), 1.0) for t, w in times])


# ============================================================================ B04 / B06: the fingers in the dark
def finger_creak(seed, dur=0.16):
    """One dry plastic creak of one of its extra finger joints turning, slowly: a short burst of stick-slip at a slow
    slip rate (a stiff toy joint) through small plastic modes, with a thin squeal; high (1.3-6.5 kHz), so it sits over
    the narrator's strongest band. Each joint is its own seed (pitch, rate and length vary)."""
    rng = seeded(seed)
    k = rng.uniform(0.9, 1.15)
    n = n_(dur)
    t = t_(n)
    body = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.8
    rate = rng.uniform(70, 130) * (0.7 + 0.3 * body)
    amp = raised(t, 0.003) * body * (0.8 + 0.2 * smooth_rand(n, 15, rng))
    modes = [(f * k, d, a) for f, d, a in PLASTIC_JOINT]
    sq = 2600 * k * (1 + 0.04 * smooth_rand(n, 6, rng) - 0.03 * t / dur)
    x = friction(dur, rng, rate, amp, modes, squeal=(sq, 0.10), first_slip=1.3)
    return minphase(norm(x), chain(hp(1200, 3), lp(8000, 2)))


def finger_creaks(times, seed):
    """A run of finger-joint creaks (`times`: (seconds from the cue's start, level, length)), each its own joint."""
    return lay(*[(t, finger_creak(f'{seed}-{i}', d), g) for i, (t, g, d) in enumerate(times)])


# ============================================================================ B06: the sprint and the window
def sock_step(rng, weight=1.0):
    """Milo's socked foot on the wooden floor, running: a soft heel (a slow contact through the floor's modes: socks,
    not shoes), the toe a moment later, and a little cotton scuff."""
    heel = modal(sd.FLOOR, 0.35, tau=rng.uniform(4.0e-3, 5.5e-3), rng=rng, jitter=(.04, .1, 1.5))
    toe = modal(sd.FLOOR, 0.3, tau=rng.uniform(3.0e-3, 4.0e-3), rng=rng, jitter=(.05, .1, 1.5))
    m = n_(0.05)
    scuff = minphase(rng.standard_normal(m) * env_ad(m, 0.004, 0.012), bp(700, 4000))
    x = lay((0, norm(heel), 1.0), (rng.uniform(0.02, 0.035), norm(toe), rng.uniform(0.35, 0.5)), (0, norm(scuff), rng.uniform(0.18, 0.26)))
    return norm(x) * weight * undb(rng.normal(0, 0.8))


def scramble(rng):
    """The sprint's first frame: Milo scrambling up off the hall floor: both hands slapping off the boards (skin on
    wood), a knee and sock scuffing, his weight shifting onto the planted foot."""
    hands = lay(*[(dt, norm(lay((0, norm(click(rng, 0.004, (500, 5000))), 1.0),
                               (0, norm(modal(sd.FLOOR[2:8], 0.15, tau=2.5e-3, rng=rng, jitter=(.05, .1, 1))), 0.7))), g)
                  for dt, g in ((0.0, 1.0), (rng.uniform(0.03, 0.05), 0.7))])
    m = n_(0.18)
    scuff = minphase(rng.standard_normal(m) * env_ad(m, 0.02, 0.06), bp(400, 3500))
    return lay((0, norm(hands), 1.0), (0.01, norm(scuff), 0.45), (0.09, sock_step(rng, 0.6), 1.0))


def footsteps(times, seed, first=None):
    """Steps at `times` ((seconds from the cue's start, weight)); `first`: a buffer at 0 (the scramble)."""
    rng = seeded(seed)
    parts = [(0, first, 1.0)] if first is not None else []
    return lay(*parts, *[(t, sock_step(rng, w), 1.0) for t, w in times])


def cord_ratchet(dur, seed='cord-ratchet'):
    """B06 'cord-yank': Milo hauling the blind's pull cord down: the cord's lock ratchets (its plastic teeth ticking as
    the cord runs, quickening as he hauls), the cord hissing through the head rail; `dur` = the yank to the jam."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    rate = 24 + 30 * smoothstep(t / (0.6 * dur))
    ph = np.cumsum(rate) / SR
    idx = np.nonzero(np.diff(np.floor(ph)) > 0)[0] + 1
    parts = [(0, norm(modal(CORD_LOCK, 0.03, tau=1.2e-4, rng=rng, jitter=(.03, .1, 1))), 1.0)]
    parts += [(i / SR, norm(modal(CORD_LOCK, 0.03, tau=1.5e-4, rng=rng, jitter=(.04, .1, 1.5))), 0.55 * rng.lognormal(0, 0.2)) for i in idx]
    hiss = minphase(rng.standard_normal(n), bp(1200, 6000)) * raised(t, 0.01) * (0.6 + 0.4 * smoothstep(t / dur))
    x = lay(*parts, (0, norm(hiss), 0.25))
    return fit(x, dur, 0.004)


def slat_rattle(rng, count, span, level=1.0, first=(0.0, 0.01), period=(0.018, 0.035), decay=0.08):
    """Thin aluminium slats chattering against each other (each a train of small, quickly weaker hits)."""
    parts = []
    for _ in range(count):
        k = rng.uniform(0.8, 1.25)
        modes = [(f * k, d, a) for f, d, a in SLAT]
        tt, a, per = rng.uniform(*first), rng.uniform(0.5, 1.0), rng.uniform(*period)
        while a > 0.05 and tt < span:
            parts.append((tt, norm(modal(modes, 0.1, tau=1.5e-4, rng=rng, jitter=(.01, .1, 1))), level * a))
            tt += per * rng.uniform(0.75, 1.25)
            a *= np.exp(-per / decay) * rng.lognormal(0, 0.25)
    return lay(*parts)


def cord_jam(seed='cord-jam'):
    """B06 'cord-jam': the cord lock catching hard (a sharp plastic CLACK on the event), the far end of the blind
    dropping to its crooked tilt in two frames (the stack's slats slapping down onto each other) and ringing out."""
    rng = seeded(seed)
    clack = lay((0, norm(modal(CORD_LOCK, 0.05, tau=0.8e-4, rng=rng, jitter=(.02, .1, 1))), 1.0),
                (0, norm(modal(RAIL, 0.2, tau=6e-4, rng=rng, jitter=(.03, .1, 1))), 0.6),
                (0, norm(click(rng, 0.0015, (1200, 9000))), 0.4))
    drop = slat_rattle(rng, 14, 0.45, first=(0.03, 0.07), decay=0.1)
    return lay((0, sd.saturate(clack, 2.2), 1.0), (0.035, norm(minphase(lay((0, norm(modal(RAIL, 0.3, tau=1e-3, rng=rng)), 1.0)), lp(4000))), 0.4),
               (0, norm(drop), 0.55))


def blind_tug(seed):
    """One more useless tug on the jammed cord (B06): the lock clicking against its catch and the crooked slats
    rattling."""
    rng = seeded(seed)
    return lay((0, norm(modal(CORD_LOCK, 0.04, tau=1.2e-4, rng=rng, jitter=(.03, .1, 1))), 0.8),
               (0.01, norm(slat_rattle(rng, 8, 0.3, first=(0.0, 0.03), decay=0.07)), 0.6))


def blind_rip(dur, seed='blind-rip'):
    """B06 'rip': the big plastic RRRIP: Milo throws his weight back and the blind tears off its brackets (the tear's
    progress runs from the grab to his letting go: `dur`). Its body is a rolled 'rrr': the brackets' plastic giving in
    bursts about 28 times a second (brittle plastic crackle, 400 Hz-7 kHz), the slats bending and grinding against each
    other, screws popping out of the plaster (sharp low-mid pops) and the head rail's creak; it swells to the end and
    parts with a crack. Loud and dry."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    swell = (0.55 + 0.45 * smoothstep(t / (0.8 * dur))) * raised(t, 0.004)
    roll_hz = 28 * (1 + 0.08 * smooth_rand(n, 5, rng))
    roll = (0.5 + 0.5 * np.cos(2 * np.pi * np.cumsum(roll_hz) / SR)) ** 2.2
    tear = crackle(dur, rng, 2600 + 4200 * roll, (400, 7000), sigma=0.75)[:n]
    tear = minphase(tear, chain(bump(1600, 1.5, 5), bump(3800, 2, 3)))
    grind = minphase(rng.standard_normal(n), bp(500, 3000)) * (0.35 + 0.65 * roll)
    creak = friction(dur, rng, 30 + 20 * roll, 0.5 + 0.5 * swell, RAIL, squeal=(900 * (1 + 0.05 * smooth_rand(n, 4, rng)), 0.08))
    pops = [(tt, norm(lay((0, norm(modal(CASING, 0.12, tau=3e-4, rng=rng, jitter=(.03, .1, 1))), 1.0),
                          (0, norm(click(rng, 0.002, (600, 6000))), 0.6))), rng.uniform(0.6, 1.0))
            for tt in sorted(rng.uniform(0.02, dur - 0.05, 4))]
    body = lay((0, norm(tear) * swell * (0.4 + 0.6 * roll), 1.0), (0, norm(grind) * swell, 0.35), (0, norm(creak) * swell, 0.3), *[(a, y, 0.55 * g) for a, y, g in pops])
    snap = lay((0, norm(crackle(0.04, rng, 14000, (900, 9000), sigma=0.5)), 1.0), (0, norm(modal(RAIL, 0.2, tau=4e-4, rng=rng)), 0.6))
    x = lay((0, norm(body), 1.0), (dur - 0.02, norm(snap), 0.9))
    x = lay((0, norm(x), 1.0), (dur, norm(slat_rattle(rng, 10, 0.18, first=(0, 0.02), decay=0.05)), 0.3))
    return sd.saturate(x, 1.6)


def blind_clatter(seed='blind-clatter'):
    """B06 'blind-down': the torn blind hitting the floor (full contact on the event), bouncing once and settling into
    a heap: the bottom rail's hit on the boards, a crash of slats slapping and chattering, the floor's thump, the
    bounce about 0.1 s later, then the slats settling."""
    rng = seeded(seed)
    def hit(g):
        return norm(lay((0, norm(modal(RAIL, 0.4, tau=7e-4, rng=rng, jitter=(.03, .1, 1))), 1.0),
                        (0, norm(modal(sd.FLOOR, 0.5, tau=2.2e-3, rng=rng, jitter=(.03, .1, 1))), 1.1),
                        (0, norm(click(rng, 0.002, (800, 8000))), 0.5))) * g
    slats = slat_rattle(rng, 26, 0.55, first=(0.0, 0.02), period=(0.012, 0.03), decay=0.09)
    bounce = rng.uniform(0.09, 0.12)
    settle = slat_rattle(rng, 10, 0.35, first=(0.02, 0.08), decay=0.07)
    x = lay((0, hit(1.0), 1.0), (0, norm(slats), 0.8), (bounce, hit(0.45), 1.0), (bounce + 0.01, norm(settle), 0.35),
            (0, sub_thump(70, 48, 0.03, 0.08, 0.4, drive=1.6), 0.35))
    return sd.saturate(x, 2.0)


# ============================================================================ B07: dawn and the reveal
def warm_whoosh(dur=0.42, seed='dawn-whoosh'):
    """B07 'dawn': a warm whoosh as the light lands: a quick air flick on the frame (a 3 ms rise, 1-5 kHz: the onset),
    then a warm swell of air (a noise band sinking from 1.4 kHz to 350 Hz) with a soft low-mid glow under it (A2 and
    E3, raised-cosine attack), easing away by the reveal cut."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)

    def mag(tt, f):
        fc = 1400 * (350 / 1400) ** min(tt / dur, 1.0)
        return np.exp(-0.5 * (np.log2(np.maximum(f, 20) / fc) / 0.9) ** 2)
    air = shaped_noise(dur, rng, mag)
    env = raised(t, 0.06) * np.exp(-np.maximum(t - 0.12, 0) / 0.16)
    glow = sum(a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28)) for f, a in ((110, 1.0), (164.8, 0.7), (220, 0.35), (329.6, 0.15)))
    glow = glow * raised(t, 0.03) * np.exp(-np.maximum(t - 0.08, 0) / 0.14)
    m = n_(0.08)
    flick = minphase(rng.standard_normal(m) * env_ad(m, 0.003, 0.025), bp(1000, 5000, 2))
    x = lay((0, norm(flick), 0.8), (0, norm(air) * env, 1.0), (0, norm(glow), 0.45))
    return np.stack([tail_fade(x, 0.06)] * 2, 1) * np.array([0.92, 1.0])


def reveal_hit(seed='reveal-sub'):
    """B07 'reveal': the deep sub hit on the cut to the monster in the dawn light (VIDEO_RULES E1's slow bass drop, kept
    under the B17 CLACK): a sub falling 58 -> 29 Hz that rings about 1.2 s (gently driven, low-passed), a soft low
    drum under it, and the layers a phone speaker plays (E2: every important hit tested through a 250 Hz high-pass): a
    low-mid body (REVEAL_BODY: damped sines 300-750 Hz, 7 ms raised-cosine attack), the body and the drum saturated
    together into a punch (tanh, REVEAL_LAYERS['drive']: harmonics up into the phone band, as the CLACK's mids), and a
    short 0.8-5 kHz contact on the cut."""
    rng = seeded(seed)
    dur = 1.6
    n = n_(dur)
    t = t_(n)
    sub = minphase(sub_thump(58, 29, 0.35, 0.5, dur, drive=1.4, attack=0.005), lp(150, 2))[:n]
    m = n_(0.5)
    drum = minphase(rng.standard_normal(m) * env_ad(m, 0.003, 0.09), lp(300))
    body = sum(a * np.exp(-t / d) * np.sin(2 * np.pi * f * t + 0.6 * i) for i, (f, d, a) in enumerate(REVEAL_BODY))
    body = body * raised(t, 0.007)
    contact = click(rng, 0.02, (800, 5000))
    w = REVEAL_LAYERS
    punch = np.tanh(w['drive'] * norm(lay((0, norm(body), 1.0), (0, norm(drum), 0.6))))
    return lay((0, norm(sub), w['sub']), (0, norm(drum), w['drum']), (0, norm(body), w['body']), (0, norm(contact), w['contact']),
               (0, norm(punch), w['punch']))


REVEAL_BODY = ((300, .18, .7), (420, .14, 1.0), (560, .10, .8), (750, .07, .5))  # the reveal's low-mid body (Hz, decay s,
#   amp); the first mix's 182/229/276 Hz body at 0.32 measured -30 M through a 250 Hz high-pass and fell into silence
#   at the cut on a phone; 240/310/400 Hz at 1.0 still measured -22 (high-passed) and -37 (500 Hz-8 kHz)
REVEAL_LAYERS = {'sub': 0.85, 'drum': 0.3, 'body': 0.5, 'contact': 1.0, 'punch': 0.6, 'drive': 4.0}  # (against the sub;
#   placed at REVEAL_PEAK -7 dBFS: isolated, after the master gain, ~-15 M full range, ~-18 M through the 250 Hz high-pass,
#   ~-24.5 M in the 500 Hz-8 kHz phone band, over the dawn whoosh's -26 and under B07's line and the CLACK)


# ============================================================================ the room
def room_night(dur, seed='ep03-night-room'):
    """The apartment before dawn: very quiet broadband air, decorrelated left/right (Part 2's room tone)."""
    return sd.room_tone(dur, seed)


def far_street(dur, seed='ep03-far-street', parts=False):
    """B07 on: morning room tone with a far street outside the bare window: the room's air, a distant traffic rumble
    (low, slowly swelling as far cars pass) and a faint tyre hiss riding the swells. Left/right decorrelated.
    parts=True returns (air, street) separately, so the street can thin out at dusk while the air stays."""
    rng = seeded(seed)
    n = n_(dur)
    air = sd.room_tone(dur, seed + '-air')
    out = np.zeros((n, 2))
    for ch in range(2):
        swell = 0.55 + 0.45 * np.clip(smooth_rand(n, 0.18, rng) * 0.5 + 0.5, 0, 1) ** 2
        rumble = minphase(rng.standard_normal(n), chain(bp(45, 260, 2), tilt_down()))
        hiss = minphase(rng.standard_normal(n), bp(700, 3200, 1))
        out[:, ch] = norm(rumble) * swell + 0.18 * norm(hiss) * swell ** 2
    street = 0.9 * out / np.abs(out).max()
    if parts:
        return norm(air), street
    return norm(air) + street


def tilt_down():
    return sd.tilt(60, -3)


# ============================================================================ B08-B13
def strip_slide(seed, dur=0.24):
    """A torn paper strip sliding in over the shot (Part 2's rule-strip slide, the same function): a quick paper
    'fwip' (noise in a band climbing 1.4 -> 4.8 kHz, a 4 ms rise, then easing off), fibre crackle riding on it, and a
    small settle tick as it stops."""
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


def chair_scrape(dur, seed='chair-scrape'):
    """B10 'chair-scrape': Brody hooks the kitchen chair's front leg with his foot and hauls it the last half unit into
    place: the leg judders over the boards (stick-slip at 35-70 slips a second through the chair's and the floor's
    modes, a woody squeal near 1.1 kHz), the chair's frame knocking a little, and it stops dead at the end (`dur`)."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    sp = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.5
    rate = 35 + 35 * sp + 8 * smooth_rand(n, 6, rng)
    amp = raised(t, 0.003) * (0.4 + 0.6 * sp)
    x = friction(dur, rng, rate, amp, CHAIR + [(f, d, a * 0.5) for f, d, a in sd.BOARD],
                 squeal=(1100 * (1 + 0.05 * smooth_rand(n, 5, rng)), 0.12 * np.clip(smooth_rand(n, 3, rng) + 0.5, 0, 1)), first_slip=1.5)
    stop = norm(modal(CHAIR, 0.15, tau=1.2e-3, rng=rng, jitter=(.03, .1, 1)))
    return fit(lay((0, norm(x), 1.0), (dur - 0.012, stop, 0.4)), dur + 0.12, 0.08)


def chair_squeak(dur=0.2, seed='chair-squeak', knock=0.35, lp_hz=None):
    """B10 'step-up': a small squeak as Brody steps up onto the kitchen chair: the seat's joints taking his weight (a
    short stick-slip squeal near 2.3 kHz, rising a little as the joint loads) and the seat's soft knock under his
    foot (`knock`: its weight). Small and dry: the last comedy sound. lp_hz: a low-pass on the whole squeak (it lands
    on the /f/ of 'face': above lp_hz the word's frication is left alone)."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    amp = raised(t, 0.004) * np.exp(-np.maximum(t - 0.06, 0) / 0.06)
    fq = 2300 * (1 + 0.08 * smoothstep(t / 0.08) + 0.01 * smooth_rand(n, 8, rng))
    sq = friction(dur, rng, 220 + 80 * amp, amp, [(f * 1.6, d, a) for f, d, a in CHAIR[3:]], squeal=(fq, 0.6 * amp), first_slip=0.8)
    kn = norm(modal(CHAIR[:5], 0.15, tau=2.5e-3, rng=rng, jitter=(.03, .1, 1)))
    x = lay((0, minphase(norm(sq), hp(900, 2)), 1.0), (0, kn, knock))
    if lp_hz:
        x = minphase(x, lp(lp_hz, 4))[:len(x)]
    return fit(x, dur, 0.04)


def chair_clatter(seed='chair-clatter'):
    """B12 'fall': the kitchen chair going over as Brody falls off it (it tumbles onto its front off the left of frame):
    a leg catching the boards, the back slamming down, a smaller bounce and the legs knocking as it settles. No sub (it
    runs into 'It looked back')."""
    rng = seeded(seed)

    def knock(g, tau):
        return norm(lay((0, norm(modal(CHAIR, 0.3, tau=tau, rng=rng, jitter=(.04, .1, 1.5))), 1.0),
                        (0, norm(modal(sd.FLOOR[2:], 0.3, tau=tau * 1.4, rng=rng, jitter=(.04, .1, 1))), 0.7),
                        (0, norm(click(rng, 0.002, (900, 6000))), 0.35))) * g
    x = lay((0, knock(0.8, 1.0e-3), 1.0), (rng.uniform(0.07, 0.09), knock(1.0, 1.3e-3), 1.0),
            (rng.uniform(0.17, 0.2), knock(0.45, 1.0e-3), 1.0), (rng.uniform(0.24, 0.27), knock(0.25, 0.8e-3), 1.0),
            (rng.uniform(0.3, 0.33), knock(0.12, 0.8e-3), 1.0))
    return sd.saturate(x, 1.8)


def body_land(seed='body-land'):
    """B12 'land': Brody landing on his back on the boards: a soft heavy contact on the floor's low modes, his head
    and shoulders, cloth; no sub (it lands inside 'looked': a hit under a spoken word, VIDEO_RULES E2)."""
    rng = seeded(seed)
    floor = modal(sd.LOWFLOOR, 0.6, tau=rng.uniform(5e-3, 6e-3), rng=rng, jitter=(.03, .1, 1))
    m = n_(0.12)
    cloth = minphase(rng.standard_normal(m) * env_ad(m, 0.002, 0.03), bp(180, 1500))
    head = norm(modal(sd.FLOOR[2:7], 0.2, tau=2.2e-3, rng=rng, jitter=(.04, .1, 1)))
    return lay((0, norm(floor), 1.0), (0, norm(cloth), 0.3), (rng.uniform(0.018, 0.028), head, 0.35))


STAMP_CONTACT = 0.28  # the stamp's 3-6 kHz contact layer against the thud's peak (placed at -13 dBFS: ~-24 dBFS)


def stamp_thud():
    """The 'RULE 3: BROKEN' stamp's dry thud on 'back' (B12): Part 1's stamp slam (sound_design.stamp_slam, the same
    seed, so the same desk and paper) without its sub thump, as Part 2's: a hit under a spoken word gets no sub. Plus a
    short 3-6 kHz rubber-on-paper contact (seeded on its own, so the desk and paper are unchanged) at STAMP_CONTACT:
    above the narrator's formants, it lets the slam read on a phone speaker (the desk is all below ~800 Hz)."""
    rng = seeded('stamp')
    desk = [(85, .08, .8), (130, .07, 1.0), (190, .05, .8), (270, .04, .6), (390, .03, .4), (560, .02, .25), (800, .014, .15)]
    contact = click(seeded('stamp-contact'), 0.006, (3000, 6000))
    return lay((0, norm(modal(desk, 0.5, tau=2.2e-3, rng=rng)), 1.0), (0, norm(click(rng, 0.010, (400, 3200))), 0.4),
               (0, norm(contact), STAMP_CONTACT))


# ============================================================================ B14: the time-lapse
def ff_whirr(dur, seed='fast-forward'):
    """B14's fast-forward whirr under the time-lapse (cut dead by the mixer on 'sunset'): a small transport motor
    spinning up on the frame (a 4 ms rise), its whine climbing 520 Hz -> 1.25 kHz with a few harmonics and a 9-12 Hz
    flutter, an airy band of noise riding over it (1.2 -> 4 kHz), steady to the end. High-passed at 450 Hz, so it
    stays out of the voice's body."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    p = smoothstep(t / min(0.5, dur)) * 0.6 + 0.4 * np.clip(t / dur, 0, 1)
    f = 520 * (1250 / 520) ** p * (1 + 0.006 * np.sin(2 * np.pi * np.cumsum(9 + 3 * p) / SR))
    whine = additive(f, lambda k, fk: [1.0, 0.45, 0.25, 0.12, 0.06][k - 1] if k <= 5 else 0.0, 9000, rng)

    def mag(tt, ff):
        fc = 1200 * (4000 / 1200) ** min(tt / dur, 1.0)
        return np.exp(-0.5 * (np.log2(np.maximum(ff, 20) / fc) / 0.8) ** 2)
    air = shaped_noise(dur, rng, mag)
    flutter = 0.85 + 0.15 * np.sin(2 * np.pi * np.cumsum(10 + 2 * smooth_rand(n, 2, rng)) / SR)
    m = n_(0.06)
    spin = minphase(rng.standard_normal(m) * env_ad(m, 0.002, 0.02), bp(1500, 7000, 2))
    x = lay((0, norm(spin), 0.7), (0, (0.6 * norm(whine) + 0.5 * norm(air)) * flutter * raised(t, 0.004) * (0.75 + 0.25 * smoothstep(t / 0.3)), 1.0))
    return minphase(x, hp(450, 3))


# ============================================================================ B15: the set piece
def palm_slap(seed='switch-slap'):
    """B15 'switch-slap': Milo's palm slapping flat onto the switch plate beside his doorway: skin on plastic (a broad
    noise burst), the plate and the box behind it, the wall's dull thump."""
    rng = seeded(seed)
    return lay((0, norm(click(rng, 0.006, (500, 6000))), 1.0), (0, norm(modal(PLATE, 0.08, tau=8e-4, rng=rng, jitter=(.03, .1, 1))), 0.6),
               (0, norm(modal(CASING[:4], 0.12, tau=2e-3, rng=rng, jitter=(.03, .1, 1))), 0.5))


def wall_switch(seed, up=False):
    """The living-room wall switch flicked (Part 2's function, the same seeds: the toggle's snap, the plate and the box
    behind it, and the spring's smaller second snap 5-9 ms later). Dead: no hum comes back."""
    rng = seeded(seed)
    k = 1.07 if up else 1.0
    snap = [(2100 * k, .006, 1.0), (3600 * k, .004, .7), (5200 * k, .003, .45), (7400 * k, .002, .25)]

    def one(g):
        return norm(modal(snap, 0.05, tau=1.6e-4, rng=rng, jitter=(.02, .1, 1)) + g * modal(PLATE, 0.05, tau=6e-4, rng=rng, jitter=(.03, .1, 1)))
    return minphase(lay((0, one(1.0), 1.0), (rng.uniform(0.005, 0.009), one(0.6), 0.45)), lp(6500, 2))


def empty_rattle(shakes, seed='torch-rattle'):
    """B15 'shake-empty': the old flashlight's battery door flopping open (a hollow plastic clack on the event) and the
    empty barrel rattling as Milo shakes it (`shakes`: seconds of each shake from the cue's start, decaying): the loose
    door and the bare spring knocking inside the plastic barrel."""
    rng = seeded(seed)
    door = lay((0, norm(modal(TORCH, 0.08, tau=2e-4, rng=rng, jitter=(.03, .1, 1))), 1.0), (0, norm(click(rng, 0.0015, (1000, 8000))), 0.4))
    parts = [(0, door, 1.0)]
    for i, (tt, a) in enumerate(shakes):
        for j in range(rng.integers(2, 4)):
            spring = [(f * rng.uniform(0.9, 1.1), d, g) for f, d, g in ((3400, .012, 1.0), (5100, .008, .6), (7200, .005, .35))]
            parts.append((tt + j * rng.uniform(0.012, 0.025), norm(lay((0, norm(modal(TORCH, 0.05, tau=2.5e-4, rng=rng, jitter=(.04, .1, 1.5))), 1.0),
                                                                        (0, norm(modal(spring, 0.04, tau=1.5e-4, rng=rng)), 0.5))),
                          0.6 * a * rng.uniform(0.6, 1.0)))
    return lay(*parts)


def remote_crack(seed='remote-crack'):
    """B15 'remote-crack': Milo's fist slamming down on the TV remote's back on the coffee table: the fist's thump into
    the table, the plastic cover cracking off its catch (a sharp brittle snap) and flipping (a small clatter)."""
    rng = seeded(seed)
    thump = lay((0, norm(modal(TABLE, 0.4, tau=3e-3, rng=rng, jitter=(.03, .1, 1))), 1.0), (0, norm(click(rng, 0.005, (300, 3000))), 0.5))
    snap = lay((0, norm(modal(REMOTE, 0.06, tau=0.9e-4, rng=rng, jitter=(.02, .1, 1))), 1.0), (0, norm(crackle(0.02, rng, 9000, (1500, 9000), sigma=0.5)), 0.6))
    flip = lay(*[(tt, norm(modal(REMOTE, 0.05, tau=2e-4, rng=rng, jitter=(.05, .1, 1.5))), g) for tt, g in ((0.05, 0.35), (0.11, 0.22), (0.16, 0.12))])
    return sd.saturate(lay((0, norm(thump), 1.0), (0.002, norm(snap), 0.9), (0, norm(flip), 0.5)), 1.8)


def cell_hit(rng, surface, g=1.0):
    """An AA cell hitting a surface: the steel can's bright ring (a short 'ping') and the surface's tick."""
    return norm(lay((0, norm(modal(AA_CELL, 0.12, tau=1e-4, rng=rng, jitter=(.03, .1, 1))), 1.0),
                    (0, norm(modal(surface, 0.05, tau=1.2e-4, rng=rng, jitter=(.04, .1, 1))), 0.6))) * g


def battery_pings(hits, seed='battery-pings'):
    """B15 'batteries-pop': the two AA cells springing out of the remote's well (the springs' bright ping on the
    event) and hitting the table and the dead phones: `hits` = (seconds from the cue's start, level, surface)."""
    rng = seeded(seed)
    spring = norm(modal([(3800, .03, 1.0), (5600, .02, .6), (8100, .012, .3)], 0.1, tau=1e-4, rng=rng))
    return lay((0, spring, 1.0), *[(tt, cell_hit(rng, s, g), 1.0) for tt, g, s in hits])


def battery_roll(on_glass, fall, floor_roll, seed='battery-roll'):
    """B15 'battery-roll': one AA cell landing on the left-hand dead phone (a tick on the glass: the event) and rolling
    along it (a light rumble with the can's seam ticking at the turn rate) for `on_glass` s, off the edge and falling
    (`fall` s), a tap on the floorboards, then rolling on over the wood, slowing, for `floor_roll` s under the couch."""
    rng = seeded(seed)

    def roll(dur, rate0, rate1, modes, lvl):
        n = n_(dur)
        t = t_(n)
        r = rate0 + (rate1 - rate0) * t / dur
        ph = np.cumsum(r) / SR
        idx = np.nonzero(np.diff(np.floor(ph)) > 0)[0] + 1
        ticks = lay((0, np.zeros(10), 0), *[(i / SR, norm(modal(modes, 0.02, tau=1.5e-4, rng=rng, jitter=(.03, .1, 2))), 0.3 * rng.lognormal(0, 0.3)) for i in idx])
        rumble = minphase(rng.standard_normal(n), bp(250, 2500)) * (0.6 + 0.4 * np.abs(smooth_rand(n, 30, rng)))
        return (lay((0, norm(rumble), 0.5), (0, norm(ticks) if np.abs(ticks).max() > 0 else ticks, 0.7))[:n]) * lvl
    on = roll(on_glass, 14, 16, GLASS, 1.0) * raised(t_(n_(on_glass)), 0.003)
    land = cell_hit(rng, sd.FLOOR[3:], 0.8)
    wood = roll(floor_roll, 12, 4, sd.FLOOR[4:], 0.8) * np.exp(-t_(n_(floor_roll)) / (0.5 * floor_roll))
    x = lay((0, cell_hit(rng, GLASS, 1.0), 1.0), (0.005, on, 0.45), (on_glass + fall, land, 0.6), (on_glass + fall + 0.01, wood, 0.4))
    return tail_fade(x, 0.08)


def dive(times, seed='brody-dive'):
    """B15 'dive': Brody's slide sandals slapping the floor on the push-off (the event) and his strides, then the dive
    thump as his chest and chin hit the boards (a heavy soft contact with a small sub; the set piece is wordless), his
    legs slapping down flat behind him and the slide on in under the couch (cloth and rubber dragging over wood).
    `times`: dict of seconds from the cue's start: 'strides' (list), 'thump', 'legs', 'slide' (start, end)."""
    rng = seeded(seed)

    def slap(g):
        pitch = rng.uniform(0.92, 1.08)
        m = n_(0.1)
        tt = t_(m)
        f = 260 * pitch * (1 + 0.6 * np.exp(-tt / 0.02))
        thwop = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ad(m, 0.0008, 0.025)
        return norm(lay((0, norm(click(rng, 0.004, (600, 5000))), 1.0), (0, thwop, 0.6),
                        (0, norm(modal(sd.FLOOR[2:8], 0.2, tau=1.8e-3, rng=rng, jitter=(.05, .1, 1))), 0.7))) * g * undb(rng.normal(0, 0.7))
    floor = modal(sd.LOWFLOOR, 0.8, tau=rng.uniform(5e-3, 6.5e-3), rng=rng, jitter=(.03, .1, 1))
    m = n_(0.15)
    cloth = minphase(rng.standard_normal(m) * env_ad(m, 0.002, 0.035), bp(150, 1500))
    thump = lay((0, norm(floor), 1.0), (0, norm(cloth), 0.35), (0, sub_thump(64, 40, 0.05, 0.16, 0.7, drive=1.8), 0.5),
                (0, norm(click(rng, 0.003, (400, 3000))), 0.3))
    s0, s1 = times['slide']
    ms = n_(s1 - s0)
    ts = t_(ms)
    slide = minphase(rng.standard_normal(ms), chain(bp(300, 4000), bump(1200, 1.5, 4))) * raised(ts, 0.01) * np.exp(-ts / (0.5 * (s1 - s0)))
    parts = [(0, slap(1.0), 1.0)] + [(tt, slap(0.85), 1.0) for tt in times['strides']]
    parts += [(times['thump'], norm(thump), 1.6), (times['legs'], slap(0.7), 1.0), (times['legs'] + 0.03, slap(0.55), 1.0), (s0, tail_fade(norm(slide), 0.05), 0.4)]
    return lay(*parts)


def battery_catch(seed='battery-catch'):
    """B15 'catch': the battery smacking into Milo's open palm (skin on a steel can: a dull slap, a tiny ring)."""
    rng = seeded(seed)
    return lay((0, norm(click(rng, 0.004, (400, 4000))), 1.0), (0, norm(modal(AA_CELL, 0.04, tau=5e-4, rng=rng)), 0.15),
               (0, norm(modal([(260, .02, 1.0), (520, .012, .5)], 0.08, tau=1.5e-3, rng=rng)), 0.4))


def battery_home(seed='battery-home'):
    """B15 'battery-home' (story v3: S16b L23.8-L24, the push): Milo's thumb shoving the cell home into the flashlight's
    barrel: the steel can seating hard against the contact on the event (a crisp click through the barrel's modes, a very
    hard contact), the contact spring's small bright ring and a little rattle of the hanging battery door. (The door is
    NOT shut in v3: he only starts to lift it before the cut, so there is no door snap.)"""
    rng = seeded(seed)
    seat = lay((0, norm(modal(TORCH, 0.06, tau=0.9e-4, rng=rng, jitter=(.02, .1, 1))), 1.0),
               (0, norm(modal(AA_CELL, 0.05, tau=1.2e-4, rng=rng, jitter=(.03, .1, 1))), 0.35),
               (0.0035, norm(modal(TORCH, 0.04, tau=1.2e-4, rng=rng)), 0.35))
    spring = norm(modal([(3400, .03, 1.0), (5100, .02, .5)], 0.1, tau=1e-4, rng=rng))
    door = lay(*[(dt, norm(modal(TORCH[1:], 0.04, tau=2e-4, rng=rng, jitter=(.05, .1, 1.5))), g)
                 for dt, g in ((rng.uniform(0.03, 0.04), 0.22), (rng.uniform(0.07, 0.085), 0.12))])
    return lay((0, seat, 1.0), (0, spring, 0.2), (0, norm(door), 0.25))


def long_creak(dur, crack_at, seed='brody-door-creak'):
    """B15 'black': in the one second of dark, one long door creak from the right of frame (Brody's bedroom door, as it
    switches doors) and a small crack of wood (a peephole biting through his door). A slow, groaning hinge (slip rate
    falling from 30 to 9 a second, a squeal sagging from 560 to 430 Hz, the door's low modes), then the crack: a short
    sharp splinter (wood fibre crackle and a hard little knock) at `crack_at`. Over in `dur`, before the beam's click."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    p = np.clip(t / dur, 0, 1)
    sp = np.sin(np.pi * np.clip(t / (0.9 * dur), 0, 1)) ** 0.5
    rate = 30 - 21 * p + 4 * smooth_rand(n, 3, rng)
    amp = raised(t, 0.004) * (0.45 + 0.55 * sp) * (0.8 + 0.2 * smooth_rand(n, 5, rng)) * (1 - smoothstep((t - (dur - 0.15)) / 0.15))
    hinge = [(240, .05, .8), (430, .04, 1.0), (760, .03, .8), (1280, .02, .55), (2100, .014, .35), (3300, .009, .2)]
    sq = (560 - 130 * p) * (1 + 0.025 * smooth_rand(n, 4, rng))
    creak = friction(dur, rng, rate, amp, hinge + [(f, d * 0.7, a * 0.6) for f, d, a in BEDROOM_DOOR[1:7]],
                     squeal=(sq, 0.22 * np.clip(smooth_rand(n, 2, rng) + 0.6, 0, 1)), first_slip=1.6)
    crack = lay((0, norm(crackle(0.05, rng, 9000, (900, 8000), sigma=0.6)), 1.0),
                (0, norm(modal(CASING, 0.12, tau=3e-4, rng=rng, jitter=(.03, .1, 1))), 0.8))
    x = lay((0, norm(creak), 1.0), (crack_at, norm(crack), 0.5))
    return fit(x, dur, 0.05)


# ============================================================================ B17: the scare peak
def clack_sub():
    """The CLACK's sub drop (VIDEO_RULES E2: the biggest scare 'with a sub drop that rings for about 1 s'): 64 -> 31 Hz,
    a 12 ms attack (it blooms just after the contact, so the two peaks never stack), ringing about 1 s."""
    return sub_thump(64, 31, 0.3, 0.45, 1.5, drive=2.0, attack=0.012)


def brass_ring(dur=0.6):
    """The low-mid ring of the hit for phone speakers (VIDEO_RULES E2: clean damped sines 180-290 Hz with a 7 ms
    raised-cosine attack): 186 / 231 / 287 Hz, decaying in 0.10-0.16 s (Part 2's door ring)."""
    t = t_(n_(dur))
    y = sum(a * np.exp(-t / d) * np.sin(2 * np.pi * f * t + 0.6 * i)
            for i, (f, d, a) in enumerate(((186, .16, 1.0), (231, .13, .85), (287, .10, .7))))
    return y * raised(t, 0.007)


CLACK_LAYERS = {'brass': 1.0, 'slab': 0.8, 'rattle': 0.5, 'ring': 0.6, 'drive': 4.5, 'sub': 0.15}  # (the weights against the
#   brass, as Part 2's scare: below 250 Hz the ring and the sub only take peak headroom a phone never plays, so they stay
#   light; the saturation lowers the crest factor so the hit fills a phone speaker under the same -2 dBFS peak)


def clack(seed='brass-clack'):
    """B17 'scare-peak', the biggest scare (VIDEO_RULES E2: the loudest sound on full range AND on a phone, dry and
    close, a sub drop ringing about 1 s): a hard brass CLACK, the new peephole's brass biting into Brody's door: a very
    hard contact (0.08 ms) on heavy brass hardware (BRASS, ringing 0.03-0.15 s), the door slab's knock under it, the
    plate rattling in its seat (two small brass bounces), the low-mid ring (brass_ring), saturated TOGETHER (tanh
    CLACK_LAYERS['drive']), plus the separate sub drop (clack_sub, faded out over its last 0.3 s). Peak 1."""
    rng = seeded(seed)
    w = CLACK_LAYERS
    brass = lay((0, norm(modal(BRASS, 0.7, tau=0.8e-4, rng=rng, jitter=(.01, .05, .5))), 1.0),
                (0, norm(click(rng, 0.0012, (1500, 10000))), 0.7),
                (0, norm(modal(dense_modes(rng, 900, 9000, 30, 0.2, q=60), 0.3, tau=0.8e-4)), 0.6))
    slab = norm(modal(BEDROOM_DOOR, 0.7, tau=0.7e-3, rng=rng, jitter=(.015, .08, 1.0)))
    rattle = lay(*[(dt, norm(modal(BRASS[3:], 0.08, tau=1.2e-4, rng=rng, jitter=(.03, .1, 1))), g)
                   for dt, g in ((rng.uniform(0.018, 0.024), 1.0), (rng.uniform(0.04, 0.05), 0.5), (rng.uniform(0.065, 0.075), 0.25))])
    mids = sd.saturate(lay((0, norm(brass), w['brass']), (0, slab, w['slab']), (0, norm(rattle), w['rattle']), (0, norm(brass_ring()), w['ring'])), w['drive'])
    sub = clack_sub()
    sub = sub * np.clip((len(sub) - np.arange(len(sub))) / n_(0.3), 0, 1)
    return norm(lay((0, mids, 1.0), (0, norm(sub), w['sub'])))


# ============================================================================ B19: the freeze stinger
FREEZE_LAYERS = {'boom': 0.6, 'body': 1.0, 'crack': 0.6, 'stab': 1.3, 'drive': 2.0}  # APPROVED ROUGH-CUT CHANGE 2 (the
#   creator: 'approved with your recommendations'): the reviewer's weights (Part 2's were boom 1.0, body 0.55, crack 0.35,
#   stab 0.5, no drive) and a tanh drive of 2 on the whole stinger, renormalized by sound.py to FREEZE_PEAK (-7.0 dBFS):
#   less of the boom a phone speaker never plays, more of the body, the crack and the stab it does; the drive lowers the
#   crest factor so the hit fills a phone under the same peak. Isolated, after the master gain (+3.1 dB), measured
#   (scratchpad ep03-fix5/freeze_test.py): full-range momentary max -13.0 LUFS, 250 Hz high-passed -15.4, phone band
#   (500 Hz - 8 kHz) -16.2, true peak -3.9 dBTP; still under the B17 CLACK by true peak and by loudness (check_sound)


def freeze_hit(dur=0.5, seed='freeze-hit'):
    """B19's stinger: 'a 0.5 s dry hit with a short tail', on the freeze frame. Part 2's freeze stinger, the same
    layers and seed (the series' freeze sound): a sharp contact crack, a deep boom (72 -> 34 Hz, ringing about 0.4 s,
    gently driven and low-passed at 160 Hz), a clean low-mid body for phone speakers (damped sines 180-290 Hz with a
    7 ms raised-cosine attack) and a short high string stab (a dissonant cluster bowed sfz, a 4 ms bow bite, dying in
    about 0.2 s), mixed at FREEZE_LAYERS' weights (the creator approved the reviewer's at the rough cut) and saturated
    together (tanh FREEZE_LAYERS['drive']). Over in `dur`. Peak 1."""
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
def night_drone(dur, seed='ep03-night-drone'):
    """B01-B07: a very low dark drone (sound_design.drone on G1, darker than Part 2's A1 bed)."""
    d = sd.drone(dur, seed, root=49.0, dark=1.3)
    return d / np.sqrt(np.mean(d ** 2))


def pulse_run(times, dur, seed):
    """A run of the soft low pulse (Part 1's soft_pulse: a muted low A), one beat at each of `times` (s from the run's
    start; the beats' spacing sets the tempo), each beat's level varied a little (seeded, SD 0.5 dB), in `dur` s."""
    rng = seeded(seed)
    beat = sd.soft_pulse()
    x = lay((0, np.zeros(n_(dur)), 0.0), *[(t, beat, undb(rng.normal(0, 0.5))) for t in times])[:n_(dur)]
    return np.stack([x, x], 1) / (np.abs(x).max() + 1e-12)


KNOCK_MODES = ((520, .08, 1.0), (700, .055, .7), (910, .04, .45))  # the phone-band knock's modes (Hz, decay s, amp)
KNOCK_TICK, KNOCK_AT = 0.25, 0.012  # its 2-4 kHz tick against the knock (peak), and its offset into the beat (s)


def pulse_knock(rng):
    """One knock of the B15 pulse's phone-band layer (VIDEO_RULES E2: what plays below 250 Hz is lost on a phone
    speaker): a damped low-mid knock, three inharmonic modes 520-910 Hz (a muted wooden knock, not a note) with a 7 ms
    raised-cosine attack, and a small 2-4 kHz tick on its contact (KNOCK_TICK)."""
    t = t_(n_(0.3))
    knock = sum(a * np.exp(-t / d) * np.sin(2 * np.pi * f * (1 + rng.normal(0, 0.01)) * t + 0.7 * i)
                for i, (f, d, a) in enumerate(KNOCK_MODES))
    knock = norm(knock * raised(t, 0.007))
    return lay((0, knock, 1.0), (0, norm(click(rng, 0.0025, (2000, 4000))), KNOCK_TICK))


def knock_run(times, dur, seed):
    """B15's phone-band layer of the pulse: a knock (pulse_knock) KNOCK_AT s into each beat of `times` (the pulse's own
    beat times), each a little varied in level (seeded, SD 0.7 dB), in `dur` s; stereo, peak 1. The pulse itself stays
    Part 1's soft pulse; this rides on it so the scramble's pulse is heard on a phone speaker."""
    rng = seeded(seed)
    x = lay((0, np.zeros(n_(dur)), 0.0), *[(t + KNOCK_AT, pulse_knock(rng), undb(rng.normal(0, 0.7))) for t in times])[:n_(dur)]
    return np.stack([x, x], 1) / (np.abs(x).max() + 1e-12)


def low_tone(dur, seed='ep03-low-tone'):
    """B07-B13: 'one low sustained tone' under the reveal and the daylight: a steady A1 (55 Hz) with its octave and a
    faint twelfth, breathing very slowly (0.07 Hz), a little low air; left/right a hair detuned. No melody."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    out = np.zeros((n, 2))
    for ch in range(2):
        det = 1 + rng.normal(0, 0.0012)
        x = sum(a * np.sin(2 * np.pi * f * det * t + rng.uniform(0, 6.28)) for f, a in ((55, 1.0), (110, 0.55), (165, 0.16), (220, 0.07)))
        air = minphase(rng.standard_normal(n), bp(120, 600)) * (0.5 + 0.5 * smooth_rand(n, 0.25, rng))
        out[:, ch] = (norm(x) + 0.05 * norm(air)) * (0.85 + 0.15 * np.sin(2 * np.pi * 0.07 * t + rng.uniform(0, 6.28)))
    return out / np.sqrt(np.mean(out ** 2))


def cold_tone(dur, seed='ep03-cold-tone'):
    """B14 after 'sunset' to the black (story v3: 'the room goes cold (low tone, no comedy)' under 'Bro. The sun's going
    down.' and 'When the light goes, it moves.', on under B15): a low cold bed with no melody: A1 (55 Hz) and its
    octave with a minor third (C2) and a flat sixth (F2) a hair sharp, as soft dark saws under a slowly closing low-pass,
    each side detuned on its own so it beats slowly, and a little cold high air (a faint band near 5 kHz) breathing over
    it. Unit RMS."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    out = np.zeros((n, 2))
    for ch in range(2):
        fc = 300 * (0.85 + 0.15 * np.sin(2 * np.pi * 0.05 * t + rng.uniform(0, 6.28)))
        x = np.zeros(n)
        for f0, lvl in ((55.0, 1.0), (110.0, 0.35), (65.41, 0.30), (87.31 * 1.004, 0.16)):
            f = np.full(n, f0 * (1 + rng.normal(0, 0.002)))
            x += lvl * additive(f, lambda k, fk: (1 / k) / np.sqrt(1 + (fk / fc) ** 4), 1400, rng)
        air = minphase(rng.standard_normal(n), bp(3800, 6500, 2)) * (0.5 + 0.5 * smooth_rand(n, 0.2, rng))
        out[:, ch] = (norm(x) + 0.03 * norm(air)) * (0.85 + 0.15 * np.sin(2 * np.pi * 0.13 * t + rng.uniform(0, 6.28)))
    return out / np.sqrt(np.mean(out ** 2))


def day_tone(dur, sour_at, seed='ep03-day-tone'):
    """B14 on: 'a thin warm day tone that sours on sunset': a soft A major triad high and thin (A3, C#4, E4 as soft
    sines with a slow vibrato, high-passed), until `sour_at` s, where it sours over 0.3 s: the C# sags to C and the E to
    Eb (a diminished chord), and the two sides drift 7 cents apart, so it beats."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    k = smoothstep((t - sour_at) / 0.3)
    out = np.zeros((n, 2))
    for ch in range(2):
        det = 2 ** ((rng.normal(0, 1.5) + (3.5 if ch else -3.5) * k) / 1200)
        vib = 1 + 0.003 * np.sin(2 * np.pi * 4.8 * t + rng.uniform(0, 6.28))
        notes = ((220.0, np.zeros(n), 1.0), (277.18, -k, 0.75), (329.63, -k, 0.6))
        x = sum(a * np.sin(2 * np.pi * np.cumsum(f * 2 ** (st / 12) * det * vib) / SR + rng.uniform(0, 6.28)) for f, st, a in notes)
        x = x + 0.12 * sum(a * np.sin(2 * np.pi * np.cumsum(2 * f * 2 ** (st / 12) * det * vib) / SR) for f, st, a in notes)
        out[:, ch] = x * (0.9 + 0.1 * np.sin(2 * np.pi * 0.11 * t + rng.uniform(0, 6.28)))
    out = minphase(out, hp(180, 2))
    return out / np.sqrt(np.mean(out ** 2))
