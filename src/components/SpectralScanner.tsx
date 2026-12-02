import React from 'react';
import { Cpu, ShieldCheck, FileText, X } from 'lucide-react';
import type { LegacyAppPreset, CustomProgram } from '../types';
import { inspectProgramAst } from '../core/legacyInterpreter';

interface SpectralScannerProps {
  preset: LegacyAppPreset;
  customProgram?: CustomProgram;
  onComplete: () => void;
}

export const SpectralScanner: React.FC<SpectralScannerProps> = ({
  preset,
  customProgram,
  onComplete,
}) => {
  const isCustom = preset.id === 'custom-sandbox' && customProgram;
  const source = isCustom ? customProgram.rawSource : preset.legacyCodeSnippet;
  const filename = isCustom ? customProgram.filename : `${preset.id}.${preset.year}`;

  const report = React.useMemo(
    () => inspectProgramAst(source, filename),
    [source, filename]
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="max-w-2xl w-full bg-zinc-900 border border-zinc-700 rounded-xl p-5 shadow-2xl font-mono">
        {/* Title */}
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-purple-400" />
            <h3 className="text-xs font-semibold text-zinc-100 uppercase tracking-wider m-0">
              Live AST Decompilation Report — {preset.name}
            </h3>
          </div>
          <button
            onClick={onComplete}
            className="text-zinc-500 hover:text-zinc-200 p-1 rounded hover:bg-zinc-800"
            aria-label="Close AST report"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Real Parsed Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 text-xs">
          <div className="bg-zinc-950 border border-zinc-800 rounded-lg p-2.5">
            <span className="text-[10px] text-zinc-500 block">DIALECT</span>
            <span className="text-purple-300 font-semibold">{report.dialect}</span>
          </div>
          <div className="bg-zinc-950 border border-zinc-800 rounded-lg p-2.5">
            <span className="text-[10px] text-zinc-500 block">LEGACY PRECISION</span>
            <span className="text-amber-400 font-semibold">{report.precisionMode}</span>
          </div>
          <div className="bg-zinc-950 border border-zinc-800 rounded-lg p-2.5">
            <span className="text-[10px] text-zinc-500 block">TOKENS SCANNED</span>
            <span className="text-zinc-100 font-semibold tabular-nums">{report.tokenCount}</span>
          </div>
          <div className="bg-zinc-950 border border-zinc-800 rounded-lg p-2.5">
            <span className="text-[10px] text-zinc-500 block">AST NODES</span>
            <span className="text-emerald-400 font-semibold tabular-nums">{report.astNodeCount}</span>
          </div>
        </div>

        {/* Token Stream + Extracted Formulas */}
        <div className="mt-3 p-3.5 rounded-lg bg-zinc-950 border border-zinc-800/80 max-h-60 overflow-y-auto text-xs space-y-2.5">
          <div>
            <div className="text-[10px] text-zinc-500 mb-1">TOKEN STREAM PREVIEW:</div>
            <div className="flex flex-wrap gap-1">
              {report.sampleTokens.map((tok, i) => (
                <span
                  key={i}
                  className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-300"
                >
                  <span className="text-purple-400">{tok.type}</span>:{tok.value || 'EOF'}
                </span>
              ))}
            </div>
          </div>

          <div className="border-t border-zinc-900 pt-2">
            <div className="text-[10px] text-zinc-500 mb-1">
              EXTRACTED SYMBOLS ({report.variables.length}):
            </div>
            <div className="text-emerald-400 text-[11px]">
              {report.variables.join(', ') || 'none'}
            </div>
          </div>

          <div className="border-t border-zinc-900 pt-2">
            <div className="text-[10px] text-zinc-500 mb-1">
              AST FORMULA NODES ({report.formulas.length}):
            </div>
            <div className="space-y-1">
              {report.formulas.map((f) => (
                <div key={f.name} className="flex justify-between text-[11px] text-zinc-300">
                  <span className="truncate max-w-[78%]">
                    <span className="text-amber-300">{f.name}</span> = {f.expression}
                  </span>
                  <span className="text-zinc-500">{f.nodeCount} nodes</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-3 pt-3 border-t border-zinc-800 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-emerald-400 text-[11px]">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span className="flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-zinc-400" />
              <span className="text-zinc-400">Spec: .kiro/specs/core-engine.spec.md</span>
            </span>
          </div>
          <button
            onClick={onComplete}
            className="px-3.5 py-1.5 rounded-md bg-zinc-100 hover:bg-white text-zinc-950 font-sans font-medium text-xs"
          >
            Continue to Dual Mirror
          </button>
        </div>
      </div>
    </div>
  );
};
