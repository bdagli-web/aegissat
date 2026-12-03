import os
import numpy as np
from scipy.io.wavfile import write
from scipy.signal import hilbert

os.makedirs("scratch/aegissat_video", exist_ok=True)

sr = 48000
dur = 12.0
t = np.arange(int(sr * dur)) / sr

# Gunesh Dili 53-TET Prime Harmony (f0 = 110 Hz)
primes = np.array([2, 3, 5, 7, 11, 13, 17, 19])
f0 = 110.0
k = np.round(53 * np.log2(primes / 2.0))
freqs = f0 * (2.0 ** (k / 53.0))
zeros = np.array([14.134725, 21.022040, 25.010858])

# ADCS Detumbling stereo pan: wide tumble in 0-3s, damped lock-in 3-6.5s, centered orbital glide 6.5-12s
pan = np.zeros_like(t)
m_tumble = t < 3.0
pan[m_tumble] = 0.85 * np.sin(2 * np.pi * 1.4 * t[m_tumble])
m_damp = (t >= 3.0) & (t < 6.5)
tau_d = t[m_damp] - 3.0
pan[m_damp] = 0.85 * np.exp(-0.95 * tau_d) * np.sin(2 * np.pi * 2.2 * tau_d)

left = np.zeros_like(t)
right = np.zeros_like(t)

for i, f in enumerate(freqs):
    # Warm orbital pad + subtle FM shimmer
    osc = np.sin(2 * np.pi * f * t + 0.12 * np.sin(2 * np.pi * 0.4 * t))
    z1 = zeros[i % 3] / 11.0
    z2 = zeros[(i + 1) % 3] / 11.0
    beat = np.sin(2 * np.pi * z1 * t) + np.sin(2 * np.pi * z2 * t)
    env = np.clip(np.abs(hilbert(beat)) / 2.0, 0.0, 1.0)
    # Deepen bass in 6.5-12s for Mars Trajectory phase
    boost = 1.25 if i <= 2 else 1.0
    sig = boost * osc * (0.14 + 0.86 * (env ** 1.3))
    local_pan = np.clip(pan + 0.18 * np.sin(2 * np.pi * 0.25 * t + i), -1.0, 1.0)
    left += sig * np.sqrt(0.5 * (1.0 - local_pan))
    right += sig * np.sqrt(0.5 * (1.0 + local_pan))

# Mechanical Exploded-View transition whoosh/chime at t = 3.0s
m_exp = (t >= 3.0) & (t < 3.6)
tau_e = t[m_exp] - 3.0
exp_tone = 0.40 * np.sin(2 * np.pi * (freqs[1] * 2.0) * tau_e) * np.exp(-tau_e * 5.5)
left[m_exp] += exp_tone
right[m_exp] += exp_tone

# Mars Transfer Orbit transition chord at t = 6.5s
m_orb = t >= 6.5
tau_o = t[m_orb] - 6.5
orb_chord = (
    0.35 * np.sin(2 * np.pi * freqs[0] * 2.0 * tau_o) +
    0.28 * np.sin(2 * np.pi * freqs[1] * 2.0 * tau_o) +
    0.22 * np.sin(2 * np.pi * freqs[2] * 2.0 * tau_o)
) * np.exp(-tau_o * 0.65)
left[m_orb] += orb_chord
right[m_orb] += orb_chord

# 24-Byte / CML 4 Lock-in chime at t = 9.5s
m_lock = t >= 9.5
tau_l = t[m_lock] - 9.5
lock_chime = (
    0.35 * np.sin(2 * np.pi * freqs[3] * 2.0 * tau_l) +
    0.25 * np.sin(2 * np.pi * freqs[4] * 2.0 * tau_l)
) * np.exp(-tau_l * 1.8)
left[m_lock] += lock_chime
right[m_lock] += lock_chime

stereo = np.vstack([left, right]).T
fade_in = np.linspace(0.0, 1.0, int(0.3 * sr))[:, None]
fade_out = np.linspace(1.0, 0.0, int(0.6 * sr))[:, None]
stereo[:len(fade_in)] *= fade_in
stereo[-len(fade_out):] *= fade_out
stereo *= 0.88 / np.max(np.abs(stereo))

out_wav = "scratch/aegissat_video/aegissat_53tet_audio.wav"
write(out_wav, sr, (stereo * 32767).astype(np.int16))
print(f"Generated 53-TET AegisSat audio: {out_wav} ({dur}s, {sr}Hz)")
