import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({ isOpen, onClose, title, children, maxWidth = 'max-w-lg' }) {
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', onKeyDown);
    }
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/70">
      <div
        className={`w-full ${maxWidth} bg-paper dark:bg-[#302E29] rounded-[4px] shadow-nb-lg dark:shadow-[5px_5px_0px_#0D0C0B] border-2 border-ink dark:border-[#777166] overflow-hidden max-h-[90vh] flex flex-col text-ink dark:text-[#E5DED1]`}
      >
        <div className="flex items-center justify-between px-6 py-4 bg-butter dark:bg-[#34312C] border-b-2 border-ink dark:border-[#777166]">
          <h2 className="font-serif text-xl font-bold text-ink dark:text-[#F5F0E6]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-[4px] border-[1.5px] border-ink dark:border-[#777166] bg-paper dark:bg-[#2C2A26] text-ink dark:text-[#F5F0E6] hover:bg-coral hover:text-ink transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
