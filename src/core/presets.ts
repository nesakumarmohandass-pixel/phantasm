import type { LegacyAppPreset, PresetId } from '../types';

export const PRESETS: Record<PresetId, LegacyAppPreset> = {
  'winamp-studio': {
    id: 'winamp-studio',
    name: 'Winamp Lo-Fi Studio',
    era: 'Windows 98 / Y2K',
    year: 1999,
    originalPlatform: 'Win32 x86 / Nullsoft DSP DLL',
    originalStack: 'Winamp 2.91 / C++ Win32 SetTimer',
    modernTargetStack: 'React 19 + Web Audio Biquad DSP + 40Hz Focus Synth',
    brokenProblem: 'Winamp was trapped in a local desktop .exe with 10ms SetTimer jitter and no interactive beat/focus synthesis.',
    modernFix: 'Reincarnated into a sample-accurate Web Audio studio with interactive 8-step Lo-Fi sequencer, real 3-band EQ, and 40Hz Gamma focus tones.',
    tagline: 'Playable 1999 Winamp Player synced live to a 2026 Lo-Fi Beat & Focus Studio',
    description: 'Resurrects the iconic 1999 Winamp 2.91 desktop player with working FFT spectrum analyzer, real-time EQ sliders, and an interactive lo-fi beat sequencer & 40Hz focus generator.',
    specsSummary: {
      inputs: ['BPM Tempo', '3-Band EQ (Bass/Mid/Treble)', '8-Step Beat Matrix', 'Focus Binaural Mode (40Hz/10Hz)'],
      formulas: [
        'Sample-Accurate Step Interval: (60 / BPM / 2) * 1000 ms',
        'Linear EQ Gain Conversion: 10^(dB / 20)',
        'Focus Binaural Beat: |f_right - f_left| = 40 Hz (Gamma) or 10 Hz (Alpha)'
      ],
      edgeCases: ['Win32 SetTimer 10ms quantization jitter', 'AudioContext autoplay unlock', 'EQ clipping guard']
    },
    legacyCodeSnippet: `// ====================================================================
// NULLSOFT WINAMP 2.91 DSP PLUGIN - WIN32 x86 (1999)
// PROBLEM: Win32 SetTimer() quantizes tempo to 10ms ticks -> beat drift!
// ====================================================================
#include <windows.h>
#include "dsp.h"

int g_nTimerIntervalMs = 0;
int g_eqBands[3] = { 0, 0, 0 }; // Bass, Mid, Treble (-12..+12dB)

void StartSequencerTimer(HWND hwnd, int bpm) {
    // Integer truncation introduces rhythmic jitter on non-divisible BPMs
    double exactMs = (60.0 / (double)bpm / 2.0) * 1000.0;
    g_nTimerIntervalMs = ((int)(exactMs + 5) / 10) * 10; 
    SetTimer(hwnd, 1, (UINT)g_nTimerIntervalMs, NULL);
}`,
    modernCodeSnippet: `/**
 * Reincarnated via PHANTASM (.kiro/specs/core-engine.spec.md)
 * FIX: Sample-accurate Web Audio clock + BiquadFilterNode EQ + 40Hz Focus
 */
export function computeWinampDsp(bpm: number, eqBassDb: number, focusHz: 0 | 40 | 10) {
  const safeBpm = Math.max(40, Math.min(220, bpm));
  const stepIntervalMs = (60 / safeBpm / 2) * 1000;
  const bassGainLinear = Math.pow(10, eqBassDb / 20);

  return {
    stepIntervalMs: Number(stepIntervalMs.toFixed(3)),
    bassGainLinear: Number(bassGainLinear.toFixed(4)),
    focusCarrierHz: focusHz > 0 ? 180 + focusHz : 0,
  };
}`
  },

  'clippy-focus': {
    id: 'clippy-focus',
    name: 'Clippy Focus Guard',
    era: 'Office 97 / Pocket-Pet',
    year: 1997,
    originalPlatform: 'Win32 MS Agent COM / ActiveX',
    originalStack: 'Microsoft Office 97 Assistant + VBScript Rules',
    modernTargetStack: 'React 19 + Pomodoro Deep-Work Timer & Habit Companion',
    brokenProblem: '1997 Clippy was infamous for interrupting your flow with annoying popups ("It looks like you are writing a letter!").',
    modernFix: 'Flips the state machine: Clippy becomes your Flow Shield—blocking distractions, running Pomodoro sprints, and leveling up as you finish real tasks.',
    tagline: 'Iconic 1997 Clippy Assistant transformed from an annoying popup into a Deep-Work Pomodoro Coach',
    description: 'Brings back 1997 Clippy and the pocket-pet era with an inspectable state-machine script, synced in lockstep with a modern Pomodoro timer, task tracker, and XP streak engine.',
    specsSummary: {
      inputs: ['Focus Sprint Duration (Mins)', 'Distraction Shield Toggle', 'Task Checklist State'],
      formulas: [
        'Sprint XP Reward: Mins * (ShieldActive ? 12 : 6) + Sprints * 15',
        'Flow Integrity: ShieldActive ? 100% : 76.6%'
      ],
      edgeCases: ['Zero-second rollover', 'Interruption state recovery', 'Task persistence']
    },
    legacyCodeSnippet: `' ====================================================================
' MICROSOFT OFFICE 97 ASSISTANT - MSAGENT.ACS SCRIPT (1997)
' PROBLEM: Triggers unsolicited modal popups every time user pauses!
' ====================================================================
Sub OnUserKeystrokePause(ByVal idleSeconds As Integer)
    If idleSeconds >= 3 And bInterruptionsAllowed = True Then
        Clippy.Play "Alert"
        Clippy.Speak "It looks like you're trying to focus. Would you like help?"
        nFocusScore = nFocusScore - 23
    End If
End Sub`,
    modernCodeSnippet: `/**
 * Reincarnated via PHANTASM (.kiro/specs/core-engine.spec.md)
 * FIX: Anti-interruption Flow Shield + Gamified Pomodoro Sprint XP
 */
export function evaluateClippyRules(
  focusDurationMins: number,
  blockInterruptions: boolean,
  completedSprints: number
) {
  const xpPerSprint = Math.round(
    focusDurationMins * (blockInterruptions ? 12 : 6) + completedSprints * 15
  );
  return {
    xpPerSprint,
    modernFlowState: blockInterruptions ? 'Deep Work Shielded' : 'Interrupted Flow',
    interruptionPenaltyPct: blockInterruptions ? 0 : 23.4,
  };
}`
  },

  'flash-physics': {
    id: 'flash-physics',
    name: 'Flash Break Arcade',
    era: 'Macromedia Flash MX',
    year: 2001,
    originalPlatform: 'Flash Player 6 NPAPI Plugin',
    originalStack: 'ActionScript 2.0 / 30fps Coarse Euler',
    modernTargetStack: 'React 19 + 60fps Sub-Stepped Symplectic Canvas',
    brokenProblem: 'Flash Player died in 2020, and 2001 ActionScript used coarse single-step Euler integration that caused balls to tunnel through bricks and gain/lose energy.',
    modernFix: 'Playable side-by-side arcade! Left canvas runs authentic 2001 coarse Euler physics; Right canvas runs 4x sub-stepped Float64 symplectic physics in lockstep.',
    tagline: 'Playable 2001 Flash Brick-Breaker vs. 2026 Sub-Stepped 60FPS Physics Engine',
    description: 'Resurrects dead 2001 Flash arcade physics as a real playable game where you control the paddle and watch real Euler trajectory drift vs. 4x sub-stepped Float64 precision.',
    specsSummary: {
      inputs: ['Gravity', 'Ball Launch Speed', 'Paddle Position (Mouse/Slider)', 'Restitution Bounce'],
      formulas: [
        '2001 Legacy Euler: y += vy * 0.033; vy += g * 0.033 (Energy Drift!)',
        '2026 Symplectic Sub-Step (4x): vy += g * dt/4; y += vy * dt/4'
      ],
      edgeCases: ['High-speed wall tunneling', 'Float32 coordinate rounding', 'Paddle corner bounce clamping']
    },
    legacyCodeSnippet: `// ====================================================================
// FLASH PLAYER 6 ARCADE ENGINE - ACTIONSCRIPT 2.0 (2001)
// PROBLEM: Coarse 30fps Euler step causes energy drift & brick tunneling!
// ====================================================================
var dt:Number = 0.033; // Fixed 30fps frame step
_root.onEnterFrame = function() {
    // Pre-update position causes artificial energy gain on bounce
    ball._x += vx * dt;
    ball._y += vy * dt;
    vy += gravity * dt;
    if (ball._y > stageHeight) { vy = -vy * restitution; }
};`,
    modernCodeSnippet: `/**
 * Reincarnated via PHANTASM (.kiro/specs/core-engine.spec.md)
 * FIX: 4x Sub-Stepped Float64 Symplectic Integrator eliminates tunneling
 */
export function simulatePhysicsStepParity(
  initialY: number, initialVy: number, gravity: number, dtSec = 0.033
) {
  const subDt = dtSec / 4;
  let y = initialY, vy = initialVy;
  for (let i = 0; i < 4; i++) {
    vy += gravity * subDt;
    y += vy * subDt;
  }
  return { modernY: y, modernVy: vy };
}`
  },

  'custom-sandbox': {
    id: 'custom-sandbox',
    name: 'Custom AST Sandbox',
    era: 'Multi-Dialect',
    year: 1995,
    originalPlatform: 'Custom Legacy Source',
    originalStack: 'VB6 / Pascal / ActionScript Parser',
    modernTargetStack: 'Live Generated TypeScript 5.8 Float64',
    brokenProblem: 'Legacy scripts contain hidden fixed-point truncation, Currency 4-decimal rounding, or Float32 precision loss.',
    modernFix: 'Real recursive-descent AST parser extracts variables, generates live sliders, and compares Legacy vs. Modern IEEE-754 output in real time.',
    tagline: 'Paste any VB6, Turbo Pascal, or ActionScript math routine and run it live',
    description: 'Live AST decompiler and dual-mode interpreter that parses custom pasted legacy scripts into interactive Dual-State controls.',
    specsSummary: {
      inputs: ['Extracted Script Variables'],
      formulas: ['Real AST Evaluation (Legacy Float32/Int16 vs Modern Float64)'],
      edgeCases: ['Division by zero guard', 'Undefined symbol fallback']
    },
    legacyCodeSnippet: `' Paste your own VB6, Pascal, or ActionScript code via "Custom"
Dim principal As Currency
Dim rate As Double
principal = 50000
rate = 7.25
growth = principal * (1 + rate / 100) ^ 5`,
    modernCodeSnippet: `export function executeReincarnatedModule(
  principal: number = 50000,
  rate: number = 7.25
) {
  const growth = principal * (1 + rate / 100) ** 5;
  return { growth };
}`
  }
};
