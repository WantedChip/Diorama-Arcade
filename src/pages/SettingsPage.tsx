import React, { useEffect } from 'react';
import SettingsForm from '../components/SettingsForm';
import { Sliders } from 'lucide-react';

export const SettingsPage: React.FC = () => {
  useEffect(() => {
    document.title = 'Calibration Bench — Diorama Arcade';
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-8 text-center max-w-xl mx-auto">
        <div className="inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-widest text-[#ff9f1c] mb-2">
          <Sliders className="h-3.5 w-3.5" />
          <span>CALIBRATION BENCH // INDEX 03</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#f1f5f9]">
          Hardware Calibration
        </h1>
        <p className="font-sans text-xs sm:text-sm text-[#94a3b8] mt-1.5">
          Master audio mixing, kinetic camera trauma multipliers, and accessibility profiles across all four diorama environments.
        </p>
      </div>

      <SettingsForm />
    </div>
  );
};

export default SettingsPage;
