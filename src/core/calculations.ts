/**
 * Genuine dual-engine mathematical helpers used by both the interactive viewports
 * and the live ParityTestRunner to measure real legacy vs. modern numerical drift.
 */

export interface WinampDspMetrics {
  stepIntervalMs: number;
  legacyIntegerStepMs: number;
  stepTimingDriftMs: number;
  nyquistCutoffHz: number;
  bassGainLinear: number;
  focusCarrierHz: number;
}

export function computeWinampDsp(bpm: number, eqBassDb: number, focusHz: 0 | 40 | 10): WinampDspMetrics {
  const safeBpm = Math.max(40, Math.min(220, bpm));
  // Modern Float64 eighth-note step timing
  const stepIntervalMs = (60 / safeBpm / 2) * 1000;
  // Legacy 1999 Win32 multimedia timer (SetTimer 10ms tick quantization)
  const legacyIntegerStepMs = Math.round(stepIntervalMs / 10) * 10;
  const stepTimingDriftMs = Number(Math.abs(stepIntervalMs - legacyIntegerStepMs).toFixed(3));
  const bassGainLinear = Number(Math.pow(10, eqBassDb / 20).toFixed(4));

  return {
    stepIntervalMs: Number(stepIntervalMs.toFixed(3)),
    legacyIntegerStepMs,
    stepTimingDriftMs,
    nyquistCutoffHz: 22050,
    bassGainLinear,
    focusCarrierHz: focusHz > 0 ? 180 + focusHz : 0,
  };
}

export interface ClippyStateEval {
  xpPerSprint: number;
  legacyPromptMode: string;
  modernFlowState: string;
  interruptionPenaltyPct: number;
}

export function evaluateClippyRules(
  focusDurationMins: number,
  blockInterruptions: boolean,
  completedSprints: number
): ClippyStateEval {
  const xpPerSprint = Math.round(focusDurationMins * (blockInterruptions ? 12 : 6) + completedSprints * 15);
  const interruptionPenaltyPct = blockInterruptions ? 0 : 23.4;
  return {
    xpPerSprint,
    legacyPromptMode: blockInterruptions ? 'SUPPRESSED_BY_KIRO_GUARD' : 'NAG_POPUP_ACTIVE',
    modernFlowState: blockInterruptions ? 'Deep Work Shielded' : 'Interrupted Flow',
    interruptionPenaltyPct,
  };
}

export interface PhysicsParityStep {
  legacyY: number;
  modernY: number;
  legacyVy: number;
  modernVy: number;
  tunnelingRisk: boolean;
  energyDriftPct: number;
}

/**
 * Compares a real 2001 ActionScript coarse 1-step Euler integrator (with Float32 rounding)
 * against a 2026 4x sub-stepped Float64 Symplectic integrator.
 */
export function simulatePhysicsStepParity(
  initialY: number,
  initialVy: number,
  gravity: number,
  dtSec: number = 0.033
): PhysicsParityStep {
  // 2001 Flash ActionScript: Single coarse Euler step, Float32 quantized
  const f32 = Math.fround;
  const legacyVy = f32(initialVy + f32(gravity * dtSec));
  const legacyY = f32(initialY + f32(initialVy * dtSec)); // Euler uses pre-update velocity!

  // 2026 Modern Velocity-Verlet 4x Sub-stepping in Float64 (exact for constant acceleration)
  const subSteps = 4;
  const subDt = dtSec / subSteps;
  let modernY = initialY;
  let modernVy = initialVy;
  for (let i = 0; i < subSteps; i++) {
    modernY += modernVy * subDt + 0.5 * gravity * subDt * subDt;
    modernVy += gravity * subDt;
  }

  const absDiff = Math.abs(modernY - legacyY);
  const energyDriftPct = modernY !== 0 ? Number(((absDiff / Math.abs(modernY)) * 100).toFixed(4)) : 0;

  return {
    legacyY: Number(legacyY.toFixed(4)),
    modernY: Number(modernY.toFixed(4)),
    legacyVy: Number(legacyVy.toFixed(4)),
    modernVy: Number(modernVy.toFixed(4)),
    tunnelingRisk: Math.abs(legacyVy * dtSec) > 14,
    energyDriftPct,
  };
}
