import React from 'react';
import { X, Zap, Shield, Flame, AlertCircle } from 'lucide-react';

interface HelpModalProps {
  onClose: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ onClose }) => {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 z-40 select-none animate-in fade-in duration-150">
      <div className="max-w-lg w-full bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl p-6 flex flex-col relative max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4 sticky top-0 bg-slate-900 z-10">
          <div>
            <h3 className="text-xl font-black text-slate-100 font-display tracking-wider">
              COMBAT MANUAL
            </h3>
            <p className="text-xs text-slate-400">Rules of Engagement on the Hex Platform</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sections */}
        <div className="flex flex-col gap-4 text-left text-xs leading-relaxed text-slate-300">
          {/* Core Rule */}
          <div className="bg-cyan-500/10 border border-cyan-500/30 p-3.5 rounded-xl">
            <h4 className="font-bold text-cyan-300 font-display uppercase tracking-wider mb-1 flex items-center gap-1.5 text-xs">
              <AlertCircle className="w-4 h-4 text-cyan-400 shrink-0" />
              SUMO OBJECTIVE: NO HEALTH BARS
            </h4>
            <p className="text-slate-300">
              There is no HP. You only win by forcing rival mechs off the platform or by dropping tiles beneath them into the abyss. Last mech standing wins.
            </p>
          </div>

          {/* Hex Platform Hazard */}
          <div className="bg-slate-950/60 border border-slate-800 p-3.5 rounded-xl">
            <h4 className="font-bold text-amber-400 font-display uppercase tracking-wider mb-1">
              THE COLLAPSING ARENA
            </h4>
            <ul className="list-disc pl-4 space-y-1 text-slate-400">
              <li><strong className="text-slate-200">Driving Cracks Tiles:</strong> Passing or resting on an intact tile triggers its crack timer.</li>
              <li><strong className="text-slate-200">Red Warning:</strong> Cracked tiles pulse red and plummet into the abyss after 2.0s!</li>
              <li><strong className="text-slate-200">Ring Collapse:</strong> Every 6.5s, the outermost intact hex ring destabilizes and falls.</li>
            </ul>
          </div>

          {/* The 3 Abilities */}
          <div className="grid grid-cols-1 gap-2.5">
            <div className="p-3 bg-slate-950/60 border border-cyan-500/30 rounded-xl">
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-cyan-400 font-display flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5" />
                  DIRECTIONAL CHARGE
                </span>
                <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-slate-800 text-cyan-300 rounded border border-slate-700 font-bold">
                  SPACE
                </kbd>
              </div>
              <p className="text-slate-400">
                Rocket forward at 21 m/s. Applies massive knockback. If you miss, you suffer a 0.55s recovery penalty where steering is reduced by 70%.
              </p>
            </div>

            <div className="p-3 bg-slate-950/60 border border-amber-500/30 rounded-xl">
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-amber-400 font-display flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" />
                  KINETIC SHIELD PARRY
                </span>
                <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-slate-800 text-amber-300 rounded border border-slate-700 font-bold">
                  SHIFT or E
                </kbd>
              </div>
              <p className="text-slate-400">
                Deploys a 0.35s parry barrier. If an enemy charges into your shield, they are thrown backward 19 m/s in stagger, while you remain firmly planted!
              </p>
            </div>

            <div className="p-3 bg-slate-950/60 border border-rose-500/30 rounded-xl">
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-rose-400 font-display flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5" />
                  EMP STOMP
                </span>
                <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-slate-800 text-rose-300 rounded border border-slate-700 font-bold">
                  Q or F
                </kbd>
              </div>
              <p className="text-slate-400">
                Emits a radial 2m shockwave that pushes nearby enemies, cracks all intact tiles around you, and accelerates already cracked tiles to drop in just 0.35s!
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <button
          onClick={onClose}
          className="mt-5 w-full py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-slate-200 font-semibold text-xs transition-all cursor-pointer"
        >
          GOT IT, RETURN TO BATTLE
        </button>
      </div>
    </div>
  );
};
