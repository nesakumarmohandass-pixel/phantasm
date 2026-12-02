import { describe, it, expect } from 'vitest';
import {
  computeWinampDsp,
  evaluateClippyRules,
  simulatePhysicsStepParity,
} from '../calculations';
import {
  parseLegacyProgram,
  runCustomProgramComparison,
  inspectProgramAst,
  parseExpression,
  evaluateAst,
} from '../legacyInterpreter';

describe('PHANTASM Legacy AST Interpreter', () => {
  it('parses and evaluates Turbo Pascal assignments accurately', () => {
    const prog = parseLegacyProgram(
      `PROGRAM Kinetic;\nVAR mass, velocity: Real;\nBEGIN\n  mass := 12;\n  velocity := 25;\n  joules := 0.5 * mass * (velocity ^ 2);\nEND.`,
      'KineticEnergy.pas'
    );
    expect(prog.dialect).toBe('Turbo Pascal');
    expect(prog.variables.map((v) => v.name)).toEqual(['mass', 'velocity']);

    const cmp = runCustomProgramComparison(prog, { mass: 12, velocity: 25 }, false);
    expect(cmp.modernOutputs.joules).toBe(3750);
    expect(cmp.maxDriftPct).toBe(0);
  });

  it('supports VB6 IF/THEN/ELSE conditionals and generates valid JS/TS ternary', () => {
    const prog = parseLegacyProgram(
      `Dim spend As Currency\nspend = 650\nIF spend >= 500 THEN discount = spend * 0.15 ELSE discount = spend * 0.05\nnetTotal = spend - discount`,
      'DiscountTier.bas'
    );
    expect(prog.dialect).toBe('Visual Basic 6');
    expect(prog.legacyPrecisionMode).toBe('currency-4dp');

    const high = runCustomProgramComparison(prog, { spend: 650 }, false);
    expect(high.modernOutputs.discount).toBeCloseTo(97.5, 4);
    expect(high.modernOutputs.netTotal).toBeCloseTo(552.5, 4);

    const low = runCustomProgramComparison(prog, { spend: 200 }, false);
    expect(low.modernOutputs.discount).toBeCloseTo(10, 4);
    expect(low.modernOutputs.netTotal).toBeCloseTo(190, 4);
  });

  it('detects real Int16 truncation drift vs Float64', () => {
    const prog = parseLegacyProgram('PROGRAM Demo\nVAR a: Integer\nres := 10 / 3', 'int.pas');
    const cmp = runCustomProgramComparison(prog, {}, false);
    expect(cmp.legacyOutputs.res).toBe(3);
    expect(cmp.modernOutputs.res).toBeCloseTo(3.333333, 4);
    expect(cmp.diffs[0].absDrift).toBeGreaterThan(0.3);
  });

  it('guards against division by zero and inspects AST node counts', () => {
    const ast = parseExpression('100 / 0');
    expect(evaluateAst(ast, {}, 'float64')).toBe(0);

    const report = inspectProgramAst('x = 10\ny = Sqrt(x^2 + 144)', 'Sample.bas');
    expect(report.tokenCount).toBeGreaterThan(5);
    expect(report.astNodeCount).toBeGreaterThan(3);
  });
});

describe('PHANTASM Classic App Engines', () => {
  it('computes Winamp DSP timing and detects Win32 SetTimer 10ms jitter', () => {
    const dsp = computeWinampDsp(92, 6, 40);
    expect(dsp.stepIntervalMs).toBeCloseTo(326.087, 2);
    expect(dsp.legacyIntegerStepMs).toBe(330);
    expect(dsp.stepTimingDriftMs).toBeCloseTo(3.913, 2);
    expect(dsp.focusCarrierHz).toBe(220);
  });

  it('evaluates Clippy Flow Shield vs 1997 interruption penalty', () => {
    const shielded = evaluateClippyRules(25, true, 2);
    expect(shielded.xpPerSprint).toBe(330);
    expect(shielded.interruptionPenaltyPct).toBe(0);

    const unpatched = evaluateClippyRules(25, false, 0);
    expect(unpatched.interruptionPenaltyPct).toBe(23.4);
  });

  it('verifies 4x sub-stepped symplectic physics against analytic kinematics', () => {
    const phys = simulatePhysicsStepParity(120, -200, 100, 0.033);
    const analytic = 120 + -200 * 0.033 + 0.5 * 100 * 0.033 * 0.033;
    expect(phys.modernY).toBeCloseTo(analytic, 2);
    expect(phys.energyDriftPct).toBeGreaterThan(0);
  });
});
