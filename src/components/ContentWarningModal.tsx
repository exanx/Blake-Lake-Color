import React, { useState } from 'react';
import { AlertTriangle, Check } from 'lucide-react';

interface ContentWarningModalProps {
  onAccept: () => void;
}

export const ContentWarningModal: React.FC<ContentWarningModalProps> = ({ onAccept }) => {
  const [declined, setDeclined] = useState(false);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#050608]/96 p-3 sm:p-4 text-[#E8E6E1]">
      <div className="max-h-[92dvh] w-full max-w-sm overflow-y-auto vhs-scroll border border-[#2C3540] bg-[#090B0E] p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-3 border-b border-[#1E242B] pb-2.5">
          <h1 className="font-display text-2xl font-semibold text-white">Content Warning</h1>
          <AlertTriangle className="h-4 w-4 shrink-0 text-[#F59E0B]" />
        </div>

        {declined ? (
          <div className="space-y-3">
            <p className="text-xs leading-relaxed text-[#D1D5DB]">
              Playback paused. Continue only if you are comfortable with flashing lights and intense horror.
            </p>
            <button
              type="button"
              onClick={() => setDeclined(false)}
              className="min-h-[40px] border border-[#2C3540] bg-[#14181F] px-4 py-2 font-mono-osd text-xs text-white hover:border-[#F59E0B] hover:bg-[#1E242B]"
            >
              Back
            </button>
          </div>
        ) : (
          <>
            <p className="text-xs leading-relaxed text-[#D1D5DB]">
              Contains camcorder strobe flashes, sudden loud 3D audio, and psychological horror.
              Reduced Flash and Master Volume options are available in Settings.
            </p>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDeclined(true)}
                className="min-h-[40px] border border-[#232A33] bg-[#050608] px-3.5 py-2 font-mono-osd text-xs text-[#9CA3AF] hover:border-[#2C3540] hover:text-white whitespace-nowrap shrink-0"
              >
                Exit
              </button>
              <button
                type="button"
                onClick={onAccept}
                className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#E53935] bg-[#E53935] px-4 py-2 font-mono-osd text-xs font-semibold text-white hover:bg-[#DC2626] whitespace-nowrap shrink-0"
              >
                <Check className="h-3.5 w-3.5" />
                Continue
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
