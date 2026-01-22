import React, { useEffect, useRef, useState } from 'react';
import { AppMode, MonitoredUser, IncidentReport, TripData } from '../types';
import { MapPin, Battery, Shield, Zap, Bell, Navigation, Phone, MessageSquare, AlertTriangle, CheckCircle, Clock, Volume2, Mic, Radio, ChevronRight, User, Loader2, Signal, Video, FileText, RefreshCw, Lock, Map as MapIcon, Siren, Search, ArrowLeft, Sun, Moon, Settings as SettingsIcon, MoreHorizontal } from 'lucide-react';
import { ChatInterface } from '../components/ChatInterface';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css'; // Ensure leaflet CSS is loaded if not globally

interface GuardianDashboardProps {
    monitoredUsers: MonitoredUser[];
    selectedUserId: string;
    onSelectUser: (id: string) => void;
    onToggleSiren: (id: string) => void;
    onLogout: () => void;
    incidents?: IncidentReport[];
    tripData?: TripData;
    isDarkMode: boolean;
    toggleTheme: () => void;
}

export const GuardianDashboard: React.FC<GuardianDashboardProps> = ({
    monitoredUsers, selectedUserId, onSelectUser, onToggleSiren, onLogout, incidents = [], tripData, isDarkMode, toggleTheme
}) => {
    const [currentUser, setCurrentUser] = useState<MonitoredUser>(monitoredUsers[0]);
    const [mapInstance, setMapInstance] = useState<L.Map | null>(null);
    const mapContainerRef = useRef<HTMLDivElement>(null);
    const markerRef = useRef<L.Marker | null>(null);

    // Stats & States
    const [isListening, setIsListening] = useState(false);
    const [connectionStatus, setConnectionStatus] = useState<'disconnected' | 'connecting' | 'connected'>('disconnected');
    const [visualizerBars, setVisualizerBars] = useState<number[]>(new Array(20).fill(5));
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [showMapModal, setShowMapModal] = useState(false);
    const [safeZoneActive, setSafeZoneActive] = useState(true);
    const [showChat, setShowChat] = useState(false);

    // Update currentUser when selection changes
    useEffect(() => {
        const user = monitoredUsers.find(u => u.id === selectedUserId) || monitoredUsers[0];
        setCurrentUser(user);
    }, [selectedUserId, monitoredUsers]);

    // Audio Visualizer Simulation
    useEffect(() => {
        let interval: any;
        if (connectionStatus === 'connected') {
            interval = setInterval(() => {
                setVisualizerBars(prev => prev.map((_, i) => {
                    const maxH = 100 - (Math.abs(i - 10) * 8);
                    const noise = Math.random() * 40;
                    return Math.max(5, Math.min(100, (maxH * 0.4) + noise));
                }));
            }, 80);
        } else {
            setVisualizerBars(new Array(20).fill(5));
        }
        return () => clearInterval(interval);
    }, [connectionStatus]);

    // Initialize Map (Mini Map)
    useEffect(() => {
        if (!mapContainerRef.current || mapInstance) return;

        const map = L.map(mapContainerRef.current, {
            zoomControl: false,
            attributionControl: false,
            dragging: false, // Static for the card view
            touchZoom: false,
            scrollWheelZoom: false,
            doubleClickZoom: false,
            boxZoom: false,
            keyboard: false
        }).setView([currentUser.location.lat, currentUser.location.lng], 15);

        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
            maxZoom: 20
        }).addTo(map);

        setMapInstance(map);

        return () => {
            map.remove();
            setMapInstance(null);
        };
    }, []);

    // Update Map Position
    useEffect(() => {
        if (!mapInstance) return;

        const latLng: [number, number] = [currentUser.location.lat, currentUser.location.lng];
        mapInstance.flyTo(latLng, 15, { animate: true, duration: 1.5 });

        if (!markerRef.current) {
            const iconHtml = `
            <div class="relative flex items-center justify-center">
                <div class="w-8 h-8 ${currentUser.status === AppMode.EMERGENCY ? 'bg-red-500/50' : 'bg-blue-500/50'} rounded-full animate-ping absolute"></div>
                <div class="w-3 h-3 ${currentUser.status === AppMode.EMERGENCY ? 'bg-red-500' : 'bg-blue-500'} border-2 border-white rounded-full relative z-10 shadow-lg"></div>
            </div>
        `;
            const icon = L.divIcon({ className: 'custom-marker', html: iconHtml, iconSize: [24, 24] });
            markerRef.current = L.marker(latLng, { icon }).addTo(mapInstance);
        } else {
            markerRef.current.setLatLng(latLng);
        }
    }, [currentUser, mapInstance]);

    // Handlers
    const toggleListen = () => {
        if (isListening) {
            setIsListening(false);
            setConnectionStatus('disconnected');
        } else {
            setIsListening(true);
            setConnectionStatus('connecting');
            setTimeout(() => setConnectionStatus('connected'), 1500);
        }
    };

    const handleRefresh = () => {
        setIsRefreshing(true);
        setTimeout(() => setIsRefreshing(false), 2000); // Simulate fetch
    };

    const openGoogleMaps = () => {
        window.open(`https://www.google.com/maps/dir/?api=1&destination=${currentUser.location.lat},${currentUser.location.lng}`, '_blank');
    };

    const handleCall = () => {
        if (currentUser.phone) {
            window.location.href = `tel:${currentUser.phone}`;
        } else {
            alert('No phone number available for this user.');
        }
    };

    const handleMessage = () => {
        setShowChat(true);
    };

    const toggleSafeZone = () => {
        const newState = !safeZoneActive;
        setSafeZoneActive(newState);
        // In a real app, this would update geofencing rules on the backend
        alert(newState ? "SafeZone Activated: You will be notified if they leave this area." : "SafeZone Deactivated");
    };


    const isEmergency = currentUser.status === AppMode.EMERGENCY;

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-950 pb-24 transition-colors duration-300 font-sans relative">

            {showChat && <ChatInterface currentUser={currentUser} myId="g1" onClose={() => setShowChat(false)} />}


            {/* Header */}
            <header className="px-6 pt-8 pb-4 flex justify-between items-center bg-white dark:bg-slate-950 sticky top-0 z-30 border-b border-gray-100 dark:border-slate-800/50 backdrop-blur-md bg-opacity-80 dark:bg-opacity-80">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 dark:text-white tracking-tight">Guardian Command</h1>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Monitoring {monitoredUsers.length} Active Users</p>
                </div>
                <div className="flex items-center space-x-2">
                    <button onClick={toggleTheme} className="p-2.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                        {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
                    </button>
                    <button onClick={onLogout} className="p-2.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                        <SettingsIcon size={18} />
                    </button>
                    <div className="relative">
                        <button className="p-2.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                            <Bell size={18} />
                        </button>
                        {isEmergency && <span className="absolute top-0 right-0 w-3 h-3 bg-red-500 border-2 border-white dark:border-slate-900 rounded-full animate-ping"></span>}
                    </div>
                </div>
            </header>

            <div className="px-6 space-y-6 mt-4">

                {/* Monitored Users Rail */}
                <div className="flex space-x-4 overflow-x-auto pb-4 scrollbar-hide no-scrollbar">
                    {monitoredUsers.map(user => (
                        <button
                            key={user.id}
                            onClick={() => onSelectUser(user.id)}
                            className={`flex-shrink-0 flex flex-col items-center space-y-2 group transition-all ${user.id === selectedUserId ? 'scale-105' : 'opacity-70 scale-95'}`}
                        >
                            <div className={`relative p-[3px] rounded-full ${user.status === AppMode.EMERGENCY ? 'bg-red-500 animate-pulse' : user.id === selectedUserId ? 'bg-gradient-to-tr from-brand-400 to-blue-600' : 'bg-slate-200 dark:bg-slate-700'}`}>
                                <div className="w-14 h-14 rounded-full border-[3px] border-white dark:border-slate-950 overflow-hidden relative bg-slate-800">
                                    {user.avatar ?
                                        <img src={user.avatar} className="w-full h-full object-cover" alt={user.name} /> :
                                        <div className="w-full h-full flex items-center justify-center text-white font-bold text-lg bg-slate-800">{user.name.charAt(0)}</div>
                                    }
                                </div>
                                {user.status === AppMode.EMERGENCY && (
                                    <div className="absolute -bottom-1 -right-1 bg-red-500 text-white p-1 rounded-full border-2 border-white dark:border-slate-900">
                                        <AlertTriangle size={10} />
                                    </div>
                                )}
                            </div>
                            <span className={`text-xs font-bold ${user.id === selectedUserId ? 'text-slate-800 dark:text-white' : 'text-slate-500'}`}>{user.name.split(' ')[0]}</span>
                        </button>
                    ))}
                    <button className="flex-shrink-0 flex flex-col items-center space-y-2 opacity-50 hover:opacity-100 transition-opacity">
                        <div className="w-[62px] h-[62px] rounded-full border-2 border-dashed border-slate-300 dark:border-slate-600 flex items-center justify-center text-slate-400">
                            <User size={20} />
                        </div>
                        <span className="text-xs font-medium text-slate-400">Add</span>
                    </button>
                </div>

                {/* Live Map / Status Card (HERO) */}
                <div className="relative w-full h-64 rounded-[2rem] overflow-hidden shadow-2xl shadow-indigo-500/10 dark:shadow-none border border-white/50 dark:border-slate-800">
                    {/* Map Background */}
                    <div ref={mapContainerRef} className="absolute inset-0 z-0 bg-slate-900 filter brightness-75"></div>

                    {/* Gradient Overlay */}
                    <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-slate-900 via-slate-900/60 to-transparent z-10"></div>

                    {/* Status Overlay Content */}
                    <div className="absolute bottom-0 left-0 right-0 p-5 z-20">
                        <div className="flex justify-between items-end">
                            <div>
                                <div className={`px-2 py-1 rounded inline-flex items-center space-x-1 mb-2 ${isEmergency ? 'bg-red-500/20 text-red-200 border border-red-500/50' : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'} backdrop-blur-md`}>
                                    <div className={`w-1.5 h-1.5 rounded-full ${isEmergency ? 'bg-red-500 animate-pulse' : 'bg-emerald-400'}`}></div>
                                    <span className="text-[10px] font-bold uppercase tracking-wider">{isEmergency ? 'SOS ALERT' : 'SAFE & ONLINE'}</span>
                                </div>
                                <h2 className="text-2xl font-bold text-white mb-0.5">{currentUser.address.split(',')[0] || "Unknown Location"}</h2>
                                <p className="text-xs text-slate-400 flex items-center">
                                    <Clock size={12} className="mr-1" /> Updated: {currentUser.lastUpdate}
                                </p>
                            </div>
                            <button
                                onClick={handleRefresh}
                                className={`p-3 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/10 text-white transition-all active:scale-95 ${isRefreshing ? 'animate-spin' : ''}`}
                            >
                                <RefreshCw size={20} />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Quick Actions Grid */}
                <div className="grid grid-cols-2 gap-3">
                    {/* Siren Control */}
                    <button
                        onClick={() => onToggleSiren(currentUser.id)}
                        className={`col-span-1 p-4 rounded-2xl border transition-all active:scale-95 flex flex-col justify-between h-28 ${currentUser.sirenActive ? 'bg-red-500 border-red-400 text-white shadow-lg shadow-red-500/40' : 'bg-white dark:bg-slate-800 border-gray-100 dark:border-slate-700 text-slate-800 dark:text-white'}`}
                    >
                        <div className="flex justify-between items-start w-full">
                            <div className={`p-2 rounded-full ${currentUser.sirenActive ? 'bg-white/20' : 'bg-slate-100 dark:bg-slate-700'}`}>
                                <Siren size={20} className={currentUser.sirenActive ? 'text-white' : 'text-slate-600 dark:text-slate-400'} />
                            </div>
                            {currentUser.sirenActive && <span className="animate-ping w-2 h-2 bg-white rounded-full"></span>}
                        </div>
                        <div className="text-left">
                            <h3 className="font-bold text-sm">{currentUser.sirenActive ? 'STOP SIREN' : 'Remote Siren'}</h3>
                            <p className={`text-[10px] ${currentUser.sirenActive ? 'text-red-100' : 'text-slate-500'}`}>Trigger Loud Alarm</p>
                        </div>
                    </button>

                    {/* Listen In */}
                    <button
                        onClick={toggleListen}
                        className={`col-span-1 p-4 rounded-2xl border transition-all active:scale-95 flex flex-col justify-between h-28 overflow-hidden relative ${isListening ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-white dark:bg-slate-800 border-gray-100 dark:border-slate-700'}`}
                    >
                        <div className="flex justify-between items-start w-full relative z-10">
                            <div className={`p-2 rounded-full ${isListening ? 'bg-white/20' : 'bg-slate-100 dark:bg-slate-700'}`}>
                                {connectionStatus === 'connecting' ? <Loader2 size={20} className="animate-spin text-white" /> : <Mic size={20} className={isListening ? 'text-white' : 'text-slate-600 dark:text-slate-400'} />}
                            </div>
                            {isListening && <div className="px-1.5 py-0.5 bg-red-500/80 rounded text-[9px] font-bold">LIVE</div>}
                        </div>

                        {/* Visualizer BG */}
                        {isListening && (
                            <div className="absolute bottom-0 left-0 right-0 h-16 flex items-end justify-center space-x-1 pb-4 px-4 opacity-30 pointer-events-none">
                                {visualizerBars.map((h, i) => (
                                    <div key={i} style={{ height: `${h}%` }} className="flex-1 bg-white rounded-t-sm transition-all duration-75"></div>
                                ))}
                            </div>
                        )}

                        <div className="text-left relative z-10">
                            <h3 className={`font-bold text-sm ${isListening ? 'text-white' : 'text-slate-800 dark:text-white'}`}>{isListening ? 'Listening...' : 'Audio Feed'}</h3>
                            <p className={`text-[10px] ${isListening ? 'text-indigo-200' : 'text-slate-500'}`}>{connectionStatus === 'connected' ? 'Secure Channel' : 'Tap to connect'}</p>
                        </div>
                    </button>

                    {/* Secondary Actions */}
                    <div className="col-span-2 grid grid-cols-4 gap-3">
                        <button onClick={openGoogleMaps} className="flex flex-col items-center justify-center p-3 rounded-2xl bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 active:scale-95 transition-all space-y-2">
                            <Navigation size={20} className="text-blue-500" />
                            <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">Navigate</span>
                        </button>
                        <button onClick={handleCall} className="flex flex-col items-center justify-center p-3 rounded-2xl bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 active:scale-95 transition-all space-y-2">
                            <Phone size={20} className="text-green-500" />
                            <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">Call</span>
                        </button>
                        <button onClick={toggleSafeZone} className={`flex flex-col items-center justify-center p-3 rounded-2xl border active:scale-95 transition-all space-y-2 ${safeZoneActive ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800' : 'bg-white dark:bg-slate-800 border-gray-100 dark:border-slate-700'}`}>
                            <Shield size={20} className={safeZoneActive ? "text-emerald-500" : "text-slate-400"} />
                            <span className={`text-[10px] font-bold ${safeZoneActive ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400"}`}>SafeZone</span>
                        </button>
                        <button onClick={handleMessage} className="flex flex-col items-center justify-center p-3 rounded-2xl bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 active:scale-95 transition-all space-y-2">
                            <MessageSquare size={20} className="text-purple-500" />
                            <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">Message</span>
                        </button>
                    </div>
                </div>

                {/* Stats Row */}
                <div className="flex items-center justify-between p-4 bg-white dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 shadow-sm">
                    <div className="flex items-center space-x-3">
                        <div className={`p-2 rounded-full ${currentUser.battery.level < 0.2 ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'} dark:bg-opacity-20`}>
                            <Battery size={18} />
                        </div>
                        <div>
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Battery</p>
                            <p className="font-bold text-slate-900 dark:text-white">{Math.round(currentUser.battery.level * 100)}%</p>
                        </div>
                    </div>
                    <div className="h-8 w-[1px] bg-slate-200 dark:bg-slate-700"></div>
                    <div className="flex items-center space-x-3">
                        <div className="p-2 rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                            <Signal size={18} />
                        </div>
                        <div>
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Signal</p>
                            <p className="font-bold text-slate-900 dark:text-white">{navigator.onLine ? '4G LTE' : 'Offline'}</p>
                        </div>
                    </div>
                    <div className="h-8 w-[1px] bg-slate-200 dark:bg-slate-700"></div>
                    <div className="flex items-center space-x-3">
                        <div className="p-2 rounded-full bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400">
                            <Navigation size={18} />
                        </div>
                        <div>
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Speed</p>
                            <p className="font-bold text-slate-900 dark:text-white">{(currentUser.speed || 0).toFixed(1)} km/h</p>
                        </div>
                    </div>
                </div>

                {/* Active Trip Card */}
                {tripData && tripData.isActive && currentUser.id === 'u1' && (
                    <div className="bg-indigo-600 rounded-2xl p-5 text-white shadow-lg shadow-indigo-500/20 relative overflow-hidden">
                        <div className="absolute right-0 top-0 w-32 h-32 bg-white/10 rounded-full blur-3xl -mr-10 -mt-10"></div>
                        <div className="relative z-10">
                            <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center space-x-2">
                                    <div className="p-1.5 bg-white/20 rounded-lg">
                                        <MapIcon size={16} className="text-white" />
                                    </div>
                                    <span className="text-xs font-bold uppercase tracking-wider text-indigo-100">Live Trip</span>
                                </div>
                                <span className="text-xs font-mono bg-indigo-800/50 px-2 py-1 rounded text-indigo-200">ETA {tripData.eta}</span>
                            </div>
                            <h3 className="text-xl font-bold mb-1">To: {tripData.destination}</h3>
                            <div className="w-full bg-indigo-900/40 h-1.5 rounded-full overflow-hidden mt-3">
                                <div className="h-full bg-white w-2/3 animate-pulse"></div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Recent Incidents List (Redesigned) */}
                <div className="pt-2">
                    <div className="flex justify-between items-center mb-4 px-1">
                        <h3 className="font-bold text-lg text-slate-800 dark:text-white">Recent Activity</h3>
                        <button className="text-brand-600 text-xs font-bold">View History</button>
                    </div>

                    {incidents && incidents.length > 0 ? (
                        <div className="space-y-3">
                            {incidents.slice(0, 5).map((inc, i) => (
                                <div key={inc.id} className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-gray-100 dark:border-slate-700 flex items-start space-x-4 shadow-sm">
                                    <div className={`p-3 rounded-xl flex-shrink-0 ${inc.type === 'SOS' ? 'bg-red-100 text-red-600 dark:bg-red-900/20' : 'bg-orange-100 text-orange-600 dark:bg-orange-900/20'}`}>
                                        <AlertTriangle size={20} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h4 className="font-bold text-slate-900 dark:text-white text-sm">{inc.type} Alert</h4>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">{inc.location}</p>
                                        <div className="flex items-center space-x-3 mt-2">
                                            {inc.evidence.audio && (
                                                <span className="flex items-center text-[10px] text-slate-400 bg-slate-100 dark:bg-slate-700/50 px-1.5 py-0.5 rounded">
                                                    <Mic size={10} className="mr-1" /> Audio
                                                </span>
                                            )}
                                            {inc.evidence.locationTrace && (
                                                <span className="flex items-center text-[10px] text-slate-400 bg-slate-100 dark:bg-slate-700/50 px-1.5 py-0.5 rounded">
                                                    <MapPin size={10} className="mr-1" /> GPS
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="text-right flex-shrink-0">
                                        <span className="text-[10px] font-bold text-slate-400 block">{inc.time}</span>
                                        <span className="text-[10px] text-slate-300 block">{inc.date.split(',')[0]}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-10 border-2 border-dashed border-gray-200 dark:border-slate-800 rounded-3xl">
                            <CheckCircle size={32} className="text-gray-300 dark:text-slate-600 mx-auto mb-2" />
                            <p className="text-sm text-gray-400 dark:text-slate-500 font-medium">No recent incidents</p>
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
};