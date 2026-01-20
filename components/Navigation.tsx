import React from 'react';
import { Home, Map, ShieldAlert, Users, FileText } from 'lucide-react';
import { AppMode } from '../types';

interface NavigationProps {
  currentView: string;
  setView: (view: string) => void;
  appMode: AppMode;
}

export const Navigation: React.FC<NavigationProps> = ({ currentView, setView, appMode }) => {
  if (appMode === AppMode.EMERGENCY) return null;

  const navItems = [
    { id: 'dashboard', icon: Home, label: 'Home' },
    { id: 'map', icon: Map, label: 'Map' },
    { id: 'sos', icon: ShieldAlert, label: 'SOS', special: true },
    { id: 'contacts', icon: Users, label: 'Circle' },
    { id: 'vault', icon: FileText, label: 'Vault' },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 md:max-w-md md:mx-auto z-50">
      {/* Gradient fade above nav for smooth look */}
      <div className="h-6 bg-gradient-to-t from-white dark:from-dark-900 to-transparent pointer-events-none"></div>
      
      <div className="bg-white/90 dark:bg-dark-900/90 backdrop-blur-lg border-t border-gray-200 dark:border-gray-800 pb-safe">
        <div className="flex justify-between items-end px-6 py-3">
          {navItems.map((item) => {
            const isActive = currentView === item.id;
            const Icon = item.icon;
            
            if (item.special) {
              return (
                <button
                  key={item.id}
                  onClick={() => setView(item.id)}
                  className="relative -top-6 bg-brand-600 dark:bg-brand-500 text-white p-4 rounded-full shadow-xl shadow-brand-500/30 transition-transform active:scale-95"
                >
                  <Icon size={28} strokeWidth={2.5} />
                </button>
              );
            }

            return (
              <button
                key={item.id}
                onClick={() => setView(item.id)}
                className={`flex flex-col items-center space-y-1.5 py-1 ${
                  isActive 
                    ? 'text-brand-600 dark:text-brand-400' 
                    : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300'
                }`}
              >
                <Icon size={24} strokeWidth={isActive ? 2.5 : 2} />
                <span className="text-[10px] font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};