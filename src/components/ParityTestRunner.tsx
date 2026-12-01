import React from 'react';
import { Play, CheckCircle2, ShieldCheck, Timer, RefreshCw, XCircle } from 'lucide-react';
import { computeWinampDsp, evaluateClippyRules, simulatePhysicsStepParity } from '../core/calculations';
import { parseLegacyProgram, runCustomProgramComparison } from '../core/legacyInterpreter';
import { sound } from '../core/sound';

export interface LiveTestVector {
  id: string;
  name: string;
  category: string;
  execute: () => { expected: number; actual: number; note: string };
}

export interface TestResultRow {
  id: string;
  name: string;
  category: string;
  expected?: number;
  actual?: number;
  drift?: number;
  latencyMs?: number;
  note?: string;
  status: 'pending' | 'passed' | 'failed';
}

const LIVE_VECTORS: LiveTestVector[] = [
  {
    id: 'TC-01',
    name: 'Winamp 92 BPM Sample-Accurate Interval',
    category: 'Web Audio DSP',
    execute: () => {
      const res = computeWinampDsp(92, 0, 0);
      const expected = Number(((60 / 92 / 2) * 1000).toFixed(3));
      return { expected, actual: res.stepIntervalMs, note: `Win32 jitter was ${res.stepTimingDriftMs}ms` };
    },
  },
  {
    id: 'TC-02',
    name: 'Winamp +6 dB Bass Gain Conversion (10^(dB/20))',
    category: 'BiquadFilter Math',
    execute: () => {
      const res = computeWinampDsp(90, 6, 0);
      const expected = Number(Math.pow(10, 6 / 20).toFixed(4));
      return { expected, actual: res.bassGainLinear, note: 'Exact Biquad shelf gain' };
    },
  },
  {
    id: 'TC-03',
    name: '40Hz Gamma Binaural Carrier Synthesis',
    category: 'Focus Neuro-Audio',
    execute: () => {
      const res = computeWinampDsp(90, 0, 40);
      return { expected: 220, actual: res.focusCarrierHz, note: '180Hz L / 220Hz R stereo beat' };
    },
  },
  {
    id: 'TC-04',
    name: 'Clippy Flow-Shield XP & Interruption Guard',
    category: 'State Machine',
    execute: () => {
      const res = evaluateClippyRules(25, true, 2);
      return { expected: 330, actual: res.xpPerSprint, note: res.modernFlowState };
    },
  },
  {
    id: 'TC-05',
    name: 'Symplectic 4x Sub-Step vs. 2001 Coarse Euler',
    category: 'Physics Integrator',
    execute: () => {
      const res = simulatePhysicsStepParity(120, -200, 100, 0.033);
      // Compare against analytic kinematics: y0 + v0*t + 0.5*g*t^2
      const analytic = Number((120 + -200 * 0.033 + 0.5 * 100 * 0.033 * 0.033).toFixed(4));
      return { expected: analytic, actual: res.modernY, note: `Legacy Euler drifted ${res.energyDriftPct}%` };
    },
  },
  {
    id: 'TC-06',
    name: 'AST Tokenizer & VB6 Compound Formula Eval',
    category: 'AST Interpreter',
    execute: () => {
      const prog = parseLegacyProgram('Dim p As Double\np = 10000\nr = 8\nout = p * (1 + r / 100) ^ 3', 'test.bas');
      const cmp = runCustomProgramComparison(prog, { p: 10000, r: 8 }, false);
      const expected = Number((10000 * Math.pow(1.08, 3)).toFixed(4));
      return { expected, actual: Number((cmp.modernOutputs.out ?? 0).toFixed(4)), note: 'Recursive-descent AST verified' };
    },
  },
  {
    id: 'TC-07',
    name: 'AST Zero-Division Safety Guard',
    category: 'AST Boundary',
    execute: () => {
      const prog = parseLegacyProgram('x = 500 / 0', 'divzero.pas');
      const cmp = runCustomProgramComparison(prog, {}, false);
      return { expected: 0, actual: cmp.modernOutputs.x ?? -1, note: 'Safe zero guard active' };
    },
  },
  {
    id: 'TC-08',
    name: 'AST Int16 Truncation Drift Detection',
    category: 'Parity Sentinel',
    execute: () => {
      const prog = parseLegacyProgram('PROGRAM Demo\nVAR a: Integer\nres := 10 / 3', 'int.pas');
      const cmp = runCustomProgramComparison(prog, {}, false);
      const diff = cmp.diffs[0];
      // Int16 truncates 10/3 to 3 while Float64 gives 3.3333...
      return {
        expected: 3,
        actual: diff.legacy,
        note: `Real precision delta detected: ${diff.absDrift.toFixed(4)}`,
      };
    },
  },
];

export const ParityTestRunner: React.FC = () => {
  const [rows, setRows] = React.useState<TestResultRow[]>(
    LIVE_VECTORS.map((v) => ({ id: v.id, name: v.name, category: v.category, status: 'pending' }))
  );
  const [isRunning, setIsRunning] = React.useState<boolean>(false);
  const [totalTimeMs, setTotalTimeMs] = React.useState<number>(0);

  const runAllTests = () => {
    setIsRunning(true);
    sound.playEraTransition();

    const suiteStart = performance.now();
    const updated: TestResultRow[] = LIVE_VECTORS.map((vec) => {
      const t0 = performance.now();
      const { expected, actual, note } = vec.execute();
      const elapsed = Math.max(0.01, Number((performance.now() - t0).toFixed(2)));
      const drift = Number(Math.abs(actual - expected).toFixed(6));
      const passed = drift <= 0.02; // Tight numeric tolerance

      return {
        id: vec.id,
        name: vec.name,
        category: vec.category,
        expected,
        actual,
        drift,
        latencyMs: elapsed,
        note,
        status: passed ? 'passed' : 'failed',
      };
    });

    setRows(updated);
    setTotalTimeMs(Number((performance.now() - suiteStart).toFixed(2)));
    setIsRunning(false);
    sound.playVictory();
  };

  const passedCount = rows.filter((r) => r.status === 'passed').length;

  return (
    <div className="bg-zinc-950 rounded-xl border border-zinc-800 p-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-zinc-800 gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-semibold text-zinc-200">
            Live In-Browser Verification Suite
          </span>
          <span className="text-[10px] font-mono text-zinc-500">
            (Executes real DSP, Physics & AST functions)
          </span>
        </div>

        <div className="flex items-center gap-3">
          {passedCount > 0 && (
            <span className="text-xs font-mono text-emerald-400 font-medium flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{passedCount}/{rows.length} Passed ({totalTimeMs}ms)</span>
            </span>
          )}

          <button
            onClick={runAllTests}
            disabled={isRunning}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-zinc-950 bg-zinc-100 hover:bg-white transition-all shadow-sm active:scale-95"
          >
            {isRunning ? (
              <RefreshCw className="w-3 h-3 animate-spin" />
            ) : (
              <Play className="w-3 h-3 fill-current" />
            )}
            <span>Run Live Assertions</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 mt-3">
        {rows.map((test) => {
          const isPassed = test.status === 'passed';
          const isFailed = test.status === 'failed';
          return (
            <div
              key={test.id}
              className={`p-2.5 rounded-lg border font-mono text-xs transition-all ${
                isPassed
                  ? 'bg-zinc-900/60 border-zinc-800'
                  : isFailed
                  ? 'bg-red-950/30 border-red-500/50'
                  : 'bg-zinc-900/30 border-zinc-800/60'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-zinc-500 font-bold">{test.id}</span>
                  <span className="text-zinc-200 text-[11px] font-sans font-medium">{test.name}</span>
                </div>
                {isPassed ? (
                  <span className="text-emerald-400 font-bold text-[10px] flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> PASS
                  </span>
                ) : isFailed ? (
                  <span className="text-red-400 font-bold text-[10px] flex items-center gap-1">
                    <XCircle className="w-3 h-3" /> FAIL
                  </span>
                ) : (
                  <span className="text-zinc-600 text-[10px]">READY</span>
                )}
              </div>

              <div className="flex items-center justify-between text-[10px] text-zinc-500 pt-1 border-t border-zinc-900">
                <span className="text-zinc-400 truncate max-w-[58%]">
                  {test.note ?? test.category}
                </span>
                <div className="flex items-center gap-3 tabular-nums">
                  {test.latencyMs !== undefined && (
                    <span className="text-zinc-400 flex items-center gap-0.5">
                      <Timer className="w-2.5 h-2.5" /> {test.latencyMs}ms
                    </span>
                  )}
                  {test.drift !== undefined && (
                    <span className={test.drift <= 0.02 ? 'text-emerald-400' : 'text-red-400'}>
                      Δ {test.drift}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
