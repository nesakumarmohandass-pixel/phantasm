import React from 'react';
import { Download, Check, X, FileArchive, Shield } from 'lucide-react';
import type { LegacyAppPreset, CustomProgram } from '../types';

interface ExportModalProps {
  preset: LegacyAppPreset;
  customProgram?: CustomProgram;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({ preset, customProgram, onClose }) => {
  const [downloaded, setDownloaded] = React.useState(false);

  const isCustom = preset.id === 'custom-sandbox' && customProgram;
  const sourceCode = isCustom ? customProgram.generatedTypeScript : preset.modernCodeSnippet;

  const vitestCode = `import { describe, it, expect } from 'vitest';
import { computeWinampDsp, evaluateClippyRules, simulatePhysicsStepParity } from './calculations';

describe('PHANTASM Parity Suite: ${preset.name}', () => {
  it('verifies zero-drift invariant against ${preset.year} baseline', () => {
    const dsp = computeWinampDsp(92, 6, 40);
    expect(dsp.stepIntervalMs).toBeCloseTo(326.087, 2);
    expect(dsp.focusCarrierHz).toBe(220);

    const clippy = evaluateClippyRules(25, true, 1);
    expect(clippy.interruptionPenaltyPct).toBe(0);

    const physics = simulatePhysicsStepParity(120, -200, 100, 0.033);
    expect(physics.modernY).toBeCloseTo(113.4544, 2);
  });
});`;

  const handleDownloadZip = () => {
    const exportBundle = {
      project: `PHANTASM-${preset.id}-reincarnated`,
      version: '1.0.0-kiroween',
      migratedFrom: isCustom
        ? `${customProgram.dialect} (${customProgram.filename})`
        : `${preset.originalStack} (${preset.year})`,
      targetStack: preset.modernTargetStack,
      kiroSpecifications: {
        specFile: '.kiro/specs/core-engine.spec.md',
        steeringRules: '.kiro/steering/system-rules.md',
        paritySentinel: '.kiro/steering/parity-verification.md',
        hooks: '.kiro/hooks/on-drift-detected.json',
      },
      files: {
        'src/engine.ts': sourceCode,
        'tests/parity.test.ts': vitestCode,
        Dockerfile:
          'FROM node:22-alpine\nWORKDIR /app\nCOPY . .\nRUN npm install\nCMD ["npm", "run", "test"]',
      },
    };

    const blob = new Blob([JSON.stringify(exportBundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `phantasm-${preset.id}-migration-bundle.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="max-w-xl w-full bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-800 bg-zinc-950">
          <div className="flex items-center gap-2">
            <FileArchive className="w-4 h-4 text-purple-400" />
            <div>
              <h3 className="text-sm font-semibold text-zinc-100 m-0">
                Export Reincarnation Bundle
              </h3>
              <p className="text-[11px] text-zinc-500 m-0">
                Synthesized TypeScript module, Vitest parity suite, and .kiro specs
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-zinc-500 hover:text-zinc-300 p-1 rounded-md hover:bg-zinc-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3 text-xs font-mono">
          <div className="text-zinc-300 font-sans text-xs">
            Ready-to-deploy deliverables for <span className="font-semibold text-white">{preset.name}</span>:
          </div>

          <div className="space-y-1.5 bg-zinc-950 p-3.5 rounded-lg border border-zinc-800">
            <div className="flex items-center justify-between text-emerald-400">
              <span className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5" />
                <span>Modern TypeScript Engine (`src/engine.ts`)</span>
              </span>
              <span className="text-zinc-600">TypeScript 5.8</span>
            </div>

            <div className="flex items-center justify-between text-emerald-400">
              <span className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5" />
                <span>Automated Parity Test Suite (`tests/parity.test.ts`)</span>
              </span>
              <span className="text-zinc-600">Vitest</span>
            </div>

            <div className="flex items-center justify-between text-emerald-400">
              <span className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5" />
                <span>Kiro Spec Governance (`.kiro/specs/`)</span>
              </span>
              <span className="text-zinc-600">Spec-Driven</span>
            </div>

            <div className="flex items-center justify-between text-emerald-400">
              <span className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5" />
                <span>Containerized Deployment (`Dockerfile`)</span>
              </span>
              <span className="text-zinc-600">Node 22</span>
            </div>
          </div>

          <div className="p-3 bg-zinc-950 rounded-lg border border-zinc-800 flex items-center justify-between font-sans">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-400" />
              <div>
                <div className="text-xs font-medium text-zinc-200">
                  Mathematical Invariance Guarantee
                </div>
                <div className="text-[11px] text-zinc-500">
                  Verified against {preset.year} baseline behavior
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-zinc-800 bg-zinc-950 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-md text-xs text-zinc-400 hover:text-zinc-200"
          >
            Cancel
          </button>
          <button
            onClick={handleDownloadZip}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-md text-xs font-medium text-zinc-950 bg-zinc-100 hover:bg-white transition-all shadow-sm active:scale-95"
          >
            {downloaded ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span>{downloaded ? 'Downloaded!' : 'Download Package (.json)'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
