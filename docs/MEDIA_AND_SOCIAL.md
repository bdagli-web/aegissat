# AegisSat — Media & Launch Archive

This document archives the official launch posts, demo video, and reproducible media generation scripts for **AegisSat** (*NASA Space Apps Challenge 2026 — Space Mission Design Game*).

---

## Official Launch Posts

- **X (Twitter):** [https://x.com/pCwOrM/status/2128187475658981847](https://x.com/pCwOrM/status/2128187475658981847)
- **LinkedIn (ITouch Systems):** [https://www.linkedin.com/posts/itouchsys_nasaspaceapps-spaceapps2026-cubesat-activity-7533954513226027008-AwrT](https://www.linkedin.com/posts/itouchsys_nasaspaceapps-spaceapps2026-cubesat-activity-7533954513226027008-AwrT)

---

## Demo Video & Reproducible Pipeline

- **Video Asset:** [`assets/aegissat_3d_demo.mp4`](../assets/aegissat_3d_demo.mp4) (`1280×720`, `30 fps`, `12.0 s`, `H.264 + AAC 48 kHz Stereo`)
- **Cutaway Illustration:** [`assets/cubesat_1u_chassis_render.jpg`](../assets/cubesat_1u_chassis_render.jpg) *(SI-generated studio render of the AA7075-T6 + CFRP + Rigid 10K Ceramic 1U chassis)*
- **Audio Synthesis Script:** [`scripts/media/make_audio.py`](../scripts/media/make_audio.py) — Generates a 53-TET prime-harmonic & Riemann-zero Hilbert sonification whose stereo field narrows into lock as the Negative Schwarzian ADCS detumbles the spacecraft.
- **Video Renderer Script:** [`scripts/media/build_showreel.py`](../scripts/media/build_showreel.py) — Renders the 4-Act HTML5/Canvas2D showreel (Tri-Hybrid Chassis & FEA, KÜPSAT-01 25.64 km Flight Replay, 24-Byte 0-SRAM SEU Shield & ADCS Damping, and Live Simulator + Mission Patch Finale) via Playwright and muxes with FFmpeg.
