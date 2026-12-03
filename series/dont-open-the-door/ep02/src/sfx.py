#!/usr/bin/env python3
"""Part 2's own sound effects, synthesized locally (numpy + the shared DSP in tools/animatic/sound_design.py; no samples,
nothing downloaded, nothing copyrighted). src/sound.py places them.

Same physics as the shared library: struck things are modal (a contact of some hardness exciting damped modes), creaks
and scrapes are stick-slip friction, cloth and paper are band-limited crackle and shaped noise. Everything a viewer
hears THROUGH Mom's phone (the ringback, the pickup, the knocks at her door, her breath, her sheets, her slippers) goes
through phone(): a tiny-speaker band (about 300-3400 Hz, 24 dB/oct each side, two small cone resonances) with a little
tanh distortion, and is panned slightly off-centre with pan_bal() (the phone sits between the boys, just right of
centre in S14). Every function is deterministic: its randomness comes from sound_design.seeded(<name>).
"""
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
sys.path.insert(0, str(ROOT / 'tools' / 'animatic'))
import sound_design as sd  # noqa: E402
from sound_design import (SR, n_, t_, undb, seeded, minphase, lp, hp, bp, bump, chain, env_ad, smoothstep, smooth_rand,  # noqa: E402
                          lay, norm, modal, dense_modes, click, crackle, shaped_noise, friction, sub_thump, additive, saturate)

PHONE_PAN = 0.15  # the phone between the boys, a little right of centre (S14: the screen at x ~655 of 1080)


# ============================================================================ the phone
def phone_band():
    return chain(hp(300, 4), lp(3400, 4), bump(1000, 1.4, 3.0), bump(2500, 2.0, 2.0))


def phone(x, drive=1.8, tail=0.0):
    """Through Mom's phone and out of Milo's tiny speaker: band-limited, a little distorted (tanh on the peak-normalised
    signal), then back inside the speaker's band (the clipping's harmonics would otherwise reach past it)."""
    y = minphase(x, phone_band(), tail)
    if drive:
        y = np.tanh(drive * norm(y)) / np.tanh(drive)
        y = minphase(y, chain(hp(260, 2), lp(3800, 2)))
    return y


def phone_overload(x, seed, out_drive=0.0):
    """The late knock overloads the tiny speaker: the cone bottoms out (hard, asymmetric clipping: even harmonics, the
    buzz of a rattling speaker) and crackles while the signal is loud (bursts of band-limited crackle that follow the
    envelope and stop with it), all inside the speaker's band. out_drive > 0: the speaker's own amplifier clips too
    (a soft tanh after the band, then back inside the band): a denser, flatter buzz while the knock is loud, so more of
    its energy fits under the same peak (what a phone plays loud), and the same decay shape after it."""
    rng = seeded(seed)
    y = norm(minphase(x, phone_band()))
    env = sd.box_smooth(np.abs(y), n_(0.002))
    env = env / (env.max() + 1e-12)
    z = np.where(y > 0, np.tanh(7.0 * y), np.tanh(10.0 * y) * 0.82)
    z = z - sd.box_smooth(z, n_(0.004))  # (the asymmetric clip's DC wander out)
    rate = 9000 * np.clip((env - 0.12) / 0.5, 0, 1)
    cr = crackle(len(y) / SR, rng, rate, (700, 3600), sigma=0.8)[:len(y)]
    cr = norm(cr) * np.clip(env * 1.6, 0, 1)
    band = chain(hp(280, 4), lp(3600, 4), bump(1100, 1.5, 3))
    out = minphase(norm(z) + 0.55 * cr, band)
    if out_drive:
        out = minphase(np.tanh(out_drive * norm(out)) / np.tanh(out_drive), band)
    return norm(out)


def pan_bal(x, p=PHONE_PAN):
    """Stereo placement that never boosts: the far side is turned down (constant-power ratio), the near side stays at
    unity, so a cue's peak (and the voice stem's) is never raised by its pan."""
    th = (p + 1) * np.pi / 4
    g = np.array([np.cos(th), np.sin(th)])
    g = g / g.max()
    x = np.asarray(x, float)
    return x[:, None] * g[None, :]


def line_hiss(dur, rng, db=-40.0):
    """A faint phone-line hiss under a phone sound (relative to a unit-peak sound)."""
    h = minphase(rng.standard_normal(n_(dur)), sd.bp(300, 3400, 2))
    return h / (np.sqrt(np.mean(h ** 2)) + 1e-12) * sd.undb(db)


def ringback(seed):
    """One ring of an ORIGINAL ringback tone, 'brr-brr': two 0.19 s bursts 0.06 s apart, each a two-tone chord
    (415 + 466 Hz, no national standard's pair) trilled at 25 Hz (the 'brr'), with 5 ms raised-cosine edges; then through
    the phone."""
    rng = seeded(seed)
    on, off = 0.19, 0.06
    dur = 2 * on + off
    n = n_(dur)
    t = t_(n)
    gate = np.zeros(n)
    for a in (0.0, on + off):
        g = np.clip((t - a) / 0.005, 0, 1) * np.clip((a + on - t) / 0.005, 0, 1)
        gate = np.maximum(gate, 0.5 - 0.5 * np.cos(np.pi * g))
    ph = rng.uniform(0, 2 * np.pi)
    x = (np.sin(2 * np.pi * 415 * t) + 0.85 * np.sin(2 * np.pi * 466 * t + ph)) * (0.72 + 0.28 * np.sin(2 * np.pi * 25 * t))
    y = phone(x * gate, drive=1.4)
    return norm(y + line_hiss(dur, rng, -42) * gate)


def pickup_click(seed='pickup'):
    """The call connecting, heard on the speaker: a small switching click and the line opening (a 40 ms hiss swell)."""
    rng = seeded(seed)
    clk = modal([(1450, .004, 1.0), (2300, .003, .8), (3100, .002, .5), (900, .006, .4)], 0.05, tau=1.2e-4, rng=rng)
    m = n_(0.09)
    tt = t_(m)
    line = rng.standard_normal(m) * np.clip(tt / 0.04, 0, 1) * np.exp(-np.maximum(tt - 0.04, 0) / 0.02)
    return norm(phone(lay((0, norm(clk), 1.0), (0.002, norm(minphase(line, bp(400, 3400))), 0.18)), drive=1.5))


def phone_knock(knock, seed, drive=2.6):
    """A signature knock heard through the phone (Mom's door, miles away): band-limited, a little distorted, a faint
    line hiss under it while it rings."""
    rng = seeded(seed)
    y = phone(knock, drive=drive)
    env = np.exp(-t_(len(y)) / 0.15)
    return norm(y + line_hiss(len(y) / SR, rng, -36) * env)


def sleepy_breath(seed='mom-breath', dur=0.26):
    """A sleepy breath out ('hhh'), heard through the phone: unvoiced noise through breathy vowel formants, soft attack."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    x = minphase(rng.standard_normal(n), chain(bump(620, 3, 9), bump(1180, 3, 7), bump(2450, 4, 5), hp(250, 2), lp(5000, 2)))
    a = smoothstep(t / 0.07) * (1 - smoothstep((t - (dur - 0.12)) / 0.12)) * (0.9 + 0.1 * smooth_rand(n, 15, rng))
    return norm(phone(x * a, drive=1.3))


def bedsheet_rustle(seed='mom-sheets', dur=0.3):
    """Bedsheets as she sits up, through the phone: soft cloth crackle in two movements plus a cotton swish."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    c = np.exp(-((t - 0.07) / 0.05) ** 2) + 0.7 * np.exp(-((t - 0.19) / 0.06) ** 2)
    x = norm(crackle(dur, rng, 60 + 900 * c, (900, 6000), sigma=0.7)) + 0.6 * norm(minphase(rng.standard_normal(n), bp(500, 3000))) * c
    x *= np.minimum(1, t / 0.01) * np.clip((dur - t) / 0.03, 0, 1)
    return norm(phone(x, drive=1.3))


def slippers(seed='mom-slippers', steps=4, period=0.165):
    """Mom's slippers shuffling away from the phone, through it: each step a felt sole scuffing the floor (noise with a
    15 ms rise and an 80 ms drag) and a soft pat, each quieter and darker than the last (she walks away)."""
    rng = seeded(seed)
    parts = []
    t = 0.0
    for i in range(steps):
        m = n_(0.16)
        tt = t_(m)
        scuff = minphase(rng.standard_normal(m), chain(bp(450, 3200, 2), bump(1300, 1.5, 3))) * \
            np.clip(tt / 0.012, 0, 1) * np.exp(-np.maximum(tt - 0.012, 0) / rng.uniform(0.05, 0.08))
        pat = modal([(160, .03, 1.0), (240, .025, .8), (380, .018, .5), (560, .012, .3)], 0.12, tau=4e-3, rng=rng, jitter=(.05, .1, 1))
        step = lay((0, norm(scuff), 1.0), (rng.uniform(0.0, 0.01), norm(pat), 0.45))
        step = minphase(step, lp(3200 - 500 * i, 2))  # further away: darker
        parts.append((t, norm(step), sd.undb(-4.5 * i + rng.normal(0, 0.8))))
        t += period * rng.uniform(0.9, 1.1)
    return norm(phone(lay(*parts), drive=1.2))


# ============================================================================ the closet, the coats, the hangers
def hanger_hit(rng):
    """One thin steel wire hanger tapping the rod (or another hanger): a few inharmonic, quickly-decaying high modes."""
    f0 = rng.uniform(1250, 2300)
    modes = [(f0 * 0.47, .05, .3), (f0, .045, 1.0), (f0 * 2.43, .03, .7), (f0 * 3.9, .018, .5), (f0 * 5.65, .011, .3)]
    return norm(modal(modes, 0.25, tau=1.5e-4, rng=rng, jitter=(.02, .1, 1)))


def hanger_rattle(seed, amount=1.0, dur=0.5, first=(0.004, 0.02)):
    """Wire hangers jangling on the closet rod after a jolt: 3-5 hangers, each clinking a few times as it swings and
    settles (each clink weaker, irregular periods)."""
    rng = seeded(seed)
    parts = []
    for _ in range(int(round(3 + 2 * amount))):
        t = rng.uniform(*first)
        a = rng.uniform(0.5, 1.0) * amount
        period = rng.uniform(0.035, 0.075)
        while a > 0.05 and t < dur:
            parts.append((t, hanger_hit(rng), 0.5 * a))
            t += period * rng.uniform(0.7, 1.3)
            a *= np.exp(-period / 0.12) * rng.lognormal(0, 0.25)
    return minphase(lay(*parts), chain(hp(700, 2), lp(10000, 2)))


def coat_pat(seed):
    """Brody's hand patting down a padded coat: the puffer's nylon shell (a short bright swish), the padding (a soft
    'pff' of air and cloth), a small low thump; then the coat's wire hanger clacks on the rod (10-30 ms later)."""
    rng = seeded(seed)
    m = n_(0.12)
    tt = t_(m)
    pff = minphase(rng.standard_normal(m) * env_ad(m, 0.003, rng.uniform(0.018, 0.028)), chain(bp(180, 2200, 2), bump(420, 1, 4)))
    thump = np.sin(2 * np.pi * rng.uniform(105, 125) * tt) * np.exp(-tt / 0.03) * (0.5 - 0.5 * np.cos(np.pi * np.clip(tt / 0.007, 0, 1)))
    shell = minphase(rng.standard_normal(m) * env_ad(m, 0.0015, 0.010), bp(2500, 8000))
    clack = hanger_hit(rng)
    return lay((0, norm(pff), 1.0), (0, thump, 0.45), (0.0005, norm(shell), 0.45), (rng.uniform(0.010, 0.030), clack, rng.uniform(0.35, 0.5)))


def pocket_rustle(seed='pocket'):
    """A hand diving into a wool coat's pocket: lining crackle in two surges and a low cloth rub."""
    rng = seeded(seed)
    dur = 0.38
    n = n_(dur)
    t = t_(n)
    c = np.exp(-((t - 0.05) / 0.04) ** 2) + 0.65 * np.exp(-((t - 0.2) / 0.07) ** 2)
    x = norm(crackle(dur, rng, 80 + 1400 * c, (1200, 7000), sigma=0.8)) + 0.4 * norm(minphase(rng.standard_normal(n), bp(250, 1500))) * c
    x *= np.clip(t / 0.002, 0, 1) * np.clip((dur - t) / 0.04, 0, 1)
    return x


def coat_rustle(seed='coat-rustle', dur=0.5):
    """Coats rustling as Brody leans into them, above the muffled voice's 1.3-1.5 kHz cut-off: cloth crackle and a nylon
    swish (1.6-8 kHz), a swell and a settle."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    c = np.exp(-((t - 0.12) / 0.08) ** 2) + 0.6 * np.exp(-((t - 0.32) / 0.09) ** 2)
    x = norm(crackle(dur, rng, 100 + 1200 * c, (1600, 8000), sigma=0.75)) + 0.5 * norm(minphase(rng.standard_normal(n), bp(1800, 7000))) * c
    x *= np.clip(t / 0.003, 0, 1) * np.clip((dur - t) / 0.05, 0, 1)
    return x


def latch_click(seed='closet-latch'):
    """The closet latch giving: the brass tongue snapping out of the strike plate (bright, short) and the leaf's knock."""
    rng = seeded(seed)
    tongue = [(1900, .010, 1.0), (3150, .007, .8), (4600, .005, .5), (6800, .003, .3)]
    return lay((0, norm(modal(tongue, 0.06, tau=1.5e-4, rng=rng, jitter=(.02, .1, 1))), 1.0),
               (0.001, norm(modal(sd.CLOSET[:7], 0.15, tau=1.5e-3, rng=rng, jitter=(.02, .1, 1))), 0.35),
               (0.0035, norm(modal(tongue, 0.05, tau=1.5e-4, rng=rng, jitter=(.04, .1, 1))), 0.3))


def slat_chatter(rng, count=8, span=0.3, level=0.3, first=(0.0, 0.006)):
    """Loose slats chattering in their frame (as in closet_knock: small wooden bars, modes 1 : 2.76 : 5.40)."""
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


def door_swing(seed='closet-swing', dur=0.5):
    """The slatted closet door swung wide: the leaf kicks off the frame (slats chatter, bright), then its hinges creak
    (stick-slip through the hinge's modes, a squeal rising a little as it speeds up), easing out as it opens."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    rate = 24 + 40 * np.sin(np.pi * np.clip(t / dur, 0, 1)) + 6 * smooth_rand(n, 4, rng)
    amp = smoothstep(t / 0.04) * (1 - smoothstep((t - (dur - 0.15)) / 0.15)) * (0.8 + 0.2 * smooth_rand(n, 6, rng))
    hinge = [(520, .03, 1.0), (980, .022, .8), (1650, .015, .55), (2600, .01, .35), (3800, .007, .2)]
    sq = 760 * (1 + 0.08 * t / dur + 0.02 * smooth_rand(n, 5, rng))
    creak = friction(dur, rng, rate, amp, hinge, squeal=(sq, 0.12 * np.clip(smooth_rand(n, 2.5, rng) + 0.4, 0, 1)))
    kick = slat_chatter(rng, count=9, span=0.25, level=1.0, first=(0.0, 0.004))
    return lay((0, norm(kick), 1.0), (0.01, norm(creak), 0.55))


# ============================================================================ hits
def soft_thock(modes, rng):
    """Low-mids for a phone speaker from CLEAN damped sines with a 7 ms raised-cosine attack (VIDEO_RULES E2): no noise."""
    m = n_(0.5)
    tt = t_(m)
    att = 0.5 - 0.5 * np.cos(np.pi * np.clip(tt / 0.007, 0, 1))
    return norm(sum(a * np.exp(-tt / d) * np.sin(2 * np.pi * f * (1 + rng.normal(0, 0.01)) * tt) for f, d, a in modes) * att)


def closet_slam(seed='closet-slam'):
    """THE SLAM (B15): Milo's palms slapping flat on the slats of the shut closet door, the door banging in its frame.
    Layers per VIDEO_RULES E2: two palm contacts (skin on wood, 0.9-6 kHz), the door's body modes, a low-mid thock of
    clean damped sines (180-290 Hz, 7 ms raised-cosine attack: real energy above 200 Hz for phone speakers), slats and
    the latch rattling in the frame, soft tanh saturation (drive 3.5) across all of these, then a separate sub thump."""
    rng = seeded(seed)
    body = modal(sd.CLOSET, 0.9, tau=1.4e-3, rng=rng, jitter=(0.01, 0.05, 0.5))
    body = lay((0, body, 1.0), (0, modal(dense_modes(rng, 450, 6000, 30, 0.14), 0.2, tau=1.4e-3), 1.0))
    palms = lay((0, norm(click(rng, 0.0045, (900, 6000))), 1.0), (rng.uniform(0.007, 0.013), norm(click(rng, 0.004, (900, 6000))), 0.8))
    thock = soft_thock([(186, .11, 1.0), (231, .095, .9), (287, .075, .75)], rng)
    latch = lay(*[(dt, norm(modal([(2800, .006, 1), (4400, .004, .7), (6100, .003, .4)], 0.04, tau=1.5e-4, rng=rng, jitter=(.05, .1, 1))), 0.25)
                  for dt in np.sort(rng.uniform(0.004, 0.05, 4))])
    slats = slat_chatter(rng, count=12, span=0.45, level=0.45)
    mid = lay((0, norm(body), 1.0), (0, norm(palms), 1.05), (0, thock, 1.5), (0, norm(slats), 0.8), (0, norm(latch), 0.5))
    return lay((0, saturate(mid, 3.5), 1.0), (0, sub_thump(62, 36, 0.12, 0.3, 1.2, drive=2.0, attack=0.004), 0.75))


def couch_scrape(dur=0.42, seed='couch-scrape'):
    """The couch shoved the last inch: its wooden legs stick-slipping on the wooden floor (35-70 slips a second through
    the floor's and the frame's modes, the leg's low squeal), the first slip the biggest (static friction breaking),
    grit hiss riding on the slips, then an abrupt stop (it pins the door) with a small bump."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    rate = 58 + 14 * smooth_rand(n, 4, rng) - 18 * t / dur
    amp = smoothstep(t / 0.01) * (1 - smoothstep((t - (dur - 0.035)) / 0.035)) * (0.8 + 0.2 * smooth_rand(n, 6, rng))
    legs = [(88, .06, .8), (132, .05, 1.0), (205, .04, .9), (310, .03, .75), (470, .022, .55), (690, .016, .4), (1020, .011, .25),
            (1500, .008, .14), (2300, .005, .08)]
    x = friction(dur, rng, rate, amp, legs, squeal=(395 * (1 + 0.05 * smooth_rand(n, 3, rng)), 0.16), first_slip=1.4)
    grit = minphase(rng.standard_normal(n), bp(1500, 6500)) * amp * (0.5 + 0.5 * np.abs(smooth_rand(n, 30, rng)))
    stop = norm(modal(sd.FLOOR[1:6], 0.25, tau=3e-3, rng=rng, jitter=(.03, .1, 1)))
    return lay((0, norm(x), 1.0), (0, norm(grit), 0.12), (dur - 0.03, stop, 0.4))


def blanket_pat(seed):
    """A soft pat on the throw blanket over the couch back: padded and low (a 'pff' under 900 Hz) with a little fabric."""
    rng = seeded(seed)
    m = n_(0.14)
    tt = t_(m)
    pff = minphase(rng.standard_normal(m) * env_ad(m, 0.004, rng.uniform(0.03, 0.045)), chain(bp(110, 900, 2), bump(240, 1, 5)))
    thump = np.sin(2 * np.pi * rng.uniform(95, 115) * tt) * np.exp(-tt / 0.04) * (0.5 - 0.5 * np.cos(np.pi * np.clip(tt / 0.007, 0, 1)))
    fab = minphase(rng.standard_normal(m) * env_ad(m, 0.002, 0.015), bp(2000, 6000))
    return lay((0, norm(pff), 1.0), (0, thump, 0.6), (0, norm(fab), 0.18))


def heartbeat_phone(rng, gap, body_db=0.0):
    """One 'lub-dub' (sound_design.heartbeat: the chest thumps and its clean 190-290 Hz thud), plus a body 'thock' a phone
    speaker plays: clean damped sines at 300-430 Hz (lub) and 330-470 Hz (dub) with a 7 ms raised-cosine attack, no
    noise and no clipping (VIDEO_RULES E2; production/NEW_STORY_PROMPT.md lists heartbeats among the sounds that need
    real energy above about 200 Hz). body_db sets the body against the chest layers (0 dB: the body peaks as high as
    them)."""
    x = sd.heartbeat(rng, gap)

    def soft(modes, dur):
        m = n_(dur)
        tt = t_(m)
        att = 0.5 - 0.5 * np.cos(np.pi * np.clip(tt / 0.007, 0, 1))
        return norm(sum(a * np.exp(-tt / d) * np.sin(2 * np.pi * f * tt + 0.7 * i) for i, (f, d, a) in enumerate(modes)) * att)
    body = lay((0, soft([(305, .040, 1.0), (365, .030, .6), (430, .022, .35)], 0.3), 1.0),
               (gap, soft([(335, .032, 1.0), (400, .024, .55), (470, .017, .3)], 0.25), 0.75))
    return lay((0, x / np.abs(x).max(), 1.0), (0, body, undb(body_db)))


def fridge_hum_phone(dur, upper_db=-8.0):
    """Part 1's fridge (sound_design.fridge_hum: the 60 Hz family, 120 Hz strongest, the buzz, the fan), plus what makes
    an old compressor audible on a phone speaker: its upper hum harmonics, 300-600 Hz (5th-10th, the 6th strongest),
    rattling a little with the 120 Hz buzz. Same drift as the original; deterministic."""
    rng = seeded('fridge-upper')
    x = sd.fridge_hum(dur)
    n = len(x)
    t = t_(n)
    f = 60 * (1 + 0.0008 * smooth_rand(n, 0.2, rng))
    ph = 2 * np.pi * np.cumsum(f) / SR
    up = sum(undb(g) * np.sin(k * ph + rng.uniform(0, 6.28)) for k, g in ((5, -4), (6, 0), (7, -3), (8, -5), (9, -8), (10, -10)))
    up = up * (0.8 + 0.2 * np.sin(2 * ph + 0.4)) * (1 + 0.05 * np.sin(2 * np.pi * 0.23 * t))
    return x / np.sqrt(np.mean(x ** 2)) + undb(upper_db) * up / np.sqrt(np.mean(up ** 2))


# ============================================================================ moves
def soft_whoosh(seed='beam-whoosh', dur=0.42, lo=420, hi=1500):
    """A soft, slow whoosh (the beam swinging onto the note): a band of noise rising and falling, gentle envelope."""
    rng = seeded(seed)

    def fc(t):
        p = t / dur
        return lo * (hi / lo) ** np.sin(np.pi * min(p, 1.0)) if p < 1 else lo
    x = shaped_noise(dur, rng, lambda t, f: np.exp(-0.5 * (np.log2(np.maximum(f, 20) / fc(t)) / 0.8) ** 2))
    t = t_(len(x))
    a = np.minimum(1, t / 0.012) * (0.35 + 0.65 * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5)  # it starts with the move
    return norm(x) * a * np.clip((dur - t) / 0.08, 0, 1)


def cloth_whoosh(seed='blanket-toss', dur=0.45):
    """The throw whipped off the couch arm and over its back: a cloth whoosh (noise band sweeping up and back down,
    fluttering at 18-26 Hz as the fabric flaps), then a soft 'fwump' as it lands on the couch back."""
    rng = seeded(seed)
    land = dur - 0.11

    def fc(t):
        return 300 * (1600 / 300) ** np.sin(np.pi * min(t / land, 1.0) * 0.5) if t < land else 450
    x = shaped_noise(dur, rng, lambda t, f: np.exp(-0.5 * (np.log2(np.maximum(f, 20) / fc(t)) / 0.9) ** 2))
    n = len(x)
    t = t_(n)
    flutter = 0.75 + 0.25 * np.sin(2 * np.pi * np.cumsum(18 + 8 * t / dur) / SR)
    a = np.clip(t / 0.03, 0, 1) * np.where(t < land, 0.4 + 0.6 * t / land, np.exp(-(t - land) / 0.04))
    m = n_(0.12)
    fwump = minphase(rng.standard_normal(m) * env_ad(m, 0.004, 0.03), bp(100, 800, 2))
    return lay((0, norm(x * a * flutter), 1.0), (land, norm(fwump), 0.8))


def cloth_whip(seed='phone-up'):
    """A sleeve whipping up fast (the phone snapped up to his mouth): a short, sharp swish, 1.2-8 kHz, sweeping up."""
    rng = seeded(seed)
    dur = 0.16

    def fc(t):
        return 1500 * (4800 / 1500) ** min(t / 0.07, 1.0) if t < 0.07 else 4800 * (2500 / 4800) ** ((t - 0.07) / (dur - 0.07))
    x = shaped_noise(dur, rng, lambda t, f: np.exp(-0.5 * (np.log2(np.maximum(f, 20) / fc(t)) / 0.7) ** 2), size=1024, hop=128)
    t = t_(len(x))
    a = np.clip(t / 0.004, 0, 1) * np.where(t < 0.06, 1.0, np.exp(-(t - 0.06) / 0.035))
    return norm(x * a)


# ============================================================================ comedy palette (all original)
def boing(seed='boing', dur=0.3):
    """A cartoon spring 'boing' (Brody pops back out of the coats): a twangy tone springing up most of an octave,
    wobbling (16 Hz, dying away) through a 'b-oi-ng' formant, over in 0.3 s."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    f = 185 * 2 ** (0.85 * smoothstep(t / 0.07)) * (1 + 0.09 * np.sin(2 * np.pi * 16 * t) * np.exp(-t / 0.12))
    a = np.minimum(1, t / 0.004) * np.exp(-t / 0.11) * np.clip((dur - t) / 0.04, 0, 1)
    tone = additive(f, lambda k, fk: k ** -1.1 / np.sqrt(1 + (fk / 3200) ** 2), 7000, rng)
    fc = 500 + 1300 * smoothstep(t / 0.08)
    return norm(minphase(tone * a, chain(hp(140, 2), bump(1100, 1.0, 5)))) * (0.6 + 0.4 * np.clip(fc / 1800, 0, 1))


def answering_beep(dur=0.22):
    """A tiny answering-machine 'beep': a 1 kHz tone with 4 ms raised-cosine edges out of a small speaker."""
    n = n_(dur)
    t = t_(n)
    e = (0.5 - 0.5 * np.cos(np.pi * np.clip(t / 0.004, 0, 1))) * (0.5 - 0.5 * np.cos(np.pi * np.clip((dur - t) / 0.004, 0, 1)))
    x = (np.sin(2 * np.pi * 1000 * t) + 0.06 * np.sin(2 * np.pi * 3000 * t)) * e
    return minphase(x, chain(hp(350, 2), lp(6000, 2)))


def bwip(seed):
    """A quick cartoon 'bwip' for a pointing hand: a short up-chirp (1.1 -> 3 kHz in 50 ms), mostly above the voice's
    strongest band, over in 75 ms."""
    rng = seeded(seed)
    dur = 0.075
    n = n_(dur)
    t = t_(n)
    f = 1100 * (3000 / 1100) ** smoothstep(t / 0.05) * (1 + rng.normal(0, 0.02))
    x = additive(f, lambda k, fk: [1.0, 0.22, 0.07][k - 1] if k <= 3 else 0.0, 12000, rng)
    return norm(x * np.minimum(1, t / 0.003) * np.clip((dur - t) / 0.025, 0, 1))


def boop(word_len, seed='boop'):
    """A tiny cartoon 'boop' that decorates a word (VIDEO_RULES E2): a round tone (G5, a little 2nd harmonic) that
    plinks on with the word ('b', 30 ms, let through), holds under the word (where the fast sidechain duck hides it)
    and, right after the word, drops a few semitones and dies away ('-oop')."""
    rng = seeded(seed)
    dur = word_len + 0.17
    n = n_(dur)
    t = t_(n)
    p = np.clip((t - word_len) / 0.07, 0, 1)
    f = 784 * 2 ** (-4 * smoothstep(p) / 12)
    x = additive(f, lambda k, fk: [1.0, 0.18, 0.05][k - 1] if k <= 3 else 0.0, 8000, rng)
    a = np.minimum(1, t / 0.003) * np.where(t < word_len, 0.85, np.exp(-np.maximum(t - word_len - 0.03, 0) / 0.05))
    return norm(x * a * np.clip((dur - t) / 0.02, 0, 1))


def boop_after(oop_at, seed='boop'):
    """A tiny cartoon 'boop' that decorates a word (VIDEO_RULES E2: 'its gesture comes just after the word'): a round
    tone (G5, a little 2nd harmonic). It plinks on WITH the word (the 'b', 30 ms, let through by the fast duck; this is
    the onset that sits on the picture's event), sinks to a whisper under the word (the duck hides it), and at `oop_at`
    s (when the fast duck has let go, after the word) plinks again at full level and drops 4 semitones as it dies away:
    the 'boop' itself, as loud as the 'b' and heard in the clear. Over 0.2 s after `oop_at`."""
    rng = seeded(seed)
    dur = oop_at + 0.2
    n = n_(dur)
    t = t_(n)
    p = np.clip((t - oop_at) / 0.07, 0, 1)
    f = 784 * 2 ** (-4 * smoothstep(p) / 12)
    x = additive(f, lambda k, fk: [1.0, 0.18, 0.05][k - 1] if k <= 3 else 0.0, 8000, rng)
    b = 0.8 * np.minimum(1, t / 0.003) * (0.04 + 0.96 * np.exp(-np.maximum(t - 0.03, 0) / 0.03))  # the 'b', then a whisper
    #   (-28 dB: no swell as the duck lets go before the re-plink)
    re = 0.5 - 0.5 * np.cos(np.pi * np.clip((t - oop_at) / 0.004, 0, 1))  # the re-plink: a 4 ms raised-cosine rise
    oop = np.exp(-np.maximum(t - oop_at - 0.03, 0) / 0.06)
    a = np.where(t < oop_at, b, b[min(n - 1, n_(oop_at))] + (1.0 - b[min(n - 1, n_(oop_at))]) * re) * np.where(t < oop_at, 1.0, oop)
    return norm(x * a * np.clip((dur - t) / 0.02, 0, 1))


def tiny_ding(seed='tiny-ding', dur=0.09):
    """A tiny 'ding' (an original little bell, D7), short so it is over before the next line."""
    rng = seeded(seed)
    x = modal([(2349.3, .05, 1.0), (2349.3 * 2.0, .03, .3), (2349.3 * 2.76, .02, .2), (1174.7, .04, .12)], dur, tau=1e-4, rng=rng)
    return norm(x * np.clip((dur - t_(len(x))) / 0.02, 0, 1))


def short_womp(dur=0.16, seed='womp-short'):
    """A tiny, low, sad 'womp' (as sound_design.womp, the same muted brass gesture squeezed into `dur` so it ends before
    Mom's voice)."""
    rng = seeded(seed)
    n = n_(dur)
    t = t_(n)
    k = dur / 0.34
    f = 82 + (110 - 82) * np.exp(-t / (0.1 * k))
    fc = 220 + 600 * np.exp(-((t - 0.07 * k) / (0.08 * k)) ** 2)
    return sd.brassy(f, fc, rng, 4000) * np.minimum(1, t / 0.008) * np.clip((dur - t) / (0.14 * k), 0, 1)


def string_sting(seed='finger-sting', dur=0.9):
    """A sharp string sting as the beam finds the fingers: a high, dissonant violin cluster struck hard (sfz, a 4 ms bow
    bite), sliding up a hair, dying fast, with the bow's scrape on the attack."""
    rng = seeded(seed)
    x = sd.strings([(2093.0, 1.0), (2217.5, 0.9), (2960.0, 0.7), (3136.0, 0.55)], dur, seed + '-strings', trem_hz=26,
                   gliss=lambda tt: 2 ** (0.7 * smoothstep(tt / 0.06) / 12),
                   dyn=lambda tt: np.minimum(1, tt / 0.004) * (0.8 * np.exp(-tt / 0.13) + 0.2 * np.exp(-tt / 0.5)), players=3, kmax_hz=14000)
    m = n_(0.08)
    scrape = minphase(rng.standard_normal(m) * env_ad(m, 0.002, 0.03), bp(2500, 9000))
    return lay((0, norm(x), 1.0), (0, norm(scrape), 0.4))


def low_thud(seed='b15-thud'):
    """The music's low thud on the B15 cut: a short sub drop (70 -> 36 Hz), a low drum's noise thump under 250 Hz."""
    rng = seeded(seed)
    m = n_(0.3)
    return lay((0, sub_thump(70, 36, 0.06, 0.22, 1.0, drive=1.5, attack=0.004), 1.0),
               (0, norm(minphase(rng.standard_normal(m) * env_ad(m, 0.003, 0.05), lp(250, 2))), 0.35))


# ============================================================================ music beds
def panic_stab(dur, seed='panic-stab'):
    """B10's fast panic string stab: a low-to-mid string cluster struck sfz and tremolo'd fast, falling back and then
    rising a little (2 semitones) to the next beat, where it resolves into the low drone."""
    g = lambda tt: 2 ** (2 * smoothstep((tt - 0.3) / max(dur - 0.3, 0.1)) / 12)
    d = lambda tt: np.maximum(np.exp(-tt / 0.1), 0.35 + 0.3 * smoothstep((tt - 0.3) / max(dur - 0.3, 0.1)))
    return sd.strings([(110.0, 0.8), (220.0, 1.0), (233.08, 0.9), (329.63, 0.8), (349.23, 0.75)], dur, seed, trem_hz=15, gliss=g, dyn=d)
