import React from 'react';
import type {
  PresetId,
  WinampState,
  ClippyState,
  FlashPhysicsState,
  CustomProgram,
} from '../../types';
import { runCustomProgramComparison } from '../../core/legacyInterpreter';
import { sound } from '../../core/sound';
import { Tv, Play, Pause, Square, SkipBack, SkipForward, Disc, Terminal } from 'lucide-react';

interface LegacyViewportProps {
  presetId: PresetId;
  winampState: WinampState;
  onWinampChange: (state: WinampState) => void;
  activeStep: number;
  spectrumBars: number[];
  clippyState: ClippyState;
  onClippyChange: (state: ClippyState) => void;
  flashState: FlashPhysicsState;
  onFlashChange: (state: FlashPhysicsState) => void;
  paddleX: number;
  onPaddleMove: (xPct: number) => void;
  flashResetTick: number;
  customProgram: CustomProgram;
  customEnv: Record<string, number>;
  onCustomEnvChange: (env: Record<string, number>) => void;
  onCustomProgramChange: (prog: CustomProgram) => void;
  isCrtEnabled: boolean;
  onToggleCrt: () => void;
  onFlashDriftUpdate: (driftPx: number, legacyY: number, scoreDelta: number, bricks: number) => void;
}

const WINAMP_TRACKS = [
  '1. Midnight_Coding_LoFi_99.mp3 (128kbps)',
  '2. Cyber_Rain_40Hz_Focus.mp3 (192kbps)',
  '3. Analog_Synth_Chiptune.mod (Tracker)',
];

export const LegacyViewport: React.FC<LegacyViewportProps> = ({
  presetId,
  winampState,
  onWinampChange,
  activeStep,
  spectrumBars,
  clippyState,
  onClippyChange,
  flashState,
  onFlashChange,
  paddleX,
  onPaddleMove,
  flashResetTick,
  customProgram,
  customEnv,
  onCustomEnvChange,
  onCustomProgramChange,
  isCrtEnabled,
  onToggleCrt,
  onFlashDriftUpdate,
}) => {
  // Playable 2001 Flash ActionScript Coarse Euler Canvas
  const flashCanvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const paddleRef = React.useRef<number>(paddleX);
  const flashStateRef = React.useRef<FlashPhysicsState>(flashState);

  React.useEffect(() => {
    paddleRef.current = paddleX;
    flashStateRef.current = flashState;
  }, [paddleX, flashState]);

  React.useEffect(() => {
    if (presetId !== 'flash-physics') return;
    const canvas = flashCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    let bx = W * 0.5;
    let by = H * 0.6;
    let vx = 135;
    let vy = -flashStateRef.current.launchSpeed;

    // 3x6 classic Flash brick grid
    const bricks: Array<{ x: number; y: number; w: number; h: number; alive: boolean; color: string }> = [];
    const colors = ['#ef4444', '#f59e0b', '#10b981'];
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
    let accumulator = 0;

    const loop = (now: number) => {
      const elapsed = Math.min(100, now - lastTime);
      lastTime = now;

      const st = flashStateRef.current;
      // Authentic 2001 coarse 30fps Euler step (33ms) with Float32 rounding
      const coarseDt = st.legacyTimestepMs / 1000;
      accumulator += elapsed;

      if (st.isPlaying && accumulator >= st.legacyTimestepMs) {
        accumulator %= st.legacyTimestepMs;
        const f32 = Math.fround;

        // Intentional 2001 ActionScript Euler bug: update position BEFORE velocity
        bx = f32(bx + f32(vx * coarseDt));
        by = f32(by + f32(vy * coarseDt));
        vy = f32(vy + f32(st.gravity * coarseDt));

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
          sound.playKeyClick();
        }

        if (by > H + 10) {
          bx = W * 0.5;
          by = H * 0.6;
          vy = -st.launchSpeed;
        }

        // Brick collisions
        let hitPoints = 0;
        let aliveCount = 0;
        for (const b of bricks) {
          if (!b.alive) continue;
          if (bx >= b.x && bx <= b.x + b.w && by >= b.y && by <= b.y + b.h) {
            b.alive = false;
            vy = -vy;
            hitPoints += 100;
            sound.playKeyClick();
          } else {
            aliveCount++;
          }
        }
        onFlashDriftUpdate(Math.abs(by - Math.round(by)), by, hitPoints, aliveCount);
      }

      // Draw 2001 SWF Stage
      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, W, H);

      // Bricks
      for (const b of bricks) {
        if (!b.alive) continue;
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.strokeRect(b.x, b.y, b.w, b.h);
      }

      // Paddle
      const pw = 68;
      const px = (paddleRef.current / 100) * (W - pw);
      ctx.fillStyle = '#d4d4d8';
      ctx.fillRect(px, H - 18, pw, 8);

      // Ball (Flash hard vector circle)
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(bx, by, 6, 0, Math.PI * 2);
      ctx.fill();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [presetId, flashResetTick, onFlashDriftUpdate]);

  const customEval = React.useMemo(() => {
    if (presetId !== 'custom-sandbox') return null;
    return runCustomProgramComparison(customProgram, customEnv, false);
  }, [presetId, customProgram, customEnv]);

  const formatTimer = (mins: number, secs: number) =>
    `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <div className="flex flex-col h-full bg-zinc-950 rounded-xl border border-zinc-800/90 overflow-hidden shadow-sm">
      {/* Top Era Banner */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-zinc-900/50 border-b border-zinc-800 text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-amber-500" />
          <span className="font-medium text-zinc-200">
            Legacy Emulated Runtime (1995–2001)
          </span>
        </div>

        <button
          onClick={() => {
            sound.playDegauss();
            onToggleCrt();
          }}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-mono transition-colors ${
            isCrtEnabled
              ? 'bg-zinc-800 text-amber-400 border border-amber-500/30'
              : 'bg-zinc-900 text-zinc-500 hover:text-zinc-300'
          }`}
          title="Toggle CRT Scanline Shader"
        >
          <Tv className="w-3.5 h-3.5" />
          <span>CRT: {isCrtEnabled ? 'ON' : 'OFF'}</span>
        </button>
      </div>

      {/* Main Retro Viewport */}
      <div
        className={`p-4 flex-1 flex flex-col justify-center items-center overflow-auto ${
          isCrtEnabled ? 'crt-overlay' : ''
        }`}
      >
        {/* ========================================================= */}
        {/* PRESET 1: 1999 WINAMP 2.91 CLASSIC SKIN                   */}
        {/* ========================================================= */}
        {presetId === 'winamp-studio' && (
          <div className="w-full max-w-md space-y-2 font-mono select-none">
            {/* Main Winamp Player Box */}
            <div className="bg-[#232330] border-2 border-t-[#5c5c78] border-l-[#5c5c78] border-r-[#0d0d14] border-b-[#0d0d14] p-2 shadow-2xl">
              {/* Winamp Title Bar */}
              <div className="bg-gradient-to-r from-[#1a1a2e] via-[#343454] to-[#1a1a2e] px-2 py-0.5 text-[10px] font-bold text-[#d4d4e8] flex items-center justify-between mb-2 border border-[#111]">
                <span>WINAMP 2.91</span>
                <span className="text-[#00ff66] text-[9px]">
                  {winampState.isPlaying ? '▶ PLAYING' : '■ STOPPED'}
                </span>
              </div>

              {/* LED Time Display + Marquee + Spectrum */}
              <div className="grid grid-cols-12 gap-2 mb-2">
                <div className="col-span-5 bg-black border border-[#444] p-2 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-[9px] text-[#00cc44]">
                    <span>KBPS</span>
                    <span>KHZ</span>
                  </div>
                  <div className="text-2xl font-bold text-[#00ff55] tracking-widest leading-none my-1">
                    0{activeStep}:14
                  </div>
                  <div className="flex items-center gap-1 text-[9px] text-[#00cc44]">
                    <span className="bg-[#003311] px-1">128</span>
                    <span className="bg-[#003311] px-1">44</span>
                    <span className="ml-auto text-amber-400">{winampState.bpm} BPM</span>
                  </div>
                </div>

                {/* Scrolling Track Name & Live FFT Bars */}
                <div className="col-span-7 bg-black border border-[#444] p-2 flex flex-col justify-between">
                  <div className="text-[10px] text-[#00ff66] truncate bg-[#061408] px-1.5 py-0.5 border border-[#14331a]">
                    {WINAMP_TRACKS[winampState.trackIndex]}
                  </div>

                  {/* Live 16-bar Winamp Spectrum Analyzer */}
                  <div className="flex items-end gap-0.5 h-10 mt-1.5 px-0.5">
                    {spectrumBars.map((val, idx) => {
                      const heightPct = winampState.isPlaying
                        ? Math.max(10, Math.min(100, Math.round((val / 255) * 100)))
                        : 8;
                      return (
                        <div
                          key={idx}
                          className="flex-1 transition-all duration-75"
                          style={{
                            height: `${heightPct}%`,
                            background:
                              heightPct > 75
                                ? 'linear-gradient(to top, #00e639, #facc15, #ef4444)'
                                : 'linear-gradient(to top, #00e639, #a3e635)',
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Classic Chunky Winamp Transport Controls */}
              <div className="flex items-center justify-between gap-1 pt-1">
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      sound.playKeyClick();
                      onWinampChange({
                        ...winampState,
                        trackIndex:
                          (winampState.trackIndex - 1 + WINAMP_TRACKS.length) % WINAMP_TRACKS.length,
                      });
                    }}
                    className="win98-btn !px-2 !py-1"
                    title="Previous Track"
                  >
                    <SkipBack className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => {
                      sound.playKeyClick();
                      onWinampChange({ ...winampState, isPlaying: true });
                    }}
                    className={`win98-btn !px-2.5 !py-1 ${winampState.isPlaying ? 'bg-emerald-200' : ''}`}
                    title="Play"
                  >
                    <Play className="w-3 h-3 fill-current" />
                  </button>
                  <button
                    onClick={() => {
                      sound.playKeyClick();
                      onWinampChange({ ...winampState, isPlaying: false });
                    }}
                    className="win98-btn !px-2 !py-1"
                    title="Pause"
                  >
                    <Pause className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => {
                      sound.playKeyClick();
                      onWinampChange({ ...winampState, isPlaying: false });
                    }}
                    className="win98-btn !px-2 !py-1"
                    title="Stop"
                  >
                    <Square className="w-3 h-3 fill-current" />
                  </button>
                  <button
                    onClick={() => {
                      sound.playKeyClick();
                      onWinampChange({
                        ...winampState,
                        trackIndex: (winampState.trackIndex + 1) % WINAMP_TRACKS.length,
                      });
                    }}
                    className="win98-btn !px-2 !py-1"
                    title="Next Track"
                  >
                    <SkipForward className="w-3 h-3" />
                  </button>
                </div>

                <span className="text-[9px] text-zinc-400">Win32 SetTimer(10ms)</span>
              </div>
            </div>

            {/* Winamp Equalizer Box */}
            <div className="bg-[#232330] border-2 border-t-[#5c5c78] border-l-[#5c5c78] border-r-[#0d0d14] border-b-[#0d0d14] p-2.5">
              <div className="text-[10px] font-bold text-[#d4d4e8] mb-2 flex justify-between">
                <span>WINAMP EQUALIZER</span>
                <span className="text-[#00ff66]">EQ: ON</span>
              </div>
              <div className="grid grid-cols-3 gap-3 text-[10px] text-zinc-300">
                <div>
                  <div className="flex justify-between mb-1">
                    <span>BASS</span>
                    <span className="text-[#00ff66]">{winampState.eqBass}dB</span>
                  </div>
                  <input
                    type="range"
                    min="-12"
                    max="12"
                    step="1"
                    value={winampState.eqBass}
                    onChange={(e) =>
                      onWinampChange({ ...winampState, eqBass: Number(e.target.value) })
                    }
                    className="w-full accent-[#00ff66]"
                  />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span>MID</span>
                    <span className="text-[#00ff66]">{winampState.eqMid}dB</span>
                  </div>
                  <input
                    type="range"
                    min="-12"
                    max="12"
                    step="1"
                    value={winampState.eqMid}
                    onChange={(e) =>
                      onWinampChange({ ...winampState, eqMid: Number(e.target.value) })
                    }
                    className="w-full accent-[#00ff66]"
                  />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span>TREBLE</span>
                    <span className="text-[#00ff66]">{winampState.eqTreble}dB</span>
                  </div>
                  <input
                    type="range"
                    min="-12"
                    max="12"
                    step="1"
                    value={winampState.eqTreble}
                    onChange={(e) =>
                      onWinampChange({ ...winampState, eqTreble: Number(e.target.value) })
                    }
                    className="w-full accent-[#00ff66]"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* PRESET 2: 1997 OFFICE CLIPPY & POCKET-PET                 */}
        {/* ========================================================= */}
        {presetId === 'clippy-focus' && (
          <div className="win98-window w-full max-w-md shadow-2xl">
            <div className="win98-titlebar">
              <span>Microsoft Office 97 Assistant - [CLIPPIT.ACS]</span>
              <div className="flex gap-1">
                <button className="win98-btn !p-0.5 !text-[9px] w-4 h-4 font-bold">_</button>
                <button className="win98-btn !p-0.5 !text-[9px] w-4 h-4 font-bold">✕</button>
              </div>
            </div>

            <div className="p-4 space-y-3 text-xs">
              {/* Classic Yellow Speech Bubble */}
              <div
                className={`p-3 border border-black rounded-md text-black shadow-md transition-colors ${
                  !clippyState.blockInterruptions ? 'bg-[#ffffc0]' : 'bg-[#e6ffe6]'
                }`}
              >
                <div className="font-bold text-[11px] mb-1">
                  {!clippyState.blockInterruptions
                    ? '📎 Clippy (1997 Unpatched Mode):'
                    : '📎 Clippy (Kiro Flow-Shield Active):'}
                </div>
                <p className="text-[11px] leading-snug">
                  {!clippyState.blockInterruptions
                    ? '"It looks like you\'re trying to concentrate! Would you like me to open 4 useless wizards and interrupt you?"'
                    : `"${clippyState.lastEvent}"`}
                </p>
              </div>

              {/* Pixel Clippy + Monochrome Pocket-Pet LCD */}
              <div className="grid grid-cols-12 gap-3 items-center">
                <div className="col-span-5 win98-inset p-3 flex flex-col items-center justify-center bg-white">
                  {/* Clean SVG Clippy Character */}
                  <svg viewBox="0 0 80 90" className="w-16 h-20">
                    <path
                      d="M 28 70 L 28 24 C 28 12, 52 12, 52 24 L 52 62 C 52 72, 36 72, 36 62 L 36 30"
                      fill="none"
                      stroke="#52525b"
                      strokeWidth="5"
                      strokeLinecap="round"
                    />
                    <ellipse cx="34" cy="28" rx="6" ry="7" fill="#ffffff" stroke="#18181b" strokeWidth="2" />
                    <ellipse cx="48" cy="28" rx="6" ry="7" fill="#ffffff" stroke="#18181b" strokeWidth="2" />
                    <circle cx={clippyState.isRunning ? 35 : 33} cy="29" r="2.5" fill="#18181b" />
                    <circle cx={clippyState.isRunning ? 49 : 47} cy="29" r="2.5" fill="#18181b" />
                    <path d="M 28 18 Q 34 15 39 19" stroke="#18181b" strokeWidth="2" fill="none" />
                    <path d="M 43 19 Q 48 15 54 18" stroke="#18181b" strokeWidth="2" fill="none" />
                  </svg>
                  <span className="text-[10px] font-bold text-gray-700 mt-1">
                    {clippyState.isRunning ? 'GUARDING FLOW' : 'IDLE'}
                  </span>
                </div>

                {/* 1997 LCD Readout */}
                <div className="col-span-7 bg-[#9bbc0f] border-2 border-[#306230] p-2.5 font-mono text-[#0f380f] space-y-1.5">
                  <div className="text-[10px] font-bold border-b border-[#306230]/40 pb-1 flex justify-between">
                    <span>POCKET-PET '97</span>
                    <span>LVL {Math.floor(clippyState.xp / 100) + 1}</span>
                  </div>
                  <div className="text-lg font-bold tracking-wider">
                    ⏱ {formatTimer(clippyState.minutesLeft, clippyState.secondsLeft)}
                  </div>
                  <div className="text-[10px]">
                    ENERGY: {'█'.repeat(Math.max(1, Math.round(clippyState.petEnergy / 15)))} {clippyState.petEnergy}%
                  </div>
                  <div className="text-[10px]">
                    SPRINTS: {clippyState.completedSprints} | XP: {clippyState.xp}
                  </div>
                </div>
              </div>

              {/* Retro Win98 Controls */}
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-1.5 text-[11px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={clippyState.blockInterruptions}
                    onChange={(e) => {
                      sound.playKeyClick();
                      onClippyChange({
                        ...clippyState,
                        blockInterruptions: e.target.checked,
                        lastEvent: e.target.checked
                          ? 'Distraction Shield enabled. Protecting your deep work.'
                          : 'Warning: 1997 nagging popups re-enabled!',
                      });
                    }}
                  />
                  <span className="font-bold">Enable Flow Shield (Fix '97 Bug)</span>
                </label>

                <button
                  onClick={() => {
                    sound.playKeyClick();
                    onClippyChange({
                      ...clippyState,
                      isRunning: !clippyState.isRunning,
                      mode: !clippyState.isRunning ? 'focus' : 'idle',
                      lastEvent: !clippyState.isRunning
                        ? 'Sprint active! Stay locked in.'
                        : 'Sprint paused.',
                    });
                  }}
                  className="win98-btn font-bold"
                >
                  {clippyState.isRunning ? 'Pause Timer' : 'Start Sprint'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* PRESET 3: 2001 MACROMEDIA FLASH BREAKOUT PHYSICS          */}
        {/* ========================================================= */}
        {presetId === 'flash-physics' && (
          <div className="w-full max-w-md bg-[#2b2b2b] rounded-lg border-2 border-[#444] shadow-2xl overflow-hidden font-sans">
            <div className="bg-gradient-to-r from-[#d12e2e] to-[#8a1c1c] text-white px-3 py-1.5 text-xs font-bold flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Disc className="w-3.5 h-3.5" />
                <span>Macromedia Flash Player 6 - [breakout_2001.swf]</span>
              </div>
              <span className="text-[10px] font-mono bg-black/40 px-1.5 py-0.5 rounded">
                30fps Euler (Float32)
              </span>
            </div>

            <div className="p-3 bg-[#1e1e1e]">
              <div
                className="relative border-2 border-[#555] rounded bg-black overflow-hidden cursor-ew-resize"
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const pct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
                  onPaddleMove(pct);
                }}
              >
                <canvas ref={flashCanvasRef} width={400} height={220} className="w-full h-auto block" />
                <div className="absolute top-1.5 left-2 text-[10px] font-mono text-amber-300 bg-black/75 px-1.5 py-0.5 rounded">
                  Coarse Euler Step ({flashState.legacyTimestepMs}ms)
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-between text-[11px] text-zinc-300 font-mono">
                <span>Move mouse over canvas to steer paddle</span>
                <button
                  onClick={() => {
                    sound.playKeyClick();
                    onFlashChange({ ...flashState, isPlaying: !flashState.isPlaying });
                  }}
                  className="px-2.5 py-1 bg-[#3a3a3a] hover:bg-[#4a4a4a] text-white rounded border border-[#666]"
                >
                  {flashState.isPlaying ? 'Pause SWF' : 'Resume SWF'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* PRESET 4: REAL AST CUSTOM LEGACY INTERPRETER              */}
        {/* ========================================================= */}
        {presetId === 'custom-sandbox' && customEval && (
          <div className="w-full max-w-md bg-black border-2 border-zinc-700 rounded-lg p-3.5 font-mono text-xs space-y-3">
            <div className="flex items-center justify-between border-b border-amber-900/50 pb-2 text-amber-400">
              <div className="flex items-center gap-1.5 font-bold">
                <Terminal className="w-3.5 h-3.5" />
                <span>LEGACY AST VM [{customProgram.dialect}]</span>
              </div>
              <span className="text-[10px] bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-800/50">
                {customProgram.legacyPrecisionMode}
              </span>
            </div>

            {/* Precision Quirk Selector */}
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-amber-500">Legacy Arithmetic Mode:</span>
              <select
                value={customProgram.legacyPrecisionMode}
                onChange={(e) =>
                  onCustomProgramChange({
                    ...customProgram,
                    legacyPrecisionMode: e.target.value as CustomProgram['legacyPrecisionMode'],
                  })
                }
                className="bg-zinc-900 text-amber-300 border border-amber-800/60 rounded px-2 py-0.5 text-[11px]"
              >
                <option value="float32">32-bit Single (Float32)</option>
                <option value="currency-4dp">VB6 Currency (4-dp fixed)</option>
                <option value="int16-trunc">16-bit Integer Truncation</option>
              </select>
            </div>

            {/* Extracted Input Variables */}
            <div className="grid grid-cols-2 gap-2">
              {customProgram.variables.map((v) => (
                <div key={v.name} className="bg-zinc-950 border border-amber-900/40 p-2 rounded">
                  <label className="block text-[10px] text-amber-500 mb-1">{v.name}:</label>
                  <input
                    type="number"
                    value={customEnv[v.name] ?? v.defaultValue}
                    onChange={(e) =>
                      onCustomEnvChange({
                        ...customEnv,
                        [v.name]: Number(e.target.value),
                      })
                    }
                    className="w-full bg-black border border-amber-800/60 px-2 py-0.5 text-amber-300 text-xs font-bold"
                  />
                </div>
              ))}
            </div>

            {/* Legacy Output Register */}
            <div className="bg-[#0d0900] border border-amber-800/60 p-2.5 rounded space-y-1">
              <div className="text-[10px] text-amber-500">
                &gt; AST OUTPUT ({customEval.legacyTimeMs.toFixed(2)}ms):
              </div>
              {customEval.diffs.map((d) => (
                <div key={d.name} className="flex justify-between text-amber-300">
                  <span>{d.name} =</span>
                  <span className="font-bold tabular-nums">{d.legacy}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
