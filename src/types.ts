export interface ParityMetrics {
  stateParityPct: number;
  mathematicalDrift: number;
  legacyExecutionTimeMs: number;
  modernExecutionTimeMs: number;
  speedupRatio: number;
  anomalyDetected: boolean;
  activeDriftField?: string;
  divergenceLog?: string[];
}

export type PresetId = 'winamp-studio' | 'clippy-focus' | 'flash-physics' | 'custom-sandbox';

export interface LegacyAppPreset {
  id: PresetId;
  name: string;
  era: string;
  year: number;
  originalPlatform: string;
  originalStack: string;
  modernTargetStack: string;
  brokenProblem: string;
  modernFix: string;
  tagline: string;
  description: string;
  legacyCodeSnippet: string;
  modernCodeSnippet: string;
  specsSummary: {
    inputs: string[];
    formulas: string[];
    edgeCases: string[];
  };
}

/** 1999 Winamp <-> 2026 Lo-Fi Focus & Beat Sequencer */
export interface WinampState {
  isPlaying: boolean;
  bpm: number;
  trackIndex: number;
  eqBass: number;      // -12 to +12 dB
  eqMid: number;       // -12 to +12 dB
  eqTreble: number;    // -12 to +12 dB
  focusHz: 0 | 40 | 10; // Off | 40Hz Gamma Focus | 10Hz Alpha Calm
  reverbMix: number;   // 0 to 100%
  steps: boolean[][];  // 3 tracks (Kick, Snare, Hat/Chord) x 8 steps
}

/** 1997 Clippy <-> 2026 Deep-Work Pomodoro & Task Guard */
export interface ClippyState {
  mode: 'focus' | 'break' | 'idle';
  minutesLeft: number;
  secondsLeft: number;
  isRunning: boolean;
  focusDurationMins: number;
  completedSprints: number;
  xp: number;
  petEnergy: number;   // 0 - 100
  blockInterruptions: boolean;
  tasks: Array<{ id: string; text: string; done: boolean }>;
  lastEvent: string;
}

/** 2001 Flash Physics <-> 2026 60FPS Kinetic Break Arcade */
export interface FlashPhysicsState {
  gravity: number;
  launchSpeed: number;
  restitution: number;
  isPlaying: boolean;
  legacyTimestepMs: number; // Coarse 33ms (30fps) vs Modern 16.6ms sub-stepped
  score: number;
  bricksRemaining: number;
  legacyDriftPx: number;
  ballX: number;
  ballY: number;
}

/** Real AST-parsed Custom Legacy Sandbox */
export interface CustomProgram {
  filename: string;
  dialect: 'Visual Basic 6' | 'Turbo Pascal' | 'ActionScript 2.0' | 'Legacy Expression';
  rawSource: string;
  generatedTypeScript: string;
  variables: Array<{ name: string; defaultValue: number }>;
  outputs: Array<{ name: string; expression: string }>;
  parseWarnings: string[];
  legacyPrecisionMode: 'float32' | 'int16-trunc' | 'currency-4dp';
}
