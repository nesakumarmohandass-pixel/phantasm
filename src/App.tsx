import React from 'react';
import { Header } from './components/Header';
import { StudioToolbar } from './components/StudioToolbar';
import { LegacyViewport } from './components/DualMirror/LegacyViewport';
import { ModernViewport } from './components/DualMirror/ModernViewport';
import { ParitySentinel } from './components/DualMirror/ParitySentinel';
import { ParityTestRunner } from './components/ParityTestRunner';
import { CodeComparator } from './components/CodeComparator';
import { SpectralScanner } from './components/SpectralScanner';
import { SpecsModal } from './components/SpecsModal';
import { ExportModal } from './components/ExportModal';
import { PRESETS } from './core/presets';
import { computeWinampDsp, evaluateClippyRules, simulatePhysicsStepParity } from './core/calculations';
import { parseLegacyProgram, runCustomProgramComparison } from './core/legacyInterpreter';
import { sound } from './core/sound';
import type {
  PresetId,
  WinampState,
  ClippyState,
  FlashPhysicsState,
  CustomProgram,
} from './types';
import { CheckSquare, Code2, ArrowLeftRight } from 'lucide-react';

export function App() {
  // Active Classic Artifact / Sandbox
  const [activePresetId, setActivePresetId] = React.useState<PresetId>('winamp-studio');
  const [isScanning, setIsScanning] = React.useState<boolean>(false);
  const [showSpecsModal, setShowSpecsModal] = React.useState<boolean>(false);
  const [showExportModal, setShowExportModal] = React.useState<boolean>(false);
  const [activeTab, setActiveTab] = React.useState<'tests' | 'diff'>('tests');

  // Parity Sentinel & Chaos State
  const [anomalyDetected, setAnomalyDetected] = React.useState<boolean>(false);
  const [isHealing, setIsHealing] = React.useState<boolean>(false);

  // Audio & CRT
  const [isCrtEnabled, setIsCrtEnabled] = React.useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = React.useState<boolean>(true);

  // 1. Winamp 1999 <-> 2026 Lo-Fi Focus Studio State
  const [winampState, setWinampState] = React.useState<WinampState>({
    isPlaying: false,
    bpm: 92,
    trackIndex: 0,
    eqBass: 4,
    eqMid: 0,
    eqTreble: 2,
    focusHz: 40,
    reverbMix: 45,
    steps: [
      [true, false, false, true, true, false, false, false], // Kick
      [false, false, true, false, false, false, true, false], // Snare
      [true, false, false, true, false, true, false, false],  // Lo-Fi Chord
    ],
  });
  const [activeStep, setActiveStep] = React.useState<number>(0);
  const [spectrumBars, setSpectrumBars] = React.useState<number[]>(new Array(16).fill(18));
  const winampRef = React.useRef<WinampState>(winampState);
  React.useEffect(() => {
    winampRef.current = winampState;
  }, [winampState]);

  // 2. Clippy 1997 <-> 2026 Pomodoro Focus Guard State
  const [clippyState, setClippyState] = React.useState<ClippyState>({
    mode: 'idle',
    minutesLeft: 25,
    secondsLeft: 0,
    isRunning: false,
    focusDurationMins: 25,
    completedSprints: 0,
    xp: 120,
    petEnergy: 85,
    blockInterruptions: true,
    tasks: [
      { id: '1', text: 'Ship Kiroween live demo on Vercel', done: false },
      { id: '2', text: 'Record 3-minute walkthrough video', done: false },
    ],
    lastEvent: 'Flow Shield active. Start a sprint to earn XP!',
  });

  // 3. Flash 2001 <-> 2026 60fps Symplectic Arcade State
  const [flashState, setFlashState] = React.useState<FlashPhysicsState>({
    gravity: 60,
    launchSpeed: 210,
    restitution: 1.0,
    isPlaying: true,
    legacyTimestepMs: 33,
    score: 0,
    bricksRemaining: 18,
    legacyDriftPx: 0,
    ballX: 200,
    ballY: 130,
  });
  const [paddleX, setPaddleX] = React.useState<number>(50);
  const [flashResetTick, setFlashResetTick] = React.useState<number>(0);

  // 4. Custom AST-Parsed Program State
  const [customProgram, setCustomProgram] = React.useState<CustomProgram>(() =>
    parseLegacyProgram(PRESETS['custom-sandbox'].legacyCodeSnippet, 'CompoundGrowth.bas')
  );
  const [customEnv, setCustomEnv] = React.useState<Record<string, number>>(() => ({
    principal: 50000,
    rate: 7.25,
  }));

  // Real-time Winamp Sequencer & Audio Engine Loop
  React.useEffect(() => {
    sound.setEq(winampState.eqBass, winampState.eqMid, winampState.eqTreble);
  }, [winampState.eqBass, winampState.eqMid, winampState.eqTreble]);

  React.useEffect(() => {
    const active = activePresetId === 'winamp-studio' && winampState.isPlaying;
    sound.setFocusBinaural(winampState.focusHz, active);
    return () => {
      if (!active) sound.stopFocusBinaural();
    };
  }, [activePresetId, winampState.isPlaying, winampState.focusHz]);

  React.useEffect(() => {
    if (activePresetId !== 'winamp-studio' || !winampState.isPlaying) {
      return;
    }

    const stepMs = (60 / winampState.bpm / 2) * 1000;
    let stepCursor = 0;

    const seqTimer = setInterval(() => {
      const st = winampRef.current;
      const kick = st.steps[0][stepCursor];
      const snare = st.steps[1][stepCursor];
      const chord = st.steps[2][stepCursor];

      sound.playSequencerStep(kick, snare, chord, stepCursor, st.reverbMix);
      setActiveStep(stepCursor);
      stepCursor = (stepCursor + 1) % 8;
    }, stepMs);

    const specTimer = setInterval(() => {
      setSpectrumBars(sound.getSpectrumBars(16));
    }, 55);

    return () => {
      clearInterval(seqTimer);
      clearInterval(specTimer);
    };
  }, [activePresetId, winampState.isPlaying, winampState.bpm]);

  // Real-time Pomodoro Countdown Timer
  React.useEffect(() => {
    if (!clippyState.isRunning) return;
    const timer = setInterval(() => {
      setClippyState((prev) => {
        if (!prev.isRunning) return prev;
        if (prev.secondsLeft > 0) {
          return { ...prev, secondsLeft: prev.secondsLeft - 1 };
        }
        if (prev.minutesLeft > 0) {
          return { ...prev, minutesLeft: prev.minutesLeft - 1, secondsLeft: 59 };
        }
        // Sprint finished!
        sound.playVictory();
        const xpGain = evaluateClippyRules(
          prev.focusDurationMins,
          prev.blockInterruptions,
          prev.completedSprints
        ).xpPerSprint;
        return {
          ...prev,
          isRunning: false,
          mode: 'idle',
          minutesLeft: prev.focusDurationMins,
          secondsLeft: 0,
          completedSprints: prev.completedSprints + 1,
          xp: prev.xp + xpGain,
          petEnergy: Math.min(100, prev.petEnergy + 15),
          lastEvent: `Focus Sprint complete! +${xpGain} XP awarded.`,
        };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [clippyState.isRunning]);

  const activePreset = PRESETS[activePresetId];

  // Calculate real live drift % for the Invariance Sentinel
  const liveDriftPct = React.useMemo(() => {
    if (activePresetId === 'winamp-studio') {
      const dsp = computeWinampDsp(winampState.bpm, winampState.eqBass, winampState.focusHz);
      return Number(((dsp.stepTimingDriftMs / dsp.stepIntervalMs) * 100).toFixed(4));
    }
    if (activePresetId === 'clippy-focus') {
      return evaluateClippyRules(
        clippyState.focusDurationMins,
        clippyState.blockInterruptions,
        clippyState.completedSprints
      ).interruptionPenaltyPct;
    }
    if (activePresetId === 'flash-physics') {
      return simulatePhysicsStepParity(
        120,
        -flashState.launchSpeed,
        flashState.gravity,
        flashState.legacyTimestepMs / 1000
      ).energyDriftPct;
    }
    const cmp = runCustomProgramComparison(customProgram, customEnv, false);
    return Number(cmp.maxDriftPct.toFixed(4));
  }, [activePresetId, winampState, clippyState, flashState, customProgram, customEnv]);

  const handleToggleSound = () => {
    const next = !soundEnabled;
    sound.enabled = next;
    setSoundEnabled(next);
    if (!next) {
      sound.stopFocusBinaural();
    } else {
      sound.playKeyClick();
    }
  };

  const handleSelectPreset = (id: PresetId) => {
    sound.playEraTransition();
    if (id !== 'winamp-studio') {
      sound.stopFocusBinaural();
    }
    setActivePresetId(id);
    setAnomalyDetected(false);
  };

  const handleCustomUpload = (code: string, name: string) => {
    sound.playEraTransition();
    const parsed = parseLegacyProgram(code, name);
    const nextEnv: Record<string, number> = {};
    parsed.variables.forEach((v) => {
      nextEnv[v.name] = v.defaultValue;
    });
    setCustomProgram(parsed);
    setCustomEnv(nextEnv);
    setActivePresetId('custom-sandbox');
    setAnomalyDetected(false);
    setIsScanning(true);
  };

  const handleFlashDriftUpdate = React.useCallback(
    (_driftPx: number, _legacyY: number, scoreDelta: number, bricks: number) => {
      if (scoreDelta > 0) {
        setFlashState((prev) => ({
          ...prev,
          score: prev.score + scoreDelta,
          bricksRemaining: bricks,
        }));
      }
    },
    []
  );

  return (
    <div className="min-h-screen flex flex-col bg-zinc-950 text-zinc-100 selection:bg-purple-600 selection:text-white font-sans antialiased">
      {/* 1. Header */}
      <Header
        onOpenSpecs={() => setShowSpecsModal(true)}
        onOpenExport={() => setShowExportModal(true)}
        isAutoHealing={isHealing}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
      />

      {/* 2. Studio Artifact Toolbar */}
      <StudioToolbar
        activePresetId={activePresetId}
        onSelectPreset={handleSelectPreset}
        onDecompile={() => {
          sound.playEraTransition();
          setIsScanning(true);
          setAnomalyDetected(false);
        }}
        isScanning={isScanning}
        onCustomUpload={handleCustomUpload}
      />

      {/* 3. Real-Time Invariance Sentinel */}
      <ParitySentinel
        anomalyDetected={anomalyDetected}
        liveDriftPct={liveDriftPct}
        onInduceChaos={() => setAnomalyDetected(true)}
        onAutoHeal={() => {
          setIsHealing(true);
          setTimeout(() => {
            if (activePresetId === 'clippy-focus') {
              setClippyState((prev) => ({
                ...prev,
                blockInterruptions: true,
                lastEvent: 'Kiro Flow Shield patched 1997 popup defect!',
              }));
            }
            setAnomalyDetected(false);
            setIsHealing(false);
          }, 900);
        }}
        isHealing={isHealing}
        speedup={activePresetId === 'winamp-studio' ? 32.0 : activePresetId === 'flash-physics' ? 28.4 : 41.2}
      />

      {/* 4. Main Dual-State Lockstep Workstation */}
      <main className="flex-1 px-4 lg:px-6 py-5 max-w-7xl mx-auto w-full">
        <div className="flex items-center justify-between mb-3 text-xs">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-3.5 h-3.5 text-zinc-400" />
            <span className="font-semibold text-zinc-200">
              {activePreset.name} ({activePreset.year})
            </span>
            <span className="text-zinc-500 font-mono text-[11px] hidden sm:inline">
              — {activePreset.tagline}
            </span>
          </div>
          <div className="text-[11px] text-zinc-500 font-mono hidden md:block">
            Dual-Runtime Lockstep Active
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 min-h-[480px]">
          <LegacyViewport
            presetId={activePresetId}
            winampState={winampState}
            onWinampChange={setWinampState}
            activeStep={activeStep}
            spectrumBars={spectrumBars}
            clippyState={clippyState}
            onClippyChange={setClippyState}
            flashState={flashState}
            onFlashChange={setFlashState}
            paddleX={paddleX}
            onPaddleMove={setPaddleX}
            flashResetTick={flashResetTick}
            customProgram={customProgram}
            customEnv={customEnv}
            onCustomEnvChange={setCustomEnv}
            onCustomProgramChange={setCustomProgram}
            isCrtEnabled={isCrtEnabled}
            onToggleCrt={() => setIsCrtEnabled(!isCrtEnabled)}
            onFlashDriftUpdate={handleFlashDriftUpdate}
          />

          <ModernViewport
            presetId={activePresetId}
            winampState={winampState}
            onWinampChange={setWinampState}
            activeStep={activeStep}
            clippyState={clippyState}
            onClippyChange={setClippyState}
            flashState={flashState}
            onFlashChange={setFlashState}
            paddleX={paddleX}
            onPaddleMove={setPaddleX}
            flashResetTick={flashResetTick}
            onResetFlash={() => {
              setFlashState((prev) => ({ ...prev, score: 0, bricksRemaining: 18 }));
              setFlashResetTick((t) => t + 1);
            }}
            customProgram={customProgram}
            customEnv={customEnv}
            onCustomEnvChange={setCustomEnv}
            anomalyDetected={anomalyDetected}
          />
        </div>

        {/* 5. Docked Workstation Tabs */}
        <div className="mt-7">
          <div className="flex items-center gap-2 border-b border-zinc-800 pb-px mb-4">
            <button
              onClick={() => setActiveTab('tests')}
              className={`flex items-center gap-2 px-3 py-2 text-xs font-medium border-b-2 transition-all ${
                activeTab === 'tests'
                  ? 'border-purple-500 text-zinc-100 font-semibold'
                  : 'border-transparent text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <CheckSquare className="w-3.5 h-3.5 text-emerald-400" />
              <span>Live Verification Suite</span>
            </button>

            <button
              onClick={() => setActiveTab('diff')}
              className={`flex items-center gap-2 px-3 py-2 text-xs font-medium border-b-2 transition-all ${
                activeTab === 'diff'
                  ? 'border-purple-500 text-zinc-100 font-semibold'
                  : 'border-transparent text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <Code2 className="w-3.5 h-3.5 text-zinc-400" />
              <span>AST Code & Bug-Fix Diff</span>
            </button>
          </div>

          {activeTab === 'tests' && <ParityTestRunner />}
          {activeTab === 'diff' && (
            <CodeComparator preset={activePreset} customProgram={customProgram} />
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-zinc-900 bg-zinc-950 px-6 py-4 text-xs text-zinc-600 font-mono flex flex-col sm:flex-row items-center justify-between gap-2">
        <div>PHANTASM — Built for the Kiroween Devpost Challenge</div>
        <div className="flex items-center gap-3 text-zinc-500">
          <span>Resurrecting Iconic Software</span>
          <span>•</span>
          <span>Real AST & Dual-Runtime Engine</span>
        </div>
      </footer>

      {isScanning && (
        <SpectralScanner
          preset={activePreset}
          customProgram={customProgram}
          onComplete={() => setIsScanning(false)}
        />
      )}

      {showSpecsModal && <SpecsModal onClose={() => setShowSpecsModal(false)} />}

      {showExportModal && (
        <ExportModal
          preset={activePreset}
          customProgram={customProgram}
          onClose={() => setShowExportModal(false)}
        />
      )}
    </div>
  );
}

export default App;
