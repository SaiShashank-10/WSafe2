import React, { useState, useEffect } from 'react';
import { AppMode } from '../types';

interface DiscreetModeProps {
  onExit: () => void;
  setAppMode: (mode: AppMode) => void;
}

export const DiscreetMode: React.FC<DiscreetModeProps> = ({ onExit, setAppMode }) => {
  const [tapCount, setTapCount] = useState(0);

  useEffect(() => {
    let timer: any;
    if (tapCount > 0) {
        timer = setTimeout(() => setTapCount(0), 800); // Reset taps if not fast enough
    }
    if (tapCount >= 2) {
        onExit();
    }
    return () => clearTimeout(timer);
  }, [tapCount, onExit]);

  const handleTap = () => {
    setTapCount(c => c + 1);
  };

  const handlePanic = () => {
      // Long press or special area for SOS
      if (navigator.vibrate) navigator.vibrate(200);
      setAppMode(AppMode.EMERGENCY);
  };

  return (
    <div 
        onClick={handleTap}
        className="fixed inset-0 z-[100] bg-black cursor-none select-none touch-none flex flex-col items-center justify-center text-center overflow-hidden"
    >
        {/* Fake Lock Screen UI - Very subtle to look off but powered on */}
        <div className="text-gray-600 font-sans font-thin tracking-widest text-6xl opacity-20 select-none pointer-events-none">
            {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}
        </div>
        
        <div className="absolute bottom-10 text-gray-800 text-xs opacity-20">
            Double tap to wake
        </div>

        {/* Hidden SOS Trigger Zone (Invisible) */}
        <div 
            onContextMenu={(e) => { e.preventDefault(); handlePanic(); }}
            onTouchStart={(e) => {
                // Logic for long press could go here
            }}
            className="absolute top-0 right-0 w-24 h-24 z-50"
        ></div>
    </div>
  );
};
