import React, { useState } from 'react';
import { ChevronLeft, MapPin, Users, Navigation } from 'lucide-react';

interface ShareTripProps {
  goBack: () => void;
  startTrip: (destination: string) => void;
}

export const ShareTrip: React.FC<ShareTripProps> = ({ goBack, startTrip }) => {
  const [destination, setDestination] = useState('');

  return (
    <div className="h-full bg-white dark:bg-dark-900 flex flex-col animate-fade-in">
        <div className="px-6 py-4 flex items-center space-x-4 border-b border-gray-100 dark:border-dark-800">
            <button onClick={goBack} className="p-2 -ml-2 rounded-full hover:bg-gray-100 dark:hover:bg-dark-800 text-gray-600 dark:text-gray-300">
                <ChevronLeft size={24} />
            </button>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">Share Live Trip</h1>
        </div>

        <div className="p-6 space-y-8 flex-1">
            <div className="space-y-4">
                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wide">Where are you going?</label>
                <div className="relative">
                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                    <input 
                        type="text" 
                        placeholder="Enter destination (e.g. Home, Gym)"
                        className="w-full bg-gray-50 dark:bg-dark-800 border border-gray-200 dark:border-dark-700 rounded-2xl py-4 pl-12 pr-4 text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-500 outline-none transition-all"
                        value={destination}
                        onChange={(e) => setDestination(e.target.value)}
                    />
                </div>
            </div>

            <div className="space-y-4">
                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wide">Share with Guardians</label>
                <div className="flex items-center space-x-2 overflow-x-auto pb-2">
                    <div className="flex-shrink-0 w-16 h-16 rounded-full bg-brand-100 dark:bg-brand-900/40 border-2 border-brand-500 flex items-center justify-center text-brand-600 dark:text-brand-400">
                        <Users size={24} />
                    </div>
                    {['Mom', 'Sarah', 'David'].map((name, i) => (
                        <div key={i} className={`flex-shrink-0 w-16 h-16 rounded-full flex items-center justify-center text-sm font-bold border-2 cursor-pointer transition-all ${i < 2 ? 'bg-brand-600 border-brand-600 text-white' : 'bg-gray-100 dark:bg-dark-800 border-transparent text-gray-500 dark:text-gray-400'}`}>
                            {name.charAt(0)}
                        </div>
                    ))}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Selected contacts will track your real-time location and route deviation.</p>
            </div>
        </div>

        <div className="p-6 pb-safe">
            <button 
                disabled={!destination}
                onClick={() => startTrip(destination)}
                className="w-full bg-brand-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-lg py-4 rounded-2xl shadow-xl shadow-brand-600/30 flex items-center justify-center space-x-2 active:scale-95 transition-transform"
            >
                <Navigation size={20} />
                <span>Start Journey</span>
            </button>
        </div>
    </div>
  );
};