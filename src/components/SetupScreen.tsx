import React, { useState } from 'react';
import { Play } from 'lucide-react';

interface SetupProps {
  folderId: string;
  onStart: (config: {
    sheetName: string;
    startQ: number;
    endQ: number;
    folderId: string;
  }) => void;
  onCancel: () => void;
}

export const SetupScreen: React.FC<SetupProps> = ({ folderId, onStart, onCancel }) => {
  const [sheetName, setSheetName] = useState('New Session');
  const [startQ, setStartQ] = useState(1);
  const [endQ, setEndQ] = useState(50);

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="glass-panel w-full max-w-md p-8 rounded-2xl space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold tracking-tighter text-white uppercase">New Sheet</h1>
          <p className="text-slate-400 text-sm tracking-widest uppercase font-mono">Configure Question Range</p>
        </div>

        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] uppercase tracking-[0.2em] text-cyan-400 font-bold">Sheet Name</label>
            <input
              type="text"
              value={sheetName}
              onChange={(e) => setSheetName(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 transition-all font-mono"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-[0.2em] text-cyan-400 font-bold">Start Q#</label>
              <input
                type="number"
                value={startQ}
                onChange={(e) => setStartQ(parseInt(e.target.value) || 1)}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-cyan-500/50 font-mono"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-[0.2em] text-cyan-400 font-bold">End Q#</label>
              <input
                type="number"
                value={endQ}
                onChange={(e) => setEndQ(parseInt(e.target.value) || 1)}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-cyan-500/50 font-mono"
              />
            </div>
          </div>

          <div className="flex space-x-4">
            <button
              onClick={onCancel}
              className="flex-1 py-4 bg-white/5 hover:bg-white/10 text-slate-400 rounded-xl font-bold uppercase tracking-widest transition-all"
            >
              Cancel
            </button>
            <button
              onClick={() => onStart({ sheetName, startQ, endQ, folderId })}
              className="flex-2 py-4 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-bold uppercase tracking-widest transition-all flex items-center justify-center space-x-2 cyan-glow"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Initialize</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
