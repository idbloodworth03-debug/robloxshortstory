#!/usr/bin/env python3
"""Part 2 (story v2, "Your Own Voice"): the episode's own sound effects, synthesized locally (numpy + the shared DSP in
tools/animatic/sound_design.py; no samples, nothing downloaded, nothing copyrighted). src/sound.py places them.

Same physics as the shared library: struck things are modal (a contact of some hardness exciting damped modes), creaks
and squeaks are stick-slip friction, paper is band-limited crackle and swept noise, whooshes are shaped noise. Every
function is deterministic: its randomness comes from sound_design.seeded(<name>), so every build is identical.

What Part 1 already made is reused from sound_design, not rebuilt here: the signature knock (door_knock with the
'signature-knock-0/1/2' seeds: the series' sound logo), the brass tick (brass_tick), the womp (womp) and the stamp's
desk and paper (stamp_thud below re-uses Part 1's stamp seed, without its sub).
"""
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
sys.path.insert(0, str(ROOT / 'tools' / 'animatic'))
import sound_design as sd  # noqa: E402
from sound_design import (SR, n_, t_, undb, seeded, minphase, lp, hp, bp, bump, chain, env_ad, smoothstep, smooth_rand,  # noqa: E402
                          lay, norm, modal, click, crackle, shaped_noise, friction, sub_thump, additive)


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


# ============================================================================ B03: the closet opens
def hanger_hit(rng):
    """One thin steel wire hanger tapping the rod (or another hanger): a few inharmonic, quickly-decaying high modes."""
    f0 = rng.uniform(1250, 2300)
    modes = [(f0 * 0.47, .05, .3), (f0, .045, 1.0), (f0 * 2.43, .03, .7), (f0 * 3.9, .018, .5), (f0 * 5.65, .011, .3)]
    return norm(modal(modes, 0.25, tau=1.5e-4, rng=rng, jitter=(.02, .1, 1)))


def hanger_rattle(seed, amount=1.0, dur=0.5, first=(0.004, 0.03), lead=True):
    """Wire hangers clinking on the closet rod as the air moves: 3-5 hangers, each clinking a few times as it swings and
    settles (each clink weaker, irregular periods). lead=True: one clink exactly at 0 (the cue's sync point)."""
    rng = seeded(seed)
    parts = [(0.0, hanger_hit(rng), 0.5 * amount)] if lead else []
    for _ in range(int(round(3 + 2 * amount))):
        t = rng.uniform(*first)
        a = rng.uniform(0.4, 0.9) * amount
        period = rng.uniform(0.035, 0.075)
        while a > 0.05 and t < dur:
            parts.append((t, hanger_hit(rng), 0.5 * a))
            t += period * rng.uniform(0.7, 1.3)
            a *= np.exp(-period / 0.12) * rng.lognormal(0, 0.25)
    return minphase(lay(*parts), chain(hp(700, 2), lp(10000, 2)))


def latch_click(seed='closet-latch'):
    """The closet latch giving (Part 2's latch file, as v1 made it): the brass tongue snapping out of the strike plate
    (bright, short) and the slatted leaf's knock."""
    rng = seeded(seed)
    tongue = [(1900, .010, 1.0), (3150, .007, .8), (4600, .005, .5), (6800, .003, .3)]
    return lay((0, norm(modal(tongue, 0.06, tau=1.5e-4, rng=rng, jitter=(.02, .1, 1))), 1.0),
               (0.001, norm(modal(sd.CLOSET[:7], 0.15, tau=1.5e-3, rng=rng, jitter=(.02, .1, 1))), 0.35),
               (0.0035, norm(modal(tongue, 0.05, tau=1.5e-4, rng=rng, jitter=(.04, .1, 1))), 0.3))


def slat_chatter(rng, count=8, span=0.3, level=0.3, first=(0.0, 0.006)):
    """Loose slats chattering in their frame (small wooden bars, modes 1 : 2.76 : 5.40)."""
    parts = []
    for _ in range(count):
        fs = rng.uniform(650, 2300)
        modes = [(fs, .022, 1.0), (fs * 2.76, .011, .45), (fs * 5.40, .006, .2)]
        t, a, period = rng.uniform(*first), rng.uniform(0.5, 1.0), rng.uniform(0.021, 0.042)
        while a > 0.04 and t < span:
            parts.append((t, norm(modal(modes, 0.12, tau=2.5e-4, rng=rng, jitter=(.004, .1, 1))), level * a))
            t += period * rng.uniform(0.8, 1.2)
            a *= np.exp(-period / 0.09) * rng.lognormal(0, 0.25)
    return lay(*parts)


def closet_open(swing, seed='closet-swing'):
    """B03 'latch': the latch gives (latch_click on the event), then a short hinge creak through the swing (`swing` s,
    from the timeline: the latch to the cut where the coats sway). The leaf follows EASE.inOut, so the hinge's
    stick-slip rate and level follow its speed (slow off the latch, fastest mid-swing, easing out); the loose slats
    chatter a little as the leaf kicks off the frame."""
    rng = seeded(seed)
    n = n_(swing)
    t = t_(n)
    speed = np.sin(np.pi * np.clip(t / swing, 0, 1))
    rate = 14 + 46 * speed + 6 * smooth_rand(n, 4, rng)
    amp = smoothstep(t / 0.05) * (0.25 + 0.75 * speed) * (1 - smoothstep((t - (swing - 0.12)) / 0.12)) * (0.8 + 0.2 * smooth_rand(n, 6, rng))
    hinge = [(520, .03, 1.0), (980, .022, .8), (1650, .015, .55), (2600, .01, .35), (3800, .007, .2)]
    sq = 760 * (1 + 0.10 * speed + 0.02 * smooth_rand(n, 5, rng))
    creak = friction(swing, rng, rate, amp, hinge, squeal=(sq, 0.12 * np.clip(smooth_rand(n, 2.5, rng) + 0.4, 0, 1)))
    kick = slat_chatter(rng, count=7, span=0.22, level=1.0, first=(0.004, 0.012))
    return lay((0, norm(latch_click()), 1.0), (0.004, norm(kick), 0.3), (0.02, norm(creak), 0.45))


# ============================================================================ B05 / B10: the rule strips
def strip_slide(seed, dur=0.24):
    """A torn paper strip sliding in over the shot: a quick paper 'fwip' (noise in a band climbing 1.4 -> 4.8 kHz, a
    4 ms rise, then easing off), fibre crackle riding on it, and a small settle tick as it stops."""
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


def marker_squeak(seed, dur=0.40):
    """A felt-tip marker drawing one loop on paper (the red circle, Part 1's 0.4 s ease-out draw): the felt dragging (a
    soft hiss, 3-9 kHz) and its squeak: stick-slip at a few hundred slips a second through the tip's small high modes,
    with a squeal near 3.1 kHz that bends with the stroke's speed (fast at the start of the ease-out, slowing to the
    end). High-passed at 1.8 kHz, so it sits over the narrator's strongest band."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    speed = np.exp(-t / (0.45 * dur)) * (0.85 + 0.15 * np.abs(np.sin(2 * np.pi * t / dur * 2)))  # ease-out, a wobble per turn
    rate = 160 + 260 * speed
    amp = raised(t, 0.010) * (1 - smoothstep((t - (dur - 0.07)) / 0.07)) * (0.7 + 0.3 * smooth_rand(n, 8, rng)) * (0.5 + 0.5 * speed)
    tip = [(2900, .004, 1.0), (4300, .003, .7), (6100, .002, .45), (8200, .0015, .25)]
    sq = 3100 * (1 + 0.10 * (speed - 0.6) + 0.02 * smooth_rand(n, 7, rng))
    x = friction(dur, rng, rate, amp, tip, squeal=(sq, 0.5 * np.clip(smooth_rand(n, 3, rng) + 0.6, 0, 1)))
    hiss = minphase(rng.standard_normal(n), bp(3000, 9000, 2)) * amp
    return minphase(lay((0, norm(x), 1.0), (0, norm(hiss), 0.3)), hp(1800, 2))


# ============================================================================ B08 / B11 / B12 / B13
def comic_boop(dur=0.22, seed='comic-boop'):
    """The friend-gag 'boop' (B08, just after 'wall?'): a small round tone (C5 with a little 2nd and 3rd harmonic) that
    plinks on (4 ms raised cosine) and dips a fourth as it dies ('boo-p'), over in `dur`."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    f = 523.25 * 2 ** (-5 * smoothstep(t / 0.10) / 12)
    x = additive(f, lambda k, fk: [1.0, 0.25, 0.08, 0.03][k - 1] if k <= 4 else 0.0, 6000, rng)
    a = raised(t, 0.004) * np.exp(-np.maximum(t - 0.06, 0) / 0.05) * np.clip((dur - t) / 0.02, 0, 1)
    return norm(x * a)


def wall_switch(seed, up=False):
    """The living-room wall switch flicked (B11): the toggle's snap (small, fast high modes; the flick back up a little
    brighter), the plate and the box behind it (low-mid modes), and the spring's smaller second snap 5-9 ms later."""
    rng = seeded(seed)
    k = 1.07 if up else 1.0
    snap = [(2100 * k, .006, 1.0), (3600 * k, .004, .7), (5200 * k, .003, .45), (7400 * k, .002, .25)]
    plate = [(420, .014, .7), (900, .010, .55), (1500, .007, .35)]

    def one(g):
        return norm(modal(snap, 0.05, tau=1.6e-4, rng=rng, jitter=(.02, .1, 1)) + g * modal(plate, 0.05, tau=6e-4, rng=rng, jitter=(.03, .1, 1)))
    return minphase(lay((0, one(1.0), 1.0), (rng.uniform(0.005, 0.009), one(0.6), 0.45)), lp(6500, 2))


def timelapse_whoosh(dur, seed='time-lapse'):
    """B13's soft time-lapse whoosh, from race-start to race-lands (the cue is cut dead there by the mixer): a soft air
    flick as the clock starts racing (a 1.5-6.5 kHz swish, 3 ms rise: the cue's onset on its frame), then an airy band
    of noise whose centre climbs slowly 900 Hz -> 2.6 kHz (time speeding up), fluttering at 7-10 Hz, swelling a little
    to the end. High-passed at 250 Hz, so it stays out of the voice's body."""
    rng = seeded(seed)

    def mag(tt, f):
        fc = 900 * (2600 / 900) ** min(tt / dur, 1.0)
        return np.exp(-0.5 * (np.log2(np.maximum(f, 20) / fc) / 0.9) ** 2) * hp(250, 2)(f)
    body = shaped_noise(dur, rng, mag)
    n = len(body)
    t = t_(n)
    flutter = 0.8 + 0.2 * np.sin(2 * np.pi * np.cumsum(7 + 3 * t / dur) / SR)
    body = norm(body) * flutter * (0.5 + 0.3 * smoothstep(t / dur)) * smoothstep(t / 0.12)
    m = n_(0.09)
    flick = minphase(rng.standard_normal(m) * env_ad(m, 0.003, 0.03), bp(1500, 6500, 2))
    return lay((0, norm(flick), 1.0), (0, body, 0.55))


def phone_falloff(seed='phone-falloff', dur=0.10):
    """B14 'phone-dies': the phone's tiny electronic fall-off as it dies, on the cut to black: a small speaker's
    square-ish beep (odd harmonics) falling fast from 1.25 kHz toward 95 Hz and dying away, a tiny digital crackle as
    the rail sags, a 3 ms raised-cosine start; over in `dur` s, then nothing at all. 0.10 s since the rough cut (was
    0.15 s): with 'Now it can move.' 0.10 s later, the script's 1.0 s of total digital silence after it holds."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    f = 95 + (1250 - 95) * np.exp(-t / 0.045)
    tone = additive(f, lambda k, fk: (1.0 / k if k % 2 else 0.2 / k) / np.sqrt(1 + (fk / 4000) ** 4), 9000, rng)
    env = raised(t, 0.003) * np.exp(-t / 0.05) * np.clip((dur - t) / 0.03, 0, 1)
    blip = minphase(tone * env, chain(hp(300, 2), bump(1800, 1.5, 4)))[:n]
    cr = crackle(dur, rng, 2500 * np.exp(-t / 0.04), (2000, 9000), sigma=0.6)[:n] * np.exp(-t / 0.035) * raised(t, 0.003)
    return lay((0, norm(blip), 1.0), (0, norm(cr), 0.22)) * np.clip((dur - t) / 0.03, 0, 1)


# ============================================================================ B17: the stamp
def stamp_thud():
    """The 'RULE 4: BROKEN' stamp's dry thud on 'voice.' (B17): Part 1's stamp slam (sound_design.stamp_slam, the same
    seed, so the same desk and paper) without its sub thump: a hit under a spoken word gets no sub (VIDEO_RULES E2)."""
    rng = seeded('stamp')
    desk = [(85, .08, .8), (130, .07, 1.0), (190, .05, .8), (270, .04, .6), (390, .03, .4), (560, .02, .25), (800, .014, .15)]
    return lay((0, norm(modal(desk, 0.5, tau=2.2e-3, rng=rng)), 1.0), (0, norm(click(rng, 0.010, (400, 3200))), 0.4))


# ============================================================================ B18: the scare
def scare_sub():
    """The scare's sub drop (VIDEO_RULES E2: the biggest scare 'with a sub drop that rings for about 1 s'): 64 -> 31 Hz,
    a 12 ms attack (it blooms just after the knock's contact, so the two peaks never stack), ringing about 1 s."""
    return sub_thump(64, 31, 0.3, 0.45, 1.5, drive=2.0, attack=0.012)


def door_shudder(seed='scare-shudder', span=0.36):
    """The bedroom door shuddering in its frame after a hard knock: the slab knocking its stop (short hits of the door's
    middle modes) with the latch tongue rattling in the strike plate, 22-40 ms apart, each weaker, over about `span` s."""
    rng = seeded(seed)
    parts = []
    t, a = rng.uniform(0.012, 0.02), 1.0
    while a > 0.06 and t < span:
        slab = norm(modal([(f, d * 0.5, m) for f, d, m in sd.DOOR[3:11]], 0.12, tau=0.8e-3, rng=rng, jitter=(.03, .1, 1.5)))
        latch = norm(modal([(2800, .006, 1), (4400, .004, .7), (6100, .003, .4)], 0.04, tau=1.5e-4, rng=rng, jitter=(.05, .1, 1)))
        parts += [(t, slab, a), (t + rng.uniform(0.001, 0.004), latch, 0.35 * a)]
        t += rng.uniform(0.022, 0.040)
        a *= np.exp(-0.03 / 0.11) * rng.lognormal(0, 0.2)
    return lay(*parts)


def door_ring(dur=0.6):
    """The slab's low-mid ring for phone speakers (VIDEO_RULES E2: clean damped sines 180-290 Hz, a 7 ms raised-cosine
    attack): 186 / 231 / 287 Hz, decaying in 0.10-0.16 s."""
    t = t_(n_(dur))
    y = sum(a * np.exp(-t / d) * np.sin(2 * np.pi * f * t + 0.6 * i)
            for i, (f, d, a) in enumerate(((186, .16, 1.0), (231, .13, .85), (287, .10, .7))))
    return y * raised(t, 0.007)


SCARE_LAYERS = {'shudder': 2.6, 'ring': 0.6, 'drive': 4.5, 'sub': 0.15}  # (weights against the knock; tuned so the
#   scare beats every voice line through a 250 Hz high-pass after the master's limiter: below 250 Hz the ring and the
#   sub only take peak headroom a phone never plays, so they stay light)


def scare_knock(knock):
    """B18's late third knock, the biggest scare (VIDEO_RULES E2: the loudest sound on full range AND on a phone, dry and
    close, a sub drop ringing about 1 s). `knock` is Part 1's signature knock file 3 with its sub; on top of it the
    door shudders in its frame (door_shudder) and its slab rings (door_ring), and the three are saturated TOGETHER
    (tanh, drive SCARE_LAYERS['drive']: a lower crest factor, so the knock fills a phone speaker under the same -2 dBFS
    peak), plus the separate sub drop (scare_sub, a 12 ms attack, faded out at its end). Peak 1. So the knock itself is
    Part 1's file 3 saturated again, not untouched: measured against file 3, correlation 0.78 over the first 30 ms and
    0.59 over 30-150 ms, about +5.5 dB at 2 kHz and +12 dB at 4 kHz relative to 1 kHz (step-5 sound review)."""
    w = SCARE_LAYERS
    mids = sd.saturate(lay((0, norm(knock), 1.0), (0, norm(door_shudder()), w['shudder']), (0, norm(door_ring()), w['ring'])), w['drive'])
    sub = scare_sub()
    sub = sub * np.clip((len(sub) - np.arange(len(sub))) / n_(0.3), 0, 1)
    return norm(lay((0, mids, 1.0), (0, norm(sub), w['sub'])))


# ============================================================================ B19: the knob
def knob_rattle(turn, dur, seed='bedroom-knob'):
    """Brody's wristband hand closing on the brass knob of Milo's bedroom door (on 'too.') and giving it a quarter turn:
    the palm's contact clacks the loose knob in its rosette (the knob and spindle's brass modes, a few rattles dying
    away), then the spindle turns against the latch spring for `turn` s (knob-grab to knob-turned in the timeline:
    short stick-slip through the knob's modes, its squeal rising a little with the spring's tension), easing off as the
    twist stops; `dur` s in all (its last 10 ms fade out)."""
    rng = seeded(seed)
    grab = lay((0, norm(modal(sd.BRASS_KNOB, 0.3, tau=3e-4, rng=rng, jitter=(.02, .1, 1))), 1.0),
               (0, norm(click(rng, 0.002, (1200, 7000))), 0.45))
    rat = []
    tt, a = rng.uniform(0.012, 0.02), 0.55
    while a > 0.06 and tt < 0.16:
        f = rng.uniform(2400, 3600)
        rat.append((tt, norm(modal([(f, .008, 1.0), (f * 1.47, .006, .6), (f * 2.3, .004, .35)], 0.05, tau=1.5e-4, rng=rng)), a))
        tt += rng.uniform(0.018, 0.035)
        a *= rng.uniform(0.6, 0.8)
    m = n_(turn)
    t = t_(m)
    sp = np.sin(np.pi * np.clip(t / turn, 0, 1)) ** 0.7  # EASE.inOut twist
    rate = 20 + 38 * sp + 6 * smooth_rand(m, 4, rng)
    amp = smoothstep(t / 0.04) * (0.3 + 0.7 * sp) * (0.8 + 0.2 * smooth_rand(m, 6, rng))
    fq = 1650 * (1 + 0.06 * t / turn + 0.015 * smooth_rand(m, 6, rng))
    creak = friction(turn, rng, rate, amp, sd.BRASS_KNOB, squeal=(fq, 0.2 * np.clip(smooth_rand(m, 2.5, rng) + 0.4, 0, 1)))
    x = lay((0, grab, 1.0), *[(a_, y, g) for a_, y, g in rat], (0.03, norm(creak), 0.42))
    x = np.concatenate([x, np.zeros(max(0, n_(dur) - len(x)))])[:n_(dur)]
    return x * np.clip((dur - t_(len(x))) / 0.01, 0, 1)


# ============================================================================ B20: the freeze stinger
def freeze_hit(dur=0.5, seed='freeze-hit'):
    """B20's stinger: 'a 0.5 s dry hit with a short tail', on the freeze frame. Layers, all dry: a sharp contact crack,
    a deep boom (72 -> 34 Hz, ringing about 0.4 s, gently driven and low-passed at 160 Hz, as Part 1's), a clean
    low-mid body for phone speakers (damped sines 180-290 Hz with a 7 ms raised-cosine attack, VIDEO_RULES E2), and a
    short high string stab (a dissonant cluster bowed sfz, a 4 ms bow bite, dying in about 0.2 s). Over in `dur`."""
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
    x = lay((0, norm(boom), 1.0), (0, norm(body), 0.55), (0, crack, 0.35), (0, norm(stab), 0.5))[:n]
    return x * np.clip((dur - t_(len(x))) / 0.04, 0, 1)
