import React from 'react';
import { PRESETS } from '../core/presets';
import type { PresetId } from '../types';
import { Play, UploadCloud, Disc, Paperclip, Headphones, Terminal } from 'lucide-react';
import { sound } from '../core/sound';

interface StudioToolbarProps {
  activePresetId: PresetId;
  onSelectPreset: (id: PresetId) => void;
  onDecompile: () => void;
  isScanning: boolean;
  onCustomUpload: (code: string, name: string) => void;
}

const SAMPLE_SCRIPTS = [
  {
    label: 'VB6 Compound Growth',
    filename: 'CompoundGrowth.bas',
    code: `' Visual Basic 6.0 Currency Engine
Dim principal As Currency
Dim rate As Double
Dim years As Double
principal = 25000
rate = 8.5
years = 6
futureValue = principal * (1 + rate / 100) ^ years`,
  },
  {
    label: 'Pascal Kinetic Energy',
    filename: 'KineticEnergy.pas',
    code: `PROGRAM Kinetic;
VAR
  mass, velocity: Real;
BEGIN
  mass := 12;
  velocity := 25;
  joules := 0.5 * mass * (velocity ^ 2);
END.`,
  },
  {
    label: 'Flash Gravity Drop',
    filename: 'GravityDrop.as',
    code: `// ActionScript 2.0 Projectile
var height:Number = 180;
var gravity:Number = 9.81;
impactTime = Sqrt((2 * height) / gravity);
impactSpeed = gravity * impactTime;`,
  },
  {
    label: 'VB6 IF/ELSE Tier',
    filename: 'DiscountTier.bas',
    code: `' Conditional Pricing Rule (VB6)
Dim spend As Currency
spend = 650
IF spend >= 500 THEN discount = spend * 0.15 ELSE discount = spend * 0.05
netTotal = spend - discount`,
  },
];

export const StudioToolbar: React.FC<StudioToolbarProps> = ({
  activePresetId,
  onSelectPreset,
  onDecompile,
  isScanning,
  onCustomUpload,
}) => {
  const [showCustomModal, setShowCustomModal] = React.useState(false);
  const [customInput, setCustomInput] = React.useState(SAMPLE_SCRIPTS[0].code);
  const [customName, setCustomName] = React.useState(SAMPLE_SCRIPTS[0].filename);

  const mainPresets = [
    PRESETS['winamp-studio'],
    PRESETS['clippy-focus'],
    PRESETS['flash-physics'],
    PRESETS['custom-sandbox'],
  ];
  const activePreset = PRESETS[activePresetId];

  const handleCustomSubmit = () => {
    if (!customInput.trim()) return;
    onCustomUpload(customInput, customName);
    setShowCustomModal(false);
  };

  return (
    <div className="border-b border-zinc-800/80 bg-zinc-950 px-4 lg:px-6 py-2.5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-2.5">
      {/* Left: Segmented Famous Dead-Tech Switcher */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-zinc-900/90 border border-zinc-800 shrink-0">
        {mainPresets.map((preset) => {
          const isActive = preset.id === activePresetId;
          const Icon =
            preset.id === 'winamp-studio'
              ? Headphones
              : preset.id === 'clippy-focus'
              ? Paperclip
              : preset.id === 'flash-physics'
              ? Disc
              : Terminal;

          return (
            <button
              key={preset.id}
              onClick={() => {
                sound.playEraTransition();
                onSelectPreset(preset.id);
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs whitespace-nowrap shrink-0 transition-all ${
                isActive
                  ? 'bg-zinc-800 text-zinc-100 font-medium shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-purple-400' : 'text-zinc-500'}`} />
              <span className="flex items-baseline gap-1">
                <span>{preset.name}</span>
                <span className="text-[10px] font-mono text-zinc-500">
                  '{preset.year.toString().slice(-2)}
                </span>
              </span>
            </button>
          );
        })}

        <button
          onClick={() => setShowCustomModal(true)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs whitespace-nowrap shrink-0 text-purple-300 hover:text-white hover:bg-purple-950/60 border border-transparent hover:border-purple-700/50 transition-colors"
          title="Paste & parse custom legacy code"
        >
          <UploadCloud className="w-3.5 h-3.5 shrink-0" />
          <span>Paste Code</span>
        </button>
      </div>

      {/* Right: Architecture Badge & Decompile Action */}
      <div className="flex items-center gap-3 w-full lg:w-auto justify-between lg:justify-end min-w-0">
        <div className="text-right hidden xl:block max-w-[230px]">
          <div className="text-[11px] text-zinc-300 font-medium truncate">
            {activePreset.originalStack.split('/')[0]}
          </div>
          <div className="text-[10px] text-zinc-500 font-mono truncate">
            ➔ {activePreset.modernTargetStack.split('+')[0]}
          </div>
        </div>

        <button
          onClick={() => {
            sound.playEraTransition();
            onDecompile();
          }}
          disabled={isScanning}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium text-white whitespace-nowrap shrink-0 transition-all shadow-sm ${
            isScanning
              ? 'bg-purple-900/60 cursor-wait text-purple-200'
              : 'bg-purple-600 hover:bg-purple-500 active:scale-95'
          }`}
        >
          <Play className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : 'fill-current'}`} />
          <span>{isScanning ? 'Decompiling AST...' : 'Inspect Decompile'}</span>
        </button>
      </div>

      {/* Custom Legacy Code Parser Modal */}
      {showCustomModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="max-w-xl w-full bg-zinc-900 border border-zinc-700 rounded-xl p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <h3 className="text-sm font-semibold text-zinc-100 m-0">
                Real AST Legacy Code Parser
              </h3>
              <button
                onClick={() => setShowCustomModal(false)}
                className="text-zinc-500 hover:text-zinc-300 text-sm"
              >
                ✕
              </button>
            </div>

            {/* Quick Sample Loaders */}
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-zinc-400 mr-1">Load sample:</span>
              {SAMPLE_SCRIPTS.map((sample) => (
                <button
                  key={sample.filename}
                  onClick={() => {
                    setCustomName(sample.filename);
                    setCustomInput(sample.code);
                  }}
                  className="px-2 py-1 rounded text-[11px] font-mono bg-zinc-950 hover:bg-zinc-800 text-purple-300 border border-zinc-800"
                >
                  {sample.label}
                </button>
              ))}
            </div>

            <div className="mt-3 space-y-3">
              <div>
                <label className="text-xs text-zinc-400 block mb-1">Filename:</label>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-3 py-1.5 text-xs text-zinc-200 font-mono focus:border-purple-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-400 block mb-1">
                  Legacy Source (VB6, Turbo Pascal, ActionScript, Math):
                </label>
                <textarea
                  rows={8}
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-md p-3 text-xs text-emerald-400 font-mono focus:border-purple-500 focus:outline-none resize-none"
                />
              </div>
            </div>

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                onClick={() => setShowCustomModal(false)}
                className="px-3 py-1.5 rounded-md text-xs text-zinc-400 hover:text-zinc-200"
              >
                Cancel
              </button>
              <button
                onClick={handleCustomSubmit}
                className="px-3.5 py-1.5 rounded-md text-xs font-medium text-white bg-purple-600 hover:bg-purple-500 shadow-sm"
              >
                Parse & Run Live Mirror
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
