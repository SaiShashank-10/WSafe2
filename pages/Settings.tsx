import React from 'react';
import { ChevronLeft, Shield, Smartphone, Mic, Activity, Eye, Bell, Battery, Volume2 } from 'lucide-react';
import { AppSettings } from '../types';

interface SettingsProps {
  goBack: () => void;
  settings: AppSettings;
  onUpdate: (key: keyof AppSettings, value: any) => void;
}

export const Settings: React.FC<SettingsProps> = ({ goBack, settings, onUpdate }) => {
  const ToggleItem = ({ icon: Icon, label, desc, settingKey }: { icon: any, label: string, desc: string, settingKey: keyof AppSettings }) => (
    <div className="flex items-center justify-between p-4 bg-white dark:bg-dark-800 rounded-2xl border border-gray-100 dark:border-dark-700">
      <div className="flex items-center space-x-3">
        <div className="p-2 bg-gray-100 dark:bg-dark-700 text-gray-600 dark:text-gray-300 rounded-lg">
          <Icon size={20} />
        </div>
        <div>
          <h4 className="font-bold text-gray-900 dark:text-white text-sm">{label}</h4>
          <p className="text-xs text-gray-500 dark:text-gray-400">{desc}</p>
        </div>
      </div>
      <label className="relative inline-flex items-center cursor-pointer">
        <input 
            type="checkbox" 
            className="sr-only peer" 
            checked={settings[settingKey] as boolean} 
            onChange={(e) => onUpdate(settingKey, e.target.checked)}
        />
        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-brand-600"></div>
      </label>
    </div>
  );

  return (
    <div className="h-full bg-gray-50 dark:bg-dark-950 overflow-y-auto pb-24 animate-fade-in">
      {/* Header */}
      <div className="bg-white dark:bg-dark-900 px-6 py-4 sticky top-0 z-10 border-b border-gray-100 dark:border-dark-800 flex items-center space-x-4">
        <button onClick={goBack} className="p-2 -ml-2 hover:bg-gray-100 dark:hover:bg-dark-800 rounded-full text-gray-600 dark:text-white">
          <ChevronLeft size={24} />
        </button>
        <h1 className="text-xl font-bold text-gray-900 dark:text-white">Settings</h1>
      </div>

      <div className="p-6 space-y-8">
        {/* Section: Alert Preferences */}
        <section className="space-y-4">
          <h3 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider ml-1">Alert Preferences</h3>
          <div className="bg-white dark:bg-dark-800 p-4 rounded-2xl border border-gray-100 dark:border-dark-700">
              <div className="flex items-center space-x-3 mb-3">
                  <div className="p-2 bg-red-100 dark:bg-red-900/20 text-red-600 rounded-lg">
                      <Volume2 size={20} />
                  </div>
                  <div>
                      <h4 className="font-bold text-gray-900 dark:text-white text-sm">Siren Sound</h4>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Choose alert pattern</p>
                  </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                  {['POLICE', 'AMBULANCE', 'ALARM'].map((type) => (
                      <button
                        key={type}
                        onClick={() => onUpdate('sirenType', type)}
                        className={`py-2 px-1 rounded-lg text-xs font-bold border transition-all ${settings.sirenType === type ? 'bg-brand-600 text-white border-brand-600' : 'bg-gray-50 dark:bg-dark-700 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-dark-600'}`}
                      >
                          {type}
                      </button>
                  ))}
              </div>
          </div>
        </section>

        {/* Section: Smart Detection */}
        <section className="space-y-4">
          <h3 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider ml-1">Smart Detection</h3>
          <div className="space-y-3">
            <ToggleItem 
              icon={Activity} 
              label="Fall Detection" 
              desc="Auto-SOS on sudden impact" 
              settingKey="fallDetection" 
            />
            <ToggleItem 
              icon={Smartphone} 
              label="Shake to SOS" 
              desc="Rapidly shake phone 3 times" 
              settingKey="shakeSos"
            />
            <ToggleItem 
              icon={Mic} 
              label="Voice Activation" 
              desc="Trigger on scream or keyphrase" 
              settingKey="voiceActivation"
            />
          </div>
        </section>

        {/* Section: Privacy & Notifications */}
        <section className="space-y-4">
          <h3 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider ml-1">Privacy & Notifications</h3>
          <div className="space-y-3">
            <ToggleItem 
              icon={Eye} 
              label="Ghost Mode" 
              desc="Stop location sharing when safe" 
              settingKey="ghostMode"
            />
            <ToggleItem 
              icon={Bell} 
              label="Safety Check-ins" 
              desc="Reminders during night travel" 
              settingKey="checkIns"
            />
             <ToggleItem 
              icon={Battery} 
              label="Low Battery Alert" 
              desc="Notify guardians below 15%" 
              settingKey="lowBatteryAlert"
            />
          </div>
        </section>

        {/* Danger Zone */}
        <section>
            <button className="w-full py-4 text-red-500 font-medium bg-red-50 dark:bg-red-900/10 rounded-2xl hover:bg-red-100 dark:hover:bg-red-900/20 transition-colors">
                Sign Out
            </button>
            <p className="text-center text-xs text-gray-400 mt-4">Aura Safe v1.1.0 • Build 2024</p>
        </section>
      </div>
    </div>
  );
};
