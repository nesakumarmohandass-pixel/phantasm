# PHANTASM: Resurrecting Iconic Software for Today's Generation

[![Kiroween 2026](https://img.shields.io/badge/Kiroween_2026-Devpost_Hackathon-orange.svg)](https://kiroween.devpost.com)
[![Kiro Specs](https://img.shields.io/badge/Kiro_Specs-Spec--Driven_Development-purple.svg)](./.kiro/specs/)
[![Zero-Divergence](https://img.shields.io/badge/Parity_Sentinel-Live_AST_Engine-emerald.svg)](./.kiro/steering/parity-verification.md)

> **Bring back iconic dead software, fix what was broken about it, and make it genuinely fun and useful today.**  
> *Tracks: Resurrection | Frankenstein | Best Startup Project*

---

## What PHANTASM Brings Back (& Fixes)

1. **1999 Winamp 2.91 ➔ 2026 Spatial Lo-Fi Focus & Beat Studio**
   * *What was broken:* Winamp was trapped in a desktop `.exe` with Win32 `10ms SetTimer` tempo jitter and static playback.
   * *2026 Fix:* Playable 3x8 Lo-Fi beat sequencer, real Web Audio `BiquadFilterNode` 3-band EQ, live 16-bar FFT spectrum visualizer, and 40Hz Gamma / 10Hz Alpha focus binaural tones running in lockstep.
2. **1997 Microsoft Clippy & Pocket-Pet ➔ Deep-Work Pomodoro & Habit Guard**
   * *What was broken:* Clippy was infamous for interrupting your flow with annoying popups.
   * *2026 Fix:* Reverses Clippy's state machine into a distraction-blocking Flow Shield with a real Pomodoro countdown timer, interactive task checklist, and XP leveling.
3. **2001 Macromedia Flash Player 6 ➔ 60fps Symplectic Break Arcade**
   * *What was broken:* Flash died in 2020, and 2001 ActionScript coarse 30fps Euler integration caused ball energy drift and wall tunneling.
   * *2026 Fix:* A real playable Brick-Breaker running on two independent physics engines simultaneously (2001 Float32 Euler on the left vs. 2026 4x sub-stepped Float64 Symplectic on the right).
4. **Real Custom Legacy AST Sandbox (`Paste Code`)**
   * Paste any VB6, Turbo Pascal, or ActionScript math routine (or 1-click load included samples). A real recursive-descent AST parser (`src/core/legacyInterpreter.ts`) extracts variables, generates TypeScript, and executes both Legacy precision (`Float32`, `Currency 4-dp`, `Int16`) and Modern `Float64` side-by-side.

---

## Live Verification & `.kiro/` Specs

* **In-Browser Verification Suite:** Executes 8 live assertions (`TC-01` to `TC-08`) against the real DSP, Physics, State Machine, and AST interpreter modules.
* **`.kiro/` Directory:**
  * [`.kiro/specs/core-engine.spec.md`](./.kiro/specs/core-engine.spec.md)
  * [`.kiro/specs/legacy-ingestion.spec.md`](./.kiro/specs/legacy-ingestion.spec.md)
  * [`.kiro/specs/lockstep-mirror.spec.md`](./.kiro/specs/lockstep-mirror.spec.md)
  * [`.kiro/steering/system-rules.md`](./.kiro/steering/system-rules.md)
  * [`.kiro/steering/parity-verification.md`](./.kiro/steering/parity-verification.md)
  * [`.kiro/hooks/on-drift-detected.json`](./.kiro/hooks/on-drift-detected.json)

---

## Local Development

```bash
npm install
npm run dev
```

Build for production:
```bash
npm run build
```
