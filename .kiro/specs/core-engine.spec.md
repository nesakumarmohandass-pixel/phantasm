# Spec: PHANTASM Core Engine & Dual-Runtime Interpreter
**Version:** 2.0.0-kiroween  
**Status:** Active  
**Author:** Kiro Autonomous Architect  

## 1. Overview
PHANTASM resurrects iconic legacy software (1999 Winamp 2.91, 1997 Office Clippy + Pocket-Pet, 2001 Macromedia Flash Player 6 Physics) and custom VB6/Turbo Pascal/ActionScript scripts into interactive 2026 web applications, fixing historical runtime defects while running both eras in real-time lockstep.

## 2. Requirements
- **REQ-01 (Real AST Parser)**: `src/core/legacyInterpreter.ts` tokenizes and parses VB6, Turbo Pascal, ActionScript 2.0, and mathematical expressions into an AST without external compiler dependencies.
- **REQ-02 (Dual-Precision Evaluator)**: Executes parsed ASTs under authentic legacy precision modes (`float32`, `int16-trunc`, `currency-4dp`) alongside modern IEEE-754 `Float64` to measure real numerical drift.
- **REQ-03 (Winamp 1999 -> Lo-Fi Focus Studio)**: Replaces Win32 10ms `SetTimer` tempo jitter with sample-accurate Web Audio scheduling, 3-band `BiquadFilterNode` EQ, live FFT spectrum analysis, and 40Hz/10Hz focus binaural layers.
- **REQ-04 (Clippy 1997 -> Deep-Work Flow Guard)**: Inverts the infamous 1997 unsolicited interruption state machine into an anti-distraction Pomodoro sprint & habit XP companion.
- **REQ-05 (Flash 2001 -> 60fps Symplectic Arcade)**: Compares 30fps coarse Euler physics integration (Float32) against 4x sub-stepped Float64 symplectic physics in a playable side-by-side Breakout game.
- **REQ-06 (Live Parity Verification)**: `ParityTestRunner` runs live assertions against real DSP, physics, and AST modules using `performance.now()` telemetry.
