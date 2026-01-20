import React, { useState, useEffect } from 'react';
import { Phone, PhoneOff, Mic, Volume2, Grid, Video } from 'lucide-react';

interface FakeCallProps {
  onEnd: () => void;
}

export const FakeCall: React.FC<FakeCallProps> = ({ onEnd }) => {
  const [callState, setCallState] = useState<'INCOMING' | 'ACTIVE'>('INCOMING');
  const [timer, setTimer] = useState(0);

  useEffect(() => {
    let interval: any;
    let vibrateInterval: any;

    if (callState === 'INCOMING') {
        // Vibrate in pattern (if supported)
        const vibrate = () => {
            if (navigator.vibrate) navigator.vibrate([500, 1000, 500, 1000]);
        };
        vibrate();
        vibrateInterval = setInterval(vibrate, 3000);
    } else if (callState === 'ACTIVE') {
        if (navigator.vibrate) navigator.vibrate(0); // Stop vibration
        interval = setInterval(() => {
            setTimer(t => t + 1);
        }, 1000);
    }

    return () => {
        clearInterval(interval);
        clearInterval(vibrateInterval);
        if (navigator.vibrate) navigator.vibrate(0);
    };
  }, [callState]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-gray-900 flex flex-col text-white overflow-hidden">
      {/* Background with blur effect */}
      <div className="absolute inset-0 z-0">
         <img src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=1000&auto=format&fit=crop" className="w-full h-full object-cover opacity-30 blur-xl scale-110" alt="blur bg" />
         <div className="absolute inset-0 bg-black/40"></div>
      </div>

      <div className="relative z-10 flex-1 flex flex-col items-center pt-20 px-8">
        <div className="flex flex-col items-center space-y-4">
            <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-white/20 shadow-2xl animate-pulse">
                <img src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=200&auto=format&fit=crop" className="w-full h-full object-cover" alt="Mom" />
            </div>
            <div className="text-center">
                <h2 className="text-3xl font-semibold tracking-wide">Mom</h2>
                <p className="text-gray-300 mt-2 text-lg">
                    {callState === 'INCOMING' ? 'mobile...' : formatTime(timer)}
                </p>
            </div>
        </div>

        {callState === 'ACTIVE' && (
            <div className="mt-auto mb-12 w-full max-w-xs grid grid-cols-3 gap-6">
                {[
                    { icon: Mic, label: 'Mute' },
                    { icon: Grid, label: 'Keypad' },
                    { icon: Volume2, label: 'Speaker' },
                    { icon: Video, label: 'FaceTime' },
                ].map((item, i) => (
                    <div key={i} className="flex flex-col items-center space-y-2">
                        <button className="w-14 h-14 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center hover:bg-white/20 transition-colors">
                            <item.icon size={24} />
                        </button>
                        <span className="text-xs text-gray-300">{item.label}</span>
                    </div>
                ))}
            </div>
        )}
      </div>

      <div className="relative z-10 pb-12 px-12">
        {callState === 'INCOMING' ? (
            <div className="flex justify-between items-center w-full">
                <div className="flex flex-col items-center space-y-2">
                    <button 
                        onClick={onEnd}
                        className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center shadow-lg hover:scale-105 transition-transform"
                    >
                        <PhoneOff size={28} fill="currentColor" />
                    </button>
                    <span className="text-sm font-medium">Decline</span>
                </div>
                
                <div className="flex flex-col items-center space-y-2">
                    <button 
                        onClick={() => setCallState('ACTIVE')}
                        className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center shadow-lg hover:scale-105 transition-transform animate-pulse-fast"
                    >
                        <Phone size={28} fill="currentColor" />
                    </button>
                    <span className="text-sm font-medium">Accept</span>
                </div>
            </div>
        ) : (
            <div className="flex justify-center">
                <button 
                    onClick={onEnd}
                    className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center shadow-lg hover:scale-105 transition-transform"
                >
                    <PhoneOff size={32} fill="currentColor" />
                </button>
            </div>
        )}
      </div>
    </div>
  );
};