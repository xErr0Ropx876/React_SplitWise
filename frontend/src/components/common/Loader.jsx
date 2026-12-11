import React from 'react';
import { Loader2 } from 'lucide-react';

export default function Loader({ label = 'Loading...', fullScreen = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 ${
        fullScreen ? 'min-h-screen bg-cream dark:bg-[#161614]' : 'py-12'
      }`}
    >
      <div className="w-12 h-12 bg-butter border-2 border-ink shadow-nb-sm rounded-[4px] flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-ink animate-spin" />
      </div>
      <p className="font-mono text-xs uppercase tracking-wider text-muted">{label}</p>
    </div>
  );
}
