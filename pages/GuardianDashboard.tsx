import React, { useEffect, useRef, useState } from 'react';
import { AppMode, MonitoredUser } from '../types';
import { MapPin, Battery, Shield, Zap, Bell, Navigation, Phone, MessageSquare, AlertTriangle, CheckCircle, Clock, Volume2, Mic, Radio, ChevronRight, User, Loader2, Signal } from 'lucide-react';
import L from 'leaflet';

interface GuardianDashboardProps {
  monitoredUsers: MonitoredUser[];
  selectedUserId: string;
  onSelectUser: (id: string) => void;
  onToggleSiren: (id: string) => void;
  onLogout: () => void;
}

export const GuardianDashboard: React.FC<GuardianDashboardProps> = ({ 
  monitoredUsers, selectedUserId, onSelectUser, onToggleSiren, onLogout 
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  
  const [isListening, setIsListening] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'disconnected' | 'connecting' | 'connected'>('disconnected');
  const [visualizerBars, setVisualizerBars] = useState<number[]>(new Array(30).fill(5));

  const currentUser = monitoredUsers.find(u => u.id === selectedUserId) || monitoredUsers[0];
  const isEmergency = currentUser.status === AppMode.EMERGENCY;

  // Audio Visualizer Simulation
  useEffect(() => {
    let interval: any;
    if (connectionStatus === 'connected') {
        interval = setInterval(() => {
            // Generate pseudo-random bars that look like a voice waveform (higher in middle)
            setVisualizerBars(prev => prev.map((_, i) => {
                const center = prev.length / 2;
                const dist = Math.abs(i - center);
                const maxH = 100 - (dist * 4); // Taper off at edges
                const noise = Math.random() * 40;
                return Math.max(5, Math.min(100, (maxH * 0.4) + noise));
            }));
        }, 80);
    } else {
        setVisualizerBars(new Array(30).fill(5));
    }
    return () => clearInterval(interval);
  }, [connectionStatus]);

  // Handle Listen Toggle with Connection Simulation
  const toggleListen = () => {
      if (isListening) {
          setIsListening(false);
          setConnectionStatus('disconnected');
      } else {
          setIsListening(true);
          setConnectionStatus('connecting');
          // Simulate connection delay
          setTimeout(() => {
              setConnectionStatus('connected');
          }, 1500);
      }
  };

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
        center: [currentUser.location.lat, currentUser.location.lng],
        zoom: 14,
        zoomControl: false,
        attributionControl: false
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        maxZoom: 20
    }).addTo(map);

    mapInstanceRef.current = map;
  }, []);

  // Update User Marker & Map Center
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    
    const latLng: [number, number] = [currentUser.location.lat, currentUser.location.lng];

    if (!markerRef.current) {
        const iconHtml = `
            <div class="relative flex items-center justify-center">
                <div class="w-12 h-12 ${isEmergency ? 'bg-red-500/30' : 'bg-brand-500/30'} rounded-full animate-ping absolute"></div>
                <div class="w-4 h-4 ${isEmergency ? 'bg-red-500' : 'bg-brand-500'} border-2 border-white rounded-full relative z-10 shadow-lg"></div>
            </div>
        `;
        const customIcon = L.divIcon({
            className: 'custom-guardian-marker',
            html: iconHtml,
            iconSize: [24, 24],
            iconAnchor: [12, 12]
        });

        markerRef.current = L.marker(latLng, { icon: customIcon }).addTo(mapInstanceRef.current);
    } else {
        const iconHtml = `
            <div class="relative flex items-center justify-center">
                <div class="w-12 h-12 ${isEmergency ? 'bg-red-500/30' : 'bg-brand-500/30'} rounded-full animate-ping absolute"></div>
                <div class="w-4 h-4 ${isEmergency ? 'bg-red-500' : 'bg-brand-500'} border-2 border-white rounded-full relative z-10 shadow-lg"></div>
            </div>
        `;
        const newIcon = L.divIcon({
             className: 'custom-guardian-marker',
             html: iconHtml,
             iconSize: [24, 24],
             iconAnchor: [12, 12]
        });
        markerRef.current.setIcon(newIcon);
        markerRef.current.setLatLng(latLng);
    }

    mapInstanceRef.current.flyTo(latLng, 16, { animate: true, duration: 1.5 });
  }, [currentUser.location, currentUser.id, isEmergency]);

  return (
    <div className="h-screen flex flex-col bg-slate-950 text-white overflow-hidden font-sans">
      
      {/* Top Bar */}
      <header className={`px-6 py-4 flex justify-between items-center border-b transition-colors duration-500 ${isEmergency ? 'bg-red-950/40 border-red-900/50' : 'bg-slate-900 border-slate-800'}`}>
        <div className="flex items-center space-x-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-lg transition-colors ${isEmergency ? 'bg-red-600' : 'bg-brand-600'}`}>
                <Shield size={20} className="text-white" />
            </div>
            <div>
                <h1 className="font-bold text-lg leading-none tracking-tight">Guardian Command</h1>
                <p className="text-xs text-slate-400 mt-1 flex items-center">
                    <span className={`w-2 h-2 rounded-full mr-1.5 ${isEmergency ? 'bg-red-500 animate-pulse' : 'bg-emerald-500'}`}></span>
                    {isEmergency ? 'CRITICAL ALERT' : 'All Systems Nominal'}
                </p>
            </div>
        </div>
        <div className="flex items-center space-x-4">
            <button onClick={onLogout} className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs font-bold transition-colors border border-slate-700">
                Sign Out
            </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
         
         {/* Sidebar: Monitored Users */}
         <div className="w-20 md:w-64 bg-slate-900 border-r border-slate-800 flex flex-col">
            <div className="p-4 border-b border-slate-800 hidden md:block">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Monitored Accounts</h3>
            </div>
            <div className="flex-1 overflow-y-auto py-2 space-y-1">
                {monitoredUsers.map(user => (
                    <button 
                        key={user.id}
                        onClick={() => onSelectUser(user.id)}
                        className={`w-full px-4 py-3 flex items-center space-x-3 transition-all relative ${selectedUserId === user.id ? 'bg-slate-800 text-white' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}
                    >
                        <div className="relative">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold border-2 ${selectedUserId === user.id ? 'border-brand-500' : 'border-slate-700'} overflow-hidden bg-slate-800`}>
                                {user.avatar ? <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" /> : user.name.charAt(0)}
                            </div>
                            {user.status === AppMode.EMERGENCY && (
                                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-slate-900 flex items-center justify-center">
                                    <AlertTriangle size={8} className="text-white" />
                                </span>
                            )}
                        </div>
                        <div className="hidden md:block text-left flex-1 min-w-0">
                            <h4 className="font-bold text-sm truncate">{user.name}</h4>
                            <p className="text-xs text-slate-500 truncate">{user.status === AppMode.EMERGENCY ? 'SOS Active' : user.address.split(',')[0]}</p>
                        </div>
                        {selectedUserId === user.id && (
                            <div className="absolute left-0 top-0 bottom-0 w-1 bg-brand-500"></div>
                        )}
                    </button>
                ))}
                
                <div className="px-4 py-3 mt-4">
                    <button className="w-full py-2 border border-dashed border-slate-700 rounded-xl text-slate-500 text-xs font-bold hover:bg-slate-800 hover:text-slate-300 transition-colors flex items-center justify-center space-x-2">
                        <User size={14} />
                        <span className="hidden md:inline">Add Account</span>
                    </button>
                </div>
            </div>
         </div>

         {/* Middle Panel: Controls & Feed */}
         <div className="w-full md:w-96 bg-slate-900/95 border-r border-slate-800 flex flex-col overflow-y-auto backdrop-blur-sm z-10">
            
            {/* Status Header */}
            <div className={`p-6 border-b ${isEmergency ? 'bg-red-500/5 border-red-500/20' : 'border-slate-800'}`}>
                 <div className="flex items-center justify-between mb-2">
                     <h2 className="text-2xl font-bold">{currentUser.name}</h2>
                     <div className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${isEmergency ? 'bg-red-500 text-white animate-pulse' : 'bg-emerald-500/10 text-emerald-400'}`}>
                         {isEmergency ? 'Emergency' : 'Safe'}
                     </div>
                 </div>
                 <div className="flex items-center text-slate-400 text-xs space-x-4">
                     <span className="flex items-center"><MapPin size={12} className="mr-1" /> {currentUser.address}</span>
                     <span className="flex items-center"><Clock size={12} className="mr-1" /> {currentUser.lastUpdate}</span>
                 </div>
            </div>

            {/* Remote Actions */}
            <div className="p-6 space-y-6">
                
                {/* Audio Feed Section */}
                <div className={`rounded-2xl border p-5 transition-all duration-300 ${isListening ? 'bg-indigo-900/20 border-indigo-500/50 shadow-lg shadow-indigo-500/10' : 'bg-slate-800 border-slate-700'}`}>
                    <div className="flex justify-between items-center mb-5">
                        <div className="flex items-center space-x-3">
                            <div className={`p-2.5 rounded-xl transition-colors ${isListening ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/30' : 'bg-slate-700 text-slate-400'}`}>
                                {connectionStatus === 'connecting' ? <Loader2 size={24} className="animate-spin" /> : <Mic size={24} />}
                            </div>
                            <div>
                                <h3 className="text-base font-bold text-white leading-tight">Audio Feed</h3>
                                <div className="flex items-center space-x-1.5 mt-0.5">
                                    <div className={`w-1.5 h-1.5 rounded-full ${connectionStatus === 'connected' ? 'bg-green-500 animate-pulse' : connectionStatus === 'connecting' ? 'bg-yellow-500' : 'bg-slate-500'}`}></div>
                                    <p className="text-xs text-slate-400 font-medium">
                                        {connectionStatus === 'connected' ? 'Live Stream Active' : connectionStatus === 'connecting' ? 'Establishing secure link...' : 'Remote Listen-In'}
                                    </p>
                                </div>
                            </div>
                        </div>
                        
                        <button 
                            onClick={toggleListen}
                            className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus:outline-none ${isListening ? 'bg-indigo-600' : 'bg-slate-600'}`}
                        >
                            <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${isListening ? 'translate-x-6' : 'translate-x-1'}`} />
                        </button>
                    </div>
                    
                    {/* Audio Visualizer */}
                    <div className="h-24 bg-slate-950/50 rounded-xl border border-white/5 flex items-center justify-center space-x-1 px-6 py-2 overflow-hidden relative">
                         {connectionStatus === 'connected' ? (
                             <>
                                {visualizerBars.map((height, i) => (
                                    <div 
                                        key={i} 
                                        className="flex-1 bg-indigo-400 rounded-full transition-all duration-100 ease-in-out opacity-80"
                                        style={{ 
                                            height: `${height}%`,
                                            boxShadow: '0 0 8px rgba(99, 102, 241, 0.5)'
                                        }}
                                    ></div>
                                ))}
                                {/* Overlay gradient for glass effect */}
                                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/50 to-transparent pointer-events-none"></div>
                             </>
                         ) : connectionStatus === 'connecting' ? (
                             <div className="flex flex-col items-center space-y-2 text-indigo-400">
                                 <Loader2 size={24} className="animate-spin" />
                                 <span className="text-xs font-mono uppercase tracking-widest">Connecting...</span>
                             </div>
                         ) : (
                             <div className="flex flex-col items-center justify-center text-slate-600 space-y-1">
                                 <Signal size={24} className="opacity-20" />
                                 <span className="text-xs font-mono uppercase tracking-widest opacity-50">Feed Offline</span>
                             </div>
                         )}
                    </div>
                    
                    {connectionStatus === 'connected' && (
                        <div className="mt-3 flex justify-between items-center text-[10px] text-slate-400 font-mono uppercase tracking-wider px-1">
                             <span>Encrypted Channel</span>
                             <span className="text-green-500">Bitrate: 128kbps</span>
                        </div>
                    )}
                </div>

                {/* Remote Siren */}
                <div className="bg-slate-800 rounded-2xl border border-slate-700 p-4">
                     <div className="flex items-center justify-between mb-3">
                         <div className="flex items-center space-x-2">
                             <Volume2 size={20} className={currentUser.sirenActive ? "text-red-500" : "text-slate-400"} />
                             <span className="text-sm font-bold">Remote Siren</span>
                         </div>
                         <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${currentUser.sirenActive ? 'bg-red-500/20 text-red-400' : 'bg-slate-700 text-slate-400'}`}>
                             {currentUser.sirenActive ? 'BLASTING' : 'OFF'}
                         </span>
                     </div>
                     <button 
                        onClick={() => onToggleSiren(currentUser.id)}
                        className={`w-full py-3 rounded-xl font-bold text-sm transition-all active:scale-95 flex items-center justify-center space-x-2 ${
                            currentUser.sirenActive 
                            ? 'bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/30' 
                            : 'bg-slate-700 hover:bg-slate-600 text-white'
                        }`}
                     >
                         {currentUser.sirenActive ? (
                             <>
                                <Radio size={16} className="animate-spin" />
                                <span>Stop Siren</span>
                             </>
                         ) : (
                             <>
                                <Volume2 size={16} />
                                <span>Trigger Loud Alarm</span>
                             </>
                         )}
                     </button>
                     <p className="text-[10px] text-slate-500 mt-2 text-center">
                         Warning: This will play a max-volume alarm on the user's device.
                     </p>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 gap-3">
                    <div className="bg-slate-800 p-3 rounded-xl border border-slate-700">
                        <div className="text-xs text-slate-500 uppercase font-bold mb-1">Battery</div>
                        <div className="flex items-center space-x-2">
                            <Battery size={20} className={currentUser.battery.level < 0.2 ? "text-red-500" : "text-emerald-400"} />
                            <span className="text-xl font-bold">{Math.round(currentUser.battery.level * 100)}%</span>
                        </div>
                    </div>
                    <div className="bg-slate-800 p-3 rounded-xl border border-slate-700">
                        <div className="text-xs text-slate-500 uppercase font-bold mb-1">Movement</div>
                        <div className="flex items-center space-x-2">
                            <Navigation size={20} className={currentUser.isMoving ? "text-blue-400" : "text-slate-400"} />
                            <span className="text-lg font-bold truncate">{currentUser.isMoving ? 'Moving' : 'Stationary'}</span>
                        </div>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-3">
                    <button onClick={() => window.open('tel:911')} className="bg-red-900/50 hover:bg-red-900/80 border border-red-800/50 text-red-200 py-3 rounded-xl font-bold text-sm flex flex-col items-center justify-center gap-1 transition-colors">
                        <Shield size={18} />
                        Call Police
                    </button>
                    <button className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white py-3 rounded-xl font-bold text-sm flex flex-col items-center justify-center gap-1 transition-colors">
                        <Phone size={18} />
                        Call User
                    </button>
                </div>

            </div>
         </div>

         {/* Right Panel: Map (Takes remaining space) */}
         <div className="flex-1 relative bg-black hidden md:block">
             <div ref={mapContainerRef} className="absolute inset-0 z-0"></div>
             
             {/* Map Overlay Info */}
             <div className="absolute top-4 left-4 z-[400] bg-black/60 backdrop-blur-md text-white px-4 py-2 rounded-xl border border-white/10 shadow-xl">
                 <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Real-time Location</p>
                 <p className="font-mono text-sm font-bold flex items-center space-x-2">
                     <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                     <span>{currentUser.location.lat.toFixed(5)}, {currentUser.location.lng.toFixed(5)}</span>
                 </p>
             </div>
         </div>
      </div>
    </div>
  );
};