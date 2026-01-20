import React, { useState, useEffect } from 'react';
import { AppMode, IncidentReport } from '../types';
import { Phone, Video, Mic, X, AlertTriangle, Radio, CheckCircle } from 'lucide-react';
import { generateEmergencyMessage } from '../services/geminiService';

interface EmergencyProps {
  setAppMode: (mode: AppMode) => void;
  userName: string;
  onComplete: (report: IncidentReport) => void;
}

export const Emergency: React.FC<EmergencyProps> = ({ setAppMode, userName, onComplete }) => {
  const [countdown, setCountdown] = useState(5);
  const [active, setActive] = useState(false);
  const [aiMessage, setAiMessage] = useState<string | null>(null);
  const [startTime, setStartTime] = useState<number>(Date.now());
  const [uploadProgress, setUploadProgress] = useState(0);

  // Vibration and countdown logic
  useEffect(() => {
    if (countdown > 0 && !active) {
      const timer = setTimeout(() => setCountdown(c => c - 1), 1000);
      return () => clearTimeout(timer);
    } else if (countdown === 0 && !active) {
      handleEmergencyTrigger();
    }
  }, [countdown, active]);

  // Simulate upload progress when active
  useEffect(() => {
    if (active && uploadProgress < 100) {
        const interval = setInterval(() => {
            setUploadProgress(p => Math.min(p + (Math.random() * 10), 100));
        }, 800);
        return () => clearInterval(interval);
    }
  }, [active, uploadProgress]);

  const handleEmergencyTrigger = async () => {
    setActive(true);
    // Vibrate device to confirm activation (if supported)
    if (navigator.vibrate) {
        navigator.vibrate([500, 200, 500]);
    }
    setStartTime(Date.now());
    const msg = await generateEmergencyMessage(userName, "4th Ave & Pine St", "Unknown Danger");
    setAiMessage(msg);
  };

  const cancelEmergency = () => {
    setAppMode(AppMode.NORMAL);
  };

  const callEmergency = () => {
      window.location.href = "tel:911";
  };

  const finishEmergency = () => {
      // Create Report
      const durationSeconds = Math.floor((Date.now() - startTime) / 1000);
      const mins = Math.floor(durationSeconds / 60);
      const secs = durationSeconds % 60;
      const durationStr = `${mins}:${secs < 10 ? '0' : ''}${secs}`;

      const report: IncidentReport = {
          id: Date.now().toString(),
          date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
          location: '4th Ave & Pine St', // In real app, get from Geolocation API
          type: 'SOS',
          duration: durationStr,
          evidence: {
              audio: true,
              video: true,
              locationTrace: true
          },
          synced: true
      };
      
      onComplete(report);
  };

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col text-white">
      
      {active ? (
        <div className="flex-1 flex flex-col p-6 space-y-6 animate-fade-in">
          {/* Header */}
          <div className="flex justify-between items-start pt-4">
            <div className="flex items-center space-x-3 bg-red-900/30 px-3 py-1 rounded-full border border-red-500/50">
               <span className="relative flex h-3 w-3">
                 <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                 <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
               </span>
               <span className="font-bold text-red-400 text-sm tracking-wide">LIVE SOS</span>
            </div>
            <button 
                onClick={finishEmergency} 
                className="bg-gray-800/80 backdrop-blur-md px-5 py-2 rounded-full text-sm font-bold border border-gray-700 hover:bg-gray-700 transition-colors"
            >
                I'm Safe Now
            </button>
          </div>

          <div className="bg-gradient-to-r from-red-900/20 to-red-600/10 border border-red-500/30 rounded-2xl p-6 text-center space-y-2">
             <AlertTriangle className="mx-auto text-red-500 h-10 w-10 mb-2" />
             <h2 className="text-2xl font-bold">Help is coming</h2>
             <p className="text-gray-300 text-sm">Location & audio shared with trusted circle.</p>
          </div>

          {/* Evidence Collection */}
          <div className="flex-1 bg-gray-900 rounded-3xl overflow-hidden relative border border-gray-800 shadow-2xl">
             <img src="https://picsum.photos/400/600" alt="Camera Feed" className="w-full h-full object-cover opacity-50 grayscale mix-blend-overlay" />
             
             {/* Overlay UI */}
             <div className="absolute inset-0 flex flex-col justify-between p-5">
                <div className="flex justify-end">
                   <div className="bg-black/50 backdrop-blur px-3 py-1 rounded-full flex items-center space-x-2">
                      <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                      <span className="text-xs font-mono text-red-400">REC</span>
                   </div>
                </div>
                
                <div className="flex justify-between items-end w-full">
                  <div className="space-y-2 w-full pr-4">
                     <p className="text-xs text-gray-500 uppercase">Evidence Vault</p>
                     
                     <div className="w-full bg-gray-700 rounded-full h-1.5 overflow-hidden">
                        <div className="bg-green-400 h-full transition-all duration-300" style={{ width: `${uploadProgress}%` }}></div>
                     </div>
                     
                     <p className="text-sm font-bold text-white flex items-center justify-between">
                        <span className="flex items-center">
                            {uploadProgress >= 100 ? (
                                <CheckCircle size={14} className="mr-1 text-green-400" />
                            ) : (
                                <Radio size={14} className="mr-1 text-green-400 animate-pulse" />
                            )}
                            {uploadProgress >= 100 ? 'Securely Uploaded' : 'Uploading...'}
                        </span>
                        <span className="text-xs font-mono opacity-70">{Math.round(uploadProgress)}%</span>
                     </p>
                  </div>
                </div>
             </div>
          </div>

          {/* AI Message Preview */}
          <div className="bg-gray-900/80 p-4 rounded-2xl border border-gray-800">
            <h3 className="text-xs text-gray-500 uppercase mb-2 tracking-wider">Alert Sent</h3>
            <p className="text-sm font-mono text-green-400 border-l-2 border-green-500 pl-3 leading-tight opacity-90">
                {aiMessage || "Generating critical details..."}
            </p>
          </div>
          
          <button 
            onClick={callEmergency}
            className="w-full bg-red-600 py-5 rounded-2xl font-bold text-lg shadow-lg shadow-red-600/20 flex items-center justify-center space-x-2 active:scale-95 transition-transform"
          >
             <Phone size={24} />
             <span>Call 911</span>
          </button>

        </div>
      ) : (
        /* Countdown State UI */
        <div className="flex-1 flex flex-col items-center justify-center p-8 bg-red-600 relative overflow-hidden">
           {/* Ripple Effect Background */}
           <div className="absolute inset-0 flex items-center justify-center">
             <div className="w-72 h-72 bg-white opacity-10 rounded-full animate-ping" style={{animationDuration: '1.5s'}}></div>
             <div className="absolute w-[30rem] h-[30rem] bg-white opacity-5 rounded-full animate-pulse"></div>
           </div>

           <div className="relative z-10 text-center space-y-8 animate-fade-in">
             <div className="inline-block p-4 bg-red-700 rounded-full mb-4">
                <AlertTriangle size={40} className="text-white" />
             </div>
             <h2 className="text-3xl font-bold text-white tracking-tight">Sending Alert</h2>
             <div className="text-[10rem] leading-none font-bold font-mono tracking-tighter text-white drop-shadow-lg">
                {countdown}
             </div>
             <p className="text-red-100 max-w-xs mx-auto text-lg">
               Releasing will trigger emergency protocol.
             </p>
           </div>

           <button 
             onClick={cancelEmergency}
             className="absolute bottom-12 bg-white text-red-600 w-full max-w-xs py-4 rounded-2xl font-bold text-lg shadow-xl active:scale-95 transition-transform flex items-center justify-center space-x-2"
           >
             <X size={24} />
             <span>CANCEL</span>
           </button>
        </div>
      )}
    </div>
  );
};