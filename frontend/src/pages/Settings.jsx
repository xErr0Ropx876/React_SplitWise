import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function Settings() {
  const { darkMode, toggleTheme } = useTheme();

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <span className="nb-badge bg-butter text-ink mb-2">PREFERENCES</span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold">Settings</h1>
        <p className="text-sm text-muted mt-1">Customize your SplitWise+ experience.</p>
      </div>

      <div className="nb-card p-6 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="font-serif text-lg font-bold">Appearance Theme</h3>
            <p className="text-xs text-muted">
              Switch between Warm Cream Editorial and Dark mode
            </p>
          </div>
          <button type="button" onClick={toggleTheme} className="nb-btn bg-paper text-ink">
            {darkMode ? (
              <>
                <Sun className="w-4 h-4" /> Cream Mode
              </>
            ) : (
              <>
                <Moon className="w-4 h-4" /> Dark Mode
              </>
            )}
          </button>
        </div>

        <div className="pt-5 border-t-2 border-ink flex items-center justify-between gap-4">
          <div>
            <h3 className="font-serif text-lg font-bold">Primary Currency</h3>
            <p className="text-xs text-muted">
              All financial calculations use integer paise (INR ₹) for exact precision
            </p>
          </div>
          <span className="nb-badge bg-mint text-ink">INR (₹)</span>
        </div>
      </div>
    </div>
  );
}
