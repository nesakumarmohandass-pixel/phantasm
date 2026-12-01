import React from 'react';
import type {
  PresetId,
  WinampState,
  ClippyState,
  FlashPhysicsState,
  CustomProgram,
} from '../../types';
import { computeWinampDsp, evaluateClippyRules, simulatePhysicsStepParity } from '../../core/calculations';
import { runCustomProgramComparison } from '../../core/legacyInterpreter';
import { sound } from '../../core/sound';
import {
  Headphones,
  Sparkles,
  Check,
  Plus,
  Trash2,
  RotateCcw,
  Gamepad2,
  Cpu,
  Shield,
  ShieldAlert,
} from 'lucide-react';

interface ModernViewportProps {
  presetId: PresetId;
  winampState: WinampState;
  onWinampChange: (state: WinampState) => void;
  activeStep: number;
  clippyState: ClippyState;
  onClippyChange: (state: ClippyState) => void;
  flashState: FlashPhysicsState;
  onFlashChange: (state: FlashPhysicsState) => void;
  paddleX: number;
  onPaddleMove: (xPct: number) => void;
  flashResetTick: number;
  onResetFlash: () => void;
  customProgram: CustomProgram;
  customEnv: Record<string, number>;
  onCustomEnvChange: (env: Record<string, number>) => void;
  anomalyDetected: boolean;
}

const STEP_LABELS = ['Kick', 'Snare', 'Lo-Fi Chord'];

export const ModernViewport: React.FC<ModernViewportProps> = ({
  presetId,
  winampState,
  onWinampChange,
  activeStep,
  clippyState,
  onClippyChange,
  flashState,
  onFlashChange,
  paddleX,
  onPaddleMove,
  flashResetTick,
  onResetFlash,
  customProgram,
  customEnv,
  onCustomEnvChange,
  anomalyDetected,
}) => {
  const [newTaskText, setNewTaskText] = React.useState('');

  // Modern 2026 4x Sub-Stepped Symplectic Arcade Canvas
  const modernCanvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const paddleRef = React.useRef<number>(paddleX);
  const flashStateRef = React.useRef<FlashPhysicsState>(flashState);
  const anomalyRef = React.useRef<boolean>(anomalyDetected);

  React.useEffect(() => {
    paddleRef.current = paddleX;
    flashStateRef.current = flashState;
    anomalyRef.current = anomalyDetected;
  }, [paddleX, flashState, anomalyDetected]);

  React.useEffect(() => {
    if (presetId !== 'flash-physics') return;
    const canvas = modernCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    let bx = W * 0.5;
    let by = H * 0.6;
    let vx = 135;
    let vy = -flashStateRef.current.launchSpeed;
    const trail: Array<{ x: number; y: number }> = [];

    const bricks: Array<{ x: number; y: number; w: number; h: number; alive: boolean; color: string }> = [];
    const colors = ['#f43f5e', '#a855f7', '#06b6d4'];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 6; c++) {
        bricks.push({
          x: 18 + c * 62,
          y: 22 + r * 18,
          w: 56,
          h: 12,
          alive: true,
          color: colors[r],
        });
      }
    }

    let animId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dtSec = Math.min(0.03, (now - lastTime) / 1000);
      lastTime = now;

      const st = flashStateRef.current;

      if (st.isPlaying) {
        // 4x Sub-Stepped Float64 Symplectic Integrator (Zero tunneling)
        const subSteps = 4;
        const subDt = dtSec / subSteps;

        for (let s = 0; s < subSteps; s++) {
          vy += st.gravity * subDt;
          bx += vx * subDt;
          by += vy * subDt;

          if (bx < 8) {
            bx = 8;
            vx = Math.abs(vx);
          } else if (bx > W - 8) {
            bx = W - 8;
            vx = -Math.abs(vx);
          }
          if (by < 8) {
            by = 8;
            vy = Math.abs(vy);
          }

          const pw = 68;
          const px = (paddleRef.current / 100) * (W - pw);
          const py = H - 18;

          if (by >= py - 6 && by <= py + 8 && bx >= px && bx <= px + pw && vy > 0) {
            by = py - 6;
            vy = -Math.abs(vy) * st.restitution;
            const hitOffset = (bx - (px + pw / 2)) / (pw / 2);
            vx = hitOffset * 190;
          }

          if (by > H + 10) {
            bx = W * 0.5;
            by = H * 0.6;
            vy = -st.launchSpeed;
          }

          for (const b of bricks) {
            if (!b.alive) continue;
            if (bx >= b.x && bx <= b.x + b.w && by >= b.y && by <= b.y + b.h) {
              b.alive = false;
              vy = -vy;
            }
          }
        }

        trail.push({ x: bx, y: by });
        if (trail.length > 14) trail.shift();
      }

      // Draw Modern 2026 Kinetic Canvas
      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, 0, W, H);

      // Subtle grid
      ctx.strokeStyle = 'rgba(255,255,255,0.03)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < W; gx += 40) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, H);
        ctx.stroke();
      }

      for (const b of bricks) {
        if (!b.alive) continue;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 3);
        ctx.fill();
      }

      // Motion Trail
      trail.forEach((pt, idx) => {
        const alpha = (idx + 1) / trail.length;
        ctx.fillStyle = anomalyRef.current
          ? `rgba(248, 113, 113, ${alpha * 0.5})`
          : `rgba(16, 185, 129, ${alpha * 0.4})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4 * alpha + 1, 0, Math.PI * 2);
        ctx.fill();
      });

      // Modern Glowing Paddle
      const pw = 68;
      const px = (paddleRef.current / 100) * (W - pw);
      ctx.fillStyle = '#e4e4e7';
      ctx.beginPath();
      ctx.roundRect(px, H - 18, pw, 8, 4);
      ctx.fill();

      // Ball
      ctx.fillStyle = anomalyRef.current ? '#f87171' : '#34d399';
      ctx.beginPath();
      ctx.arc(bx, by, 6, 0, Math.PI * 2);
      ctx.fill();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [presetId, flashResetTick]);

  const winampDsp = React.useMemo(
    () => computeWinampDsp(winampState.bpm, winampState.eqBass, winampState.focusHz),
    [winampState.bpm, winampState.eqBass, winampState.focusHz]
  );

  const clippyEval = React.useMemo(
    () =>
      evaluateClippyRules(
        clippyState.focusDurationMins,
        clippyState.blockInterruptions,
        clippyState.completedSprints
      ),
    [clippyState.focusDurationMins, clippyState.blockInterruptions, clippyState.completedSprints]
  );

  const physicsStepEval = React.useMemo(
    () => simulatePhysicsStepParity(120, -flashState.launchSpeed, flashState.gravity, flashState.legacyTimestepMs / 1000),
    [flashState.launchSpeed, flashState.gravity, flashState.legacyTimestepMs]
  );

  const customEval = React.useMemo(() => {
    if (presetId !== 'custom-sandbox') return null;
    return runCustomProgramComparison(customProgram, customEnv, anomalyDetected);
  }, [presetId, customProgram, customEnv, anomalyDetected]);

  const toggleSequencerCell = (rowIdx: number, colIdx: number) => {
    sound.playKeyClick();
    const nextSteps = winampState.steps.map((row, r) =>
      r === rowIdx ? row.map((val, c) => (c === colIdx ? !val : val)) : row
    );
    onWinampChange({ ...winampState, steps: nextSteps });
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskText.trim()) return;
    sound.playKeyClick();
    onClippyChange({
      ...clippyState,
      tasks: [
        ...clippyState.tasks,
        { id: String(Date.now()), text: newTaskText.trim(), done: false },
      ],
    });
    setNewTaskText('');
  };

  return (
    <div className="flex flex-col h-full bg-zinc-950 rounded-xl border border-zinc-800/90 overflow-hidden shadow-sm">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-zinc-900/50 border-b border-zinc-800 text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span className="font-medium text-zinc-200">
            Reincarnated Runtime (2026 Target)
          </span>
        </div>
        <span className="text-[11px] font-mono text-zinc-500">
          React 19 + Web Audio / Float64
        </span>
      </div>

      {/* Main Content */}
      <div className="p-4 flex-1 flex flex-col justify-center overflow-auto">
        {/* ========================================================= */}
        {/* PRESET 1: 2026 SPATIAL LO-FI FOCUS & BEAT STUDIO          */}
        {/* ========================================================= */}
        {presetId === 'winamp-studio' && (
          <div className="w-full space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-1.5 m-0">
                  <Headphones className="w-4 h-4 text-emerald-400" />
                  <span>Lo-Fi Focus Synth & Step Sequencer</span>
                </h3>
                <p className="text-xs text-zinc-500 m-0">
                  Click pads to compose beats synced live with 1999 Winamp
                </p>
              </div>
              <button
                onClick={() => {
                  sound.playKeyClick();
                  onWinampChange({ ...winampState, isPlaying: !winampState.isPlaying });
                }}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  winampState.isPlaying
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-zinc-100 text-zinc-950 hover:bg-white'
                }`}
              >
                {winampState.isPlaying ? 'Pause Beat' : 'Play Live Audio'}
              </button>
            </div>

            {/* Interactive 3x8 Step Sequencer */}
            <div className="bg-zinc-900/60 p-3 rounded-lg border border-zinc-800 space-y-2">
              {winampState.steps.map((row, rIdx) => (
                <div key={rIdx} className="grid grid-cols-11 gap-1.5 items-center">
                  <span className="col-span-3 text-[11px] font-mono text-zinc-400 truncate">
                    {STEP_LABELS[rIdx]}
                  </span>
                  <div className="col-span-8 grid grid-cols-8 gap-1">
                    {row.map((active, cIdx) => {
                      const isCurrent = winampState.isPlaying && activeStep === cIdx;
                      return (
                        <button
                          key={cIdx}
                          onClick={() => toggleSequencerCell(rIdx, cIdx)}
                          className={`h-7 rounded transition-all border ${
                            active
                              ? rIdx === 0
                                ? 'bg-purple-500 border-purple-400'
                                : rIdx === 1
                                ? 'bg-amber-500 border-amber-400'
                                : 'bg-emerald-500 border-emerald-400'
                              : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700'
                          } ${isCurrent ? 'ring-2 ring-white scale-105' : ''}`}
                          title={`Step ${cIdx + 1}`}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Focus Binaural & Tempo Controls */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-zinc-900/60 p-3 rounded-lg border border-zinc-800">
                <div className="flex justify-between text-zinc-400 mb-1.5 text-[11px]">
                  <span>Tempo (BPM)</span>
                  <span className="font-mono text-zinc-100 font-semibold tabular-nums">
                    {winampState.bpm} BPM
                  </span>
                </div>
                <input
                  type="range"
                  min="60"
                  max="150"
                  step="1"
                  value={winampState.bpm}
                  onChange={(e) =>
                    onWinampChange({ ...winampState, bpm: Number(e.target.value) })
                  }
                  className="w-full accent-emerald-500 cursor-pointer h-1.5 bg-zinc-800 rounded-lg"
                />
              </div>

              <div className="bg-zinc-900/60 p-3 rounded-lg border border-zinc-800">
                <span className="text-zinc-400 block mb-1.5 text-[11px]">Focus Brainwave Layer</span>
                <div className="grid grid-cols-3 gap-1 font-mono text-[10px]">
                  {([0, 40, 10] as const).map((hz) => (
                    <button
                      key={hz}
                      onClick={() => {
                        sound.playKeyClick();
                        onWinampChange({ ...winampState, focusHz: hz });
                      }}
                      className={`py-1 rounded border transition-colors ${
                        winampState.focusHz === hz
                          ? 'bg-purple-600 text-white border-purple-400'
                          : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-zinc-200'
                      }`}
                    >
                      {hz === 0 ? 'OFF' : `${hz}Hz`}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Real DSP Comparison Telemetry */}
            <div className="p-3 bg-zinc-900/40 rounded-lg border border-zinc-800 text-[11px] font-mono space-y-1 text-zinc-400">
              <div className="flex justify-between">
                <span>1999 Win32 SetTimer (10ms tick):</span>
                <span className="text-amber-400 tabular-nums">{winampDsp.legacyIntegerStepMs} ms</span>
              </div>
              <div className="flex justify-between">
                <span>2026 Web Audio Exact Interval:</span>
                <span className="text-emerald-400 tabular-nums">{winampDsp.stepIntervalMs} ms</span>
              </div>
              <div className="flex justify-between">
                <span>Fixed Timing Jitter Removed:</span>
                <span className="text-zinc-200 tabular-nums">
                  {anomalyDetected ? '+12.400 ms [DRIFT]' : `${winampDsp.stepTimingDriftMs} ms Δ`}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* PRESET 2: 2026 DEEP-WORK POMODORO & TASK GUARD            */}
        {/* ========================================================= */}
        {presetId === 'clippy-focus' && (
          <div className="w-full space-y-3.5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-1.5 m-0">
                  {clippyState.blockInterruptions ? (
                    <Shield className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 text-amber-400" />
                  )}
                  <span>Deep-Work Flow Companion</span>
                </h3>
                <p className="text-xs text-zinc-500 m-0">
                  Fixes 1997 Clippy interruptions into focused sprint XP
                </p>
              </div>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-emerald-400">
                {clippyState.xp} XP
              </span>
            </div>

            {/* Pomodoro Timer Card */}
            <div className="bg-zinc-900/70 p-4 rounded-lg border border-zinc-800 flex items-center justify-between">
              <div>
                <div className="text-[11px] text-zinc-500 uppercase tracking-wider font-mono">
                  {clippyEval.modernFlowState}
                </div>
                <div className="text-3xl font-bold font-mono text-zinc-100 tabular-nums mt-0.5">
                  {String(clippyState.minutesLeft).padStart(2, '0')}:
                  {String(clippyState.secondsLeft).padStart(2, '0')}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <button
                  onClick={() => {
                    sound.playKeyClick();
                    onClippyChange({
                      ...clippyState,
                      isRunning: !clippyState.isRunning,
                      mode: !clippyState.isRunning ? 'focus' : 'idle',
                      lastEvent: !clippyState.isRunning
                        ? 'Deep focus timer active. Blocking distractions!'
                        : 'Timer paused.',
                    });
                  }}
                  className="px-3.5 py-1.5 rounded-md text-xs font-medium bg-zinc-100 hover:bg-white text-zinc-950"
                >
                  {clippyState.isRunning ? 'Pause' : 'Start Focus'}
                </button>
                <button
                  onClick={() => {
                    sound.playVictory();
                    onClippyChange({
                      ...clippyState,
                      isRunning: false,
                      minutesLeft: clippyState.focusDurationMins,
                      secondsLeft: 0,
                      completedSprints: clippyState.completedSprints + 1,
                      xp: clippyState.xp + clippyEval.xpPerSprint,
                      petEnergy: Math.min(100, clippyState.petEnergy + 15),
                      lastEvent: `Sprint #${clippyState.completedSprints + 1} complete! +${clippyEval.xpPerSprint} XP earned.`,
                    });
                  }}
                  className="px-3 py-1 rounded-md text-[11px] font-medium bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700"
                >
                  Complete Sprint (+{clippyEval.xpPerSprint} XP)
                </button>
              </div>
            </div>

            {/* Sprint Length Slider */}
            <div className="bg-zinc-900/50 p-2.5 rounded-lg border border-zinc-800 text-xs">
              <div className="flex justify-between text-zinc-400 mb-1 text-[11px]">
                <span>Sprint Duration</span>
                <span className="font-mono text-zinc-200">{clippyState.focusDurationMins} min</span>
              </div>
              <input
                type="range"
                min="5"
                max="50"
                step="5"
                value={clippyState.focusDurationMins}
                onChange={(e) => {
                  const mins = Number(e.target.value);
                  onClippyChange({
                    ...clippyState,
                    focusDurationMins: mins,
                    minutesLeft: mins,
                    secondsLeft: 0,
                    isRunning: false,
                  });
                }}
                className="w-full accent-emerald-500 h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
              />
            </div>

            {/* Interactive Task Checklist */}
            <div className="bg-zinc-900/50 p-3 rounded-lg border border-zinc-800 space-y-2">
              <form onSubmit={handleAddTask} className="flex gap-1.5">
                <input
                  type="text"
                  value={newTaskText}
                  onChange={(e) => setNewTaskText(e.target.value)}
                  placeholder="Add focus task..."
                  className="flex-1 bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1 text-xs text-zinc-200 focus:border-purple-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </form>

              <div className="space-y-1 max-h-28 overflow-y-auto">
                {clippyState.tasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between text-xs bg-zinc-950/70 px-2.5 py-1.5 rounded border border-zinc-800/80"
                  >
                    <button
                      onClick={() => {
                        sound.playKeyClick();
                        const nextDone = !task.done;
                        onClippyChange({
                          ...clippyState,
                          xp: clippyState.xp + (nextDone ? 25 : -25),
                          petEnergy: Math.min(100, clippyState.petEnergy + (nextDone ? 5 : 0)),
                          lastEvent: nextDone ? `Finished "${task.text}" (+25 XP)!` : 'Task reopened.',
                          tasks: clippyState.tasks.map((t) =>
                            t.id === task.id ? { ...t, done: nextDone } : t
                          ),
                        });
                      }}
                      className="flex items-center gap-2 text-left flex-1"
                    >
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center border ${
                          task.done
                            ? 'bg-emerald-500 border-emerald-400 text-zinc-950'
                            : 'border-zinc-700'
                        }`}
                      >
                        {task.done && <Check className="w-3 h-3" />}
                      </span>
                      <span className={task.done ? 'line-through text-zinc-500' : 'text-zinc-200'}>
                        {task.text}
                      </span>
                    </button>
                    <button
                      onClick={() =>
                        onClippyChange({
                          ...clippyState,
                          tasks: clippyState.tasks.filter((t) => t.id !== task.id),
                        })
                      }
                      className="text-zinc-600 hover:text-red-400 ml-2"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* PRESET 3: 2026 60FPS SYMPLECTIC KINETIC BREAK ARCADE      */}
        {/* ========================================================= */}
        {presetId === 'flash-physics' && (
          <div className="w-full space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-1.5 m-0">
                  <Gamepad2 className="w-4 h-4 text-emerald-400" />
                  <span>60fps Sub-Stepped Kinetic Engine</span>
                </h3>
                <p className="text-xs text-zinc-500 m-0">
                  4x Symplectic integration synced to your paddle
                </p>
              </div>
              <button
                onClick={() => {
                  sound.playKeyClick();
                  onResetFlash();
                }}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] text-zinc-300"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Bricks</span>
              </button>
            </div>

            <div
              className="relative border border-zinc-800 rounded-lg bg-zinc-950 overflow-hidden cursor-ew-resize"
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const pct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
                onPaddleMove(pct);
              }}
            >
              <canvas ref={modernCanvasRef} width={400} height={220} className="w-full h-auto block" />
              <div className="absolute top-1.5 left-2 text-[10px] font-mono text-emerald-400 bg-zinc-950/80 px-1.5 py-0.5 rounded border border-zinc-800">
                4x Symplectic Float64 (Score: {flashState.score})
              </div>
            </div>

            {/* Physics Controls */}
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="bg-zinc-900/60 p-2.5 rounded-lg border border-zinc-800">
                <div className="flex justify-between text-zinc-400 mb-1 text-[11px]">
                  <span>Gravity</span>
                  <span className="font-mono text-zinc-200">{flashState.gravity} px/s²</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="240"
                  step="10"
                  value={flashState.gravity}
                  onChange={(e) =>
                    onFlashChange({ ...flashState, gravity: Number(e.target.value) })
                  }
                  className="w-full accent-emerald-500 h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
                />
              </div>

              <div className="bg-zinc-900/60 p-2.5 rounded-lg border border-zinc-800">
                <div className="flex justify-between text-zinc-400 mb-1 text-[11px]">
                  <span>Launch Speed</span>
                  <span className="font-mono text-zinc-200">{flashState.launchSpeed} px/s</span>
                </div>
                <input
                  type="range"
                  min="120"
                  max="320"
                  step="10"
                  value={flashState.launchSpeed}
                  onChange={(e) =>
                    onFlashChange({ ...flashState, launchSpeed: Number(e.target.value) })
                  }
                  className="w-full accent-purple-500 h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
                />
              </div>
            </div>

            <div className="p-2.5 bg-zinc-900/40 rounded-lg border border-zinc-800 text-[11px] font-mono flex justify-between text-zinc-400">
              <span>Euler vs. Symplectic Step Δ:</span>
              <span className={physicsStepEval.energyDriftPct > 0 ? 'text-amber-400' : 'text-emerald-400'}>
                {physicsStepEval.energyDriftPct}% ({physicsStepEval.tunnelingRisk ? 'Tunnel Risk' : 'Exact'})
              </span>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* PRESET 4: REAL AST CUSTOM CODE MODERN FLOAT64 ENGINE      */}
        {/* ========================================================= */}
        {presetId === 'custom-sandbox' && customEval && (
          <div className="w-full space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-1.5 m-0">
                  <Cpu className="w-4 h-4 text-emerald-400" />
                  <span>Synthesized Float64 Engine</span>
                </h3>
                <p className="text-xs text-zinc-500 m-0">
                  Parsed {customProgram.variables.length} inputs & {customProgram.outputs.length} formulas from {customProgram.filename}
                </p>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-emerald-400">
                IEEE-754 Float64
              </span>
            </div>

            {/* Dynamic Sliders for Extracted Variables */}
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              {customProgram.variables.map((v) => {
                const current = customEnv[v.name] ?? v.defaultValue;
                const maxRange = Math.max(200, Math.abs(v.defaultValue) * 3);
                return (
                  <div key={v.name} className="bg-zinc-900/60 p-2.5 rounded-lg border border-zinc-800">
                    <div className="flex justify-between text-zinc-400 mb-1 text-[11px]">
                      <span className="font-mono">{v.name}</span>
                      <span className="font-mono text-zinc-100 font-semibold tabular-nums">{current}</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max={maxRange}
                      step={maxRange > 1000 ? 10 : 0.5}
                      value={current}
                      onChange={(e) =>
                        onCustomEnvChange({
                          ...customEnv,
                          [v.name]: Number(e.target.value),
                        })
                      }
                      className="w-full accent-emerald-500 h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
                    />
                  </div>
                );
              })}
            </div>

            {/* Real Output Comparison Table */}
            <div className="bg-zinc-900/60 p-3 rounded-lg border border-zinc-800 space-y-2 font-mono text-xs">
              <div className="flex justify-between text-[10px] text-zinc-500 border-b border-zinc-800 pb-1">
                <span>SYMBOL</span>
                <span>LEGACY ({customProgram.legacyPrecisionMode})</span>
                <span>MODERN (FLOAT64)</span>
                <span>Δ DRIFT</span>
              </div>
              {customEval.diffs.map((d) => (
                <div key={d.name} className="flex justify-between items-center text-[11px] tabular-nums">
                  <span className="text-purple-300 font-semibold">{d.name}</span>
                  <span className="text-amber-400">{d.legacy.toFixed(4)}</span>
                  <span className="text-emerald-400 font-semibold">{d.modern.toFixed(4)}</span>
                  <span className={d.absDrift > 0.001 ? 'text-red-400 font-bold' : 'text-zinc-400'}>
                    {d.absDrift.toFixed(5)}
                  </span>
                </div>
              ))}
            </div>

            {customProgram.parseWarnings.length > 0 && (
              <div className="text-[11px] text-amber-400 font-mono flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{customProgram.parseWarnings[0]}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
