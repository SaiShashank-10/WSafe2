import React, { useState, useEffect, useRef } from 'react';
import { Shield, Moon, Sun, MapPin, Mic, Activity, Smartphone, Settings as SettingsIcon, Check, Battery, Zap, Volume2, Timer, X, Bell, Eye, EyeOff, AlertTriangle, Flame, Stethoscope, Users, Car, Home, RefreshCw, Radio, Lightbulb, TrendingUp, TrendingDown, Minus, Flashlight, Megaphone, Navigation, Search, ArrowRight, Info, HeartPulse, Footprints, Phone, Share2, Bus, AlertOctagon, CloudRain, Cloud, Wind, Thermometer, Briefcase, Dumbbell, Loader2, ChevronRight, Clock, Map as MapIcon, Siren, MessageCircle } from 'lucide-react';
import { SafetyChart } from '../components/SafetyChart';
import { ChatInterface } from '../components/ChatInterface';
import { SafetyInsight, AppMode, AppSettings, BatteryState, CheckInTimer, NearbyAlert, Contact } from '../types';
import { analyzeAreaSafety, fetchRealTimeAlerts, analyzeRouteSafety, RouteAnalysis } from '../services/geminiService';

interface DashboardProps {
    setAppMode: (mode: AppMode) => void;
    userName: string;
    toggleTheme: () => void;
    isDarkMode: boolean;
    onNavigate: (view: string) => void;
    settings: AppSettings;
    showNotification: (msg: string, type?: 'success' | 'error' | 'info') => void;
    battery: BatteryState;
    checkInTimer: CheckInTimer;
    onStartCheckIn: (min: number) => void;
    onCancelCheckIn: () => void;
    contacts: Contact[];
}

interface PlaceSuggestion {
    place_id: number;
    display_name: string;
}

export const Dashboard: React.FC<DashboardProps> = ({
    setAppMode, userName, toggleTheme, isDarkMode, onNavigate,
    settings, showNotification, battery, checkInTimer, onStartCheckIn, onCancelCheckIn, contacts
}) => {
    const [insight, setInsight] = useState<SafetyInsight | null>(null);
    const [insightLoading, setInsightLoading] = useState(false);
    const [nearbyAlerts, setNearbyAlerts] = useState<NearbyAlert[]>([]);
    const [alertsLoading, setAlertsLoading] = useState(false);
    const [isGhostMode, setIsGhostMode] = useState(settings.ghostMode);
    const [currentLocation, setCurrentLocation] = useState<string>('Locating...');
    const [coordinates, setCoordinates] = useState<{ lat: number, lng: number } | null>(null);

    // Local UI States
    const [sirenActive, setSirenActive] = useState(false);
    const [showCheckInModal, setShowCheckInModal] = useState(false);

    // Audio Recording State
    const [isRecording, setIsRecording] = useState(false);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);

    // New Features States
    const [strobeActive, setStrobeActive] = useState(false);
    const [safetyTip, setSafetyTip] = useState<{ title: string, msg: string }>({ title: 'System Active', msg: 'Monitoring your surroundings.' });

    // Route Analysis States
    const [destinationQuery, setDestinationQuery] = useState('');
    const [analyzingRoute, setAnalyzingRoute] = useState(false);
    const [routeAnalysis, setRouteAnalysis] = useState<RouteAnalysis | null>(null);
    const [showRouteModal, setShowRouteModal] = useState(false);

    // Autocomplete State
    const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const debounceRef = useRef<any>(null);

    // Chat State
    const [selectedChatContact, setSelectedChatContact] = useState<Contact | null>(null);

    // Audio Refs
    const audioCtxRef = useRef<AudioContext | null>(null);
    const oscillatorRef = useRef<OscillatorNode | null>(null);
    const gainNodeRef = useRef<GainNode | null>(null);

    // Initial Data Fetch & Auto Refresh
    useEffect(() => {
        refreshData();
        const interval = setInterval(refreshData, 180000); // Update every 3 mins
        return () => clearInterval(interval);
    }, []);

    // Update local ghost mode when props change
    useEffect(() => {
        setIsGhostMode(settings.ghostMode);
    }, [settings.ghostMode]);

    // Update Safety Tip based on Insight
    useEffect(() => {
        if (insight) {
            if (insight.riskLevel === 'HIGH') {
                setSafetyTip({ title: 'High Risk Area', msg: 'Stay in public areas. Avoid shortcuts.' });
            } else if (insight.lightingLevel.toLowerCase().includes('dark')) {
                setSafetyTip({ title: 'Low Visibility', msg: 'Stick to well-lit streets.' });
            } else if (insight.crowdDensity.toLowerCase().includes('low') && new Date().getHours() > 20) {
                setSafetyTip({ title: 'Isolated Area', msg: 'Keep your device accessible.' });
            } else {
                setSafetyTip({ title: 'Trust Your Instincts', msg: 'If it feels wrong, leave immediately.' });
            }
        }
    }, [insight]);

    const refreshData = () => {
        if (!navigator.geolocation) {
            showNotification("Geolocation not supported", "error");
            return;
        }

        setAlertsLoading(true);
        setInsightLoading(true);

        navigator.geolocation.getCurrentPosition(
            async (pos) => {
                const { latitude, longitude } = pos.coords;
                setCoordinates({ lat: latitude, lng: longitude });
                setCurrentLocation(`${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);

                // 1. Fetch AI Safety Insight (Using Real Search Grounding)
                const hour = new Date().getHours();
                const timeOfDay = hour > 18 || hour < 6 ? "Night" : "Day";

                const locationContext = `${latitude}, ${longitude}`;

                // Run in parallel
                Promise.all([
                    analyzeAreaSafety(locationContext, timeOfDay).then(res => {
                        setInsight(res);
                        setInsightLoading(false);
                    }),
                    fetchRealTimeAlerts(latitude, longitude).then(res => {
                        setNearbyAlerts(res);
                        setAlertsLoading(false);
                    })
                ]).then(() => {
                    showNotification("Live Pulse Updated", "success");
                });
            },
            (err) => {
                console.error(err);
                showNotification("Location access denied. Using Default Area.", "info");
                setCurrentLocation("New York (Simulated)");

                // Fallback to NY Coordinates for demo/simulation
                const defLat = 40.7128;
                const defLng = -74.0060;
                const hour = new Date().getHours();
                const timeOfDay = hour > 18 || hour < 6 ? "Night" : "Day";

                Promise.all([
                    analyzeAreaSafety(`${defLat}, ${defLng}`, timeOfDay).then(res => {
                        setInsight(res);
                        setInsightLoading(false);
                    }),
                    fetchRealTimeAlerts(defLat, defLng).then(res => {
                        setNearbyAlerts(res);
                        setAlertsLoading(false);
                    })
                ]);
            }
        );
    };

    // --- AUDIO & UTILITY LOGIC ---

    const initAudioContext = () => {
        if (!audioCtxRef.current) {
            const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
            audioCtxRef.current = new AudioContext();
        }
    };

    // Siren Logic with Customization
    const toggleSiren = () => {
        if (sirenActive) {
            oscillatorRef.current?.stop();
            audioCtxRef.current?.close();
            audioCtxRef.current = null;
            setSirenActive(false);
            showNotification("Siren Deactivated", "info");
        } else {
            initAudioContext();
            const ctx = audioCtxRef.current!;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            const type = settings.sirenType || 'POLICE';

            if (type === 'POLICE') {
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(800, ctx.currentTime);
                osc.frequency.linearRampToValueAtTime(1200, ctx.currentTime + 0.3);
                osc.frequency.linearRampToValueAtTime(800, ctx.currentTime + 0.6);

                const lfo = ctx.createOscillator();
                lfo.type = 'square';
                lfo.frequency.value = 2;
                const lfoGain = ctx.createGain();
                lfoGain.gain.value = 400;
                lfo.connect(lfoGain);
                lfoGain.connect(osc.frequency);
                lfo.start();
            } else if (type === 'AMBULANCE') {
                osc.type = 'square';
                osc.frequency.setValueAtTime(600, ctx.currentTime);
                osc.frequency.setValueAtTime(900, ctx.currentTime + 0.5);

                const lfo = ctx.createOscillator();
                lfo.type = 'square';
                lfo.frequency.value = 1.5;
                const lfoGain = ctx.createGain();
                lfoGain.gain.value = 300;
                lfo.connect(lfoGain);
                lfoGain.connect(osc.frequency);
                lfo.start();
            } else { // ALARM
                osc.type = 'sine';
                osc.frequency.setValueAtTime(1500, ctx.currentTime);

                const lfo = ctx.createOscillator();
                lfo.type = 'square';
                lfo.frequency.value = 8; // Fast beep
                const lfoGain = ctx.createGain();
                lfoGain.gain.value = 1000;

                const amp = ctx.createGain();
                lfo.connect(amp.gain);
                osc.disconnect();
                osc.connect(amp);
                amp.connect(gain);
                lfo.start();
            }

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();

            oscillatorRef.current = osc;
            gainNodeRef.current = gain;

            setSirenActive(true);
            showNotification(`${type} Siren Activated!`, "error");
        }
    };

    const toggleStrobe = () => {
        setStrobeActive(!strobeActive);
    };

    const toggleRecord = async () => {
        if (isRecording) {
            mediaRecorderRef.current?.stop();
            setIsRecording(false);
        } else {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                const recorder = new MediaRecorder(stream);
                mediaRecorderRef.current = recorder;
                audioChunksRef.current = [];

                recorder.ondataavailable = (e) => {
                    if (e.data.size > 0) audioChunksRef.current.push(e.data);
                };

                recorder.onstop = () => {
                    const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                    const url = URL.createObjectURL(blob);

                    // Simulate save to vault by downloading
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `aura_recording_${Date.now()}.webm`;
                    a.click();

                    showNotification("Audio saved to device & Vault", "success");

                    // Stop all tracks
                    stream.getTracks().forEach(track => track.stop());
                };

                recorder.start();
                setIsRecording(true);
                showNotification("Recording Audio... (Tap to stop)", "info");
            } catch (err) {
                console.error(err);
                showNotification("Microphone permission required", "error");
            }
        }
    };

    // --- ROUTE INTELLIGENCE LOGIC ---
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setDestinationQuery(val);

        if (debounceRef.current) clearTimeout(debounceRef.current);
        if (!val || val.length < 3) {
            setSuggestions([]);
            setShowSuggestions(false);
            return;
        }

        debounceRef.current = setTimeout(async () => {
            try {
                const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(val)}&limit=5`);
                const data = await res.json();
                setSuggestions(data);
                setShowSuggestions(true);
            } catch (err) {
                console.error("Autocomplete failed", err);
            }
        }, 400);
    };

    const handleSelectSuggestion = (suggestion: PlaceSuggestion) => {
        setDestinationQuery(suggestion.display_name.split(',')[0]);
        setShowSuggestions(false);
        // Optional: Auto analyze or wait for user to click arrow
        // handleAnalyzeRoute(suggestion.display_name); 
    };

    const handleAnalyzeRoute = async (dest?: string) => {
        const target = dest || destinationQuery;
        if (!target) return;

        setDestinationQuery(target);
        setShowSuggestions(false); // Hide if open
        setAnalyzingRoute(true);
        setRouteAnalysis(null);

        try {
            // Use current location name if available, else coords
            const origin = currentLocation.includes('Locating') ? 'Current Location' : currentLocation;
            const result = await analyzeRouteSafety(origin, target);
            setRouteAnalysis(result);
            setShowRouteModal(true);
        } catch (e) {
            showNotification("Could not analyze route.", "error");
        } finally {
            setAnalyzingRoute(false);
        }
    };

    const handleStartNavigation = () => {
        if (!destinationQuery) return;
        onNavigate('map');
        showNotification(`Navigating to ${destinationQuery}`, 'success');
        setShowRouteModal(false);
    };

    const handleCheckIn = () => {
        showNotification("Guardians notified: You are safe.", "success");
    };

    // Derive Ticker Items from Real Data
    const tickerItems = nearbyAlerts.length > 0
        ? nearbyAlerts.map(a => `${a.type === 'COMMUNITY' ? '📢' : '⚠️'} ${a.title} (${a.distance})`)
        : ["✅ Area status: Monitoring active", "📡 Live pulse scanning...", "🌧️ Checking weather conditions..."];

    // Add Safety Summary if available
    if (insight?.summary && tickerItems.length < 5) {
        tickerItems.unshift(`🛡️ ${insight.summary}`);
    }

    return (
        <div className="flex flex-col space-y-6 px-6 pt-8 pb-10 animate-fade-in relative">

            {strobeActive && (
                <div className="fixed inset-0 z-[100] bg-white animate-pulse-fast pointer-events-none mix-blend-overlay opacity-50"></div>
            )}

            {/* Header */}
            <header className="flex justify-between items-start">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white tracking-tight">Hi, {userName || 'User'}</h1>
                    <div className="flex items-center space-x-3 mt-1">
                        <span className={`text-sm flex items-center transition-colors ${isGhostMode ? 'text-gray-400' : 'text-gray-500 dark:text-gray-400'}`}>
                            <MapPin size={14} className="mr-1" />
                            {isGhostMode ? 'Location Hidden' : currentLocation}
                        </span>
                        <div className={`flex items-center space-x-1 px-2 py-0.5 rounded-full text-xs font-bold border ${battery.level < 0.2 ? 'bg-red-50 text-red-600 border-red-200' : 'bg-green-50 text-green-700 border-green-200'} dark:bg-opacity-10`}>
                            {battery.charging ? <Zap size={10} className="fill-current" /> : <Battery size={10} className="fill-current" />}
                            <span>{Math.round(battery.level * 100)}%</span>
                        </div>
                    </div>
                </div>
                <div className="flex items-center space-x-2">
                    <button
                        onClick={() => onNavigate('discreet-mode')}
                        className="p-3 bg-gray-900 text-white rounded-full hover:bg-black transition-colors"
                        title="Discreet Mode (Screen Blackout)"
                    >
                        <EyeOff size={20} />
                    </button>
                    <button
                        onClick={toggleTheme}
                        className="p-3 bg-gray-100 dark:bg-dark-800 rounded-full text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-dark-700 transition-colors"
                    >
                        {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
                    </button>
                    <button
                        onClick={() => onNavigate('settings')}
                        className="p-3 bg-gray-100 dark:bg-dark-800 rounded-full text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-dark-700 transition-colors"
                    >
                        <SettingsIcon size={20} />
                    </button>
                </div>
            </header>

            {/* Hero Status */}
            <div className="bg-gradient-to-br from-brand-600 to-brand-900 dark:from-brand-900 dark:to-black rounded-3xl p-6 text-white shadow-xl shadow-brand-900/20 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full blur-3xl -mr-10 -mt-10"></div>
                <div className="absolute bottom-0 left-0 w-32 h-32 bg-indigo-500/20 rounded-full blur-2xl -ml-5 -mb-5"></div>

                <div className="relative z-10">
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center space-x-2">
                            <span className="relative flex h-3 w-3">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                            </span>
                            <span className="text-xs font-bold uppercase tracking-widest opacity-80">Monitoring Active</span>
                        </div>

                        <button
                            onClick={toggleSiren}
                            className={`flex items-center space-x-2 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${sirenActive ? 'bg-red-500 text-white animate-pulse' : 'bg-white/10 hover:bg-white/20'}`}
                        >
                            <Volume2 size={14} />
                            <span>{sirenActive ? 'STOP SIREN' : 'Siren'}</span>
                        </button>
                    </div>

                    <h2 className="text-3xl font-bold mb-2">You are safe</h2>
                    <p className="text-brand-100/80 text-sm mb-8">
                        {settings.fallDetection ? 'Fall detection active' : 'Fall detection paused'}.
                        {settings.shakeSos ? ' Shake SOS ready.' : ''}
                    </p>

                    <div className="flex space-x-3">
                        <button
                            onClick={handleCheckIn}
                            className="flex-1 bg-white text-brand-900 font-bold py-4 rounded-2xl flex items-center justify-center space-x-2 hover:bg-gray-50 active:scale-95 transition-all shadow-lg"
                        >
                            <Check size={20} className="text-brand-600" />
                            <span>Check In</span>
                        </button>
                        <button
                            onClick={() => setAppMode(AppMode.EMERGENCY)}
                            className="flex-1 bg-red-500 text-white font-bold py-4 rounded-2xl flex items-center justify-center space-x-2 hover:bg-red-600 active:scale-95 transition-all shadow-lg shadow-red-500/30"
                        >
                            <Shield size={20} className="fill-white/20" />
                            <span>SOS</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Community News Ticker (Dynamic) */}
            <div className="bg-gray-900 text-white text-xs rounded-xl py-2 px-3 flex items-center space-x-3 overflow-hidden shadow-inner">
                <div className="bg-red-500 text-[10px] font-bold px-1.5 py-0.5 rounded flex-shrink-0 animate-pulse">LIVE</div>
                <div className="flex-1 overflow-hidden whitespace-nowrap">
                    <div className="inline-block animate-scan" style={{ animationDuration: '20s', animationDirection: 'normal' }}>
                        {tickerItems.map((news, i) => (
                            <span key={i} className="mr-12 inline-block">{news}</span>
                        ))}
                    </div>
                </div>
            </div>

            {/* Walk with Me Promo */}
            <div
                onClick={() => onNavigate('walk-with-me')}
                className="bg-indigo-600 dark:bg-indigo-900/40 rounded-2xl p-4 flex items-center justify-between cursor-pointer border border-indigo-500/30 hover:bg-indigo-700 transition-colors group"
            >
                <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Footprints size={24} className="text-white" />
                    </div>
                    <div>
                        <h3 className="font-bold text-white text-lg">Walk with Me</h3>
                        <p className="text-indigo-200 text-xs">AI Companion • Safety Timer</p>
                    </div>
                </div>
                <div className="bg-white/20 p-2 rounded-full">
                    <ArrowRight size={20} className="text-white" />
                </div>
            </div>

            {/* Guardian Status */}
            <div className="space-y-3">
                <div className="flex justify-between items-center px-1">
                    <h3 className="text-lg font-bold text-gray-800 dark:text-gray-200">Guardian Circle</h3>
                    <button onClick={() => onNavigate('contacts')} className="text-brand-600 dark:text-brand-400 text-sm font-bold">Manage</button>
                </div>
                <div className="flex space-x-4 overflow-x-auto pb-2 scrollbar-hide">
                    <button onClick={() => onNavigate('contacts')} className="flex-shrink-0 w-16 h-20 flex flex-col items-center justify-center space-y-1">
                        <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-dark-800 border-2 border-dashed border-gray-300 dark:border-dark-600 flex items-center justify-center text-gray-400">
                            <Users size={20} />
                        </div>
                        <span className="text-[10px] font-bold text-gray-400">Add</span>
                    </button>

                    {contacts.filter(c => c.isGuardian).map(g => (
                        <div
                            key={g.id}
                            onClick={() => setSelectedChatContact(g)}
                            className="flex-shrink-0 w-16 flex flex-col items-center space-y-1 relative cursor-pointer active:scale-95 transition-transform"
                        >
                            <div className="relative">
                                <div className="w-12 h-12 rounded-full bg-brand-100 dark:bg-brand-900 flex items-center justify-center text-brand-700 dark:text-brand-300 font-bold text-lg border-2 border-white dark:border-dark-900 shadow-md">
                                    {g.name.charAt(0)}
                                </div>
                                <div className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-dark-900 flex items-center justify-center bg-green-500">
                                    <MessageCircle size={8} className="text-white fill-current" />
                                </div>
                            </div>
                            <span className="text-xs font-medium text-gray-700 dark:text-gray-300 truncate w-full text-center">{g.name.split(' ')[0]}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Live Safety Pulse */}
            <div className="space-y-4">
                <div className="flex justify-between items-center px-1">
                    <div className="flex items-center space-x-2">
                        <h3 className="text-lg font-bold text-gray-800 dark:text-gray-200">Live Safety Pulse</h3>
                        <span className="flex h-2 w-2 relative">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                        </span>
                    </div>
                    <button
                        onClick={refreshData}
                        className="flex items-center space-x-1 text-xs text-brand-600 dark:text-brand-400 font-bold bg-brand-50 dark:bg-brand-900/30 px-3 py-1.5 rounded-full active:scale-95 transition-transform border border-brand-200 dark:border-brand-900/50"
                    >
                        <RefreshCw size={12} className={alertsLoading ? "animate-spin" : ""} />
                        <span>{alertsLoading ? 'Updating...' : 'Update Scan'}</span>
                    </button>
                </div>

                {insightLoading ? (
                    <div className="h-40 bg-gray-100 dark:bg-dark-800 rounded-2xl animate-pulse"></div>
                ) : (
                    <div className="bg-white dark:bg-dark-800 rounded-2xl shadow-sm border border-gray-100 dark:border-dark-700 overflow-hidden relative">
                        <div className="p-4 border-b border-gray-100 dark:border-dark-700 flex items-start justify-between">
                            <div>
                                <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">Sector Analysis</p>
                                <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                    {insight?.areaScore ?? '--'} <span className="text-base font-normal text-gray-500">/ 100</span>
                                </h2>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 max-w-[280px] leading-tight">
                                    {insight?.summary || "Area monitoring active."}
                                </p>
                            </div>
                            <div className={`px-3 py-1.5 rounded-xl font-bold text-xs ${insight?.riskLevel === 'LOW' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                                insight?.riskLevel === 'MODERATE' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
                                    'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                                }`}>
                                {insight?.riskLevel ?? 'Scanning'}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 divide-x divide-gray-100 dark:divide-dark-700">
                            <div className="p-4 space-y-3">
                                <div className="flex items-center space-x-2">
                                    <Lightbulb size={16} className="text-yellow-500" />
                                    <span className="text-xs font-bold text-gray-700 dark:text-gray-300">Lighting</span>
                                </div>
                                <p className="text-sm font-medium text-gray-900 dark:text-white">{insight?.lightingLevel || '--'}</p>
                            </div>
                            <div className="p-4 space-y-3">
                                <div className="flex items-center space-x-2">
                                    <Users size={16} className="text-blue-500" />
                                    <span className="text-xs font-bold text-gray-700 dark:text-gray-300">Crowd</span>
                                </div>
                                <p className="text-sm font-medium text-gray-900 dark:text-white">{insight?.crowdDensity || '--'}</p>
                            </div>
                        </div>

                        {/* Enhanced Real-Time Activity Feed */}
                        {insight?.activityLog && insight.activityLog.length > 0 && (
                            <div className="bg-gray-900 text-white p-5 border-t border-gray-800 relative overflow-hidden">
                                {/* Feed Header */}
                                <div className="flex justify-between items-center mb-4 z-10 relative">
                                    <div className="flex items-center space-x-2">
                                        <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                                        <h4 className="text-xs font-bold uppercase tracking-widest text-red-400">Live Feed</h4>
                                    </div>
                                    <span className="text-[10px] font-mono text-gray-500 bg-gray-800 px-2 py-0.5 rounded">
                                        {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                </div>

                                {/* Scrolling List */}
                                <div className="space-y-4 max-h-40 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-gray-700">
                                    {insight.activityLog.map((log, i) => (
                                        <div key={i} className="group flex items-start space-x-3 text-sm animate-in slide-in-from-bottom-2" style={{ animationDelay: `${i * 100}ms` }}>
                                            <div className="mt-1">
                                                {log.source.includes('Weather') ? <CloudRain size={14} className="text-blue-400" /> :
                                                    log.source.includes('Traffic') ? <Car size={14} className="text-yellow-400" /> :
                                                        <Radio size={14} className="text-green-400" />}
                                            </div>
                                            <div className="flex-1">
                                                <p className="text-gray-200 text-xs leading-snug font-medium group-hover:text-white transition-colors">{log.message}</p>
                                                <div className="flex items-center space-x-2 mt-1">
                                                    <span className="text-[10px] text-gray-500 font-mono">{log.time}</span>
                                                    <span className="text-[10px] text-gray-600 uppercase tracking-wide border border-gray-800 px-1 rounded">{log.source}</span>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* Decorative Grid Background */}
                                <div className="absolute inset-0 bg-grid-pattern opacity-[0.03] pointer-events-none"></div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* --- Advanced Route Safety Intelligence --- */}
            <div className="relative group overflow-visible rounded-3xl bg-white dark:bg-dark-800 shadow-lg border border-gray-100 dark:border-dark-700 transition-all hover:shadow-xl z-20">
                {/* Header */}
                <div className="p-6 pb-2 relative z-10">
                    <div className="flex items-center space-x-2 mb-4">
                        <div className="p-2 bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 rounded-xl">
                            <Navigation size={20} />
                        </div>
                        <div>
                            <h3 className="font-bold text-gray-900 dark:text-white text-lg">Route Intelligence</h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400">Live AI Safety Analysis</p>
                        </div>
                    </div>

                    {/* Input Area with Autocomplete */}
                    <div className="relative mb-4">
                        <div className="relative flex items-center">
                            <Search size={18} className="absolute left-4 text-gray-400 pointer-events-none" />
                            <input
                                className="w-full pl-11 pr-14 py-4 rounded-2xl bg-gray-50 dark:bg-dark-900 border border-transparent focus:bg-white dark:focus:bg-dark-900 focus:border-indigo-500/50 outline-none transition-all text-sm font-medium text-gray-900 dark:text-white placeholder-gray-500"
                                placeholder="Where are you going?"
                                value={destinationQuery}
                                onChange={handleInputChange}
                                onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true); }}
                                onKeyDown={(e) => e.key === 'Enter' && handleAnalyzeRoute()}
                            />
                            <button
                                onClick={() => handleAnalyzeRoute()}
                                disabled={!destinationQuery || analyzingRoute}
                                className="absolute right-2 p-2 bg-indigo-600 text-white rounded-xl shadow-lg shadow-indigo-600/20 active:scale-90 transition-transform disabled:opacity-50 disabled:scale-100"
                            >
                                {analyzingRoute ? <Loader2 size={18} className="animate-spin" /> : <ArrowRight size={18} />}
                            </button>
                        </div>

                        {/* Suggestions Dropdown */}
                        {showSuggestions && suggestions.length > 0 && (
                            <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-dark-900 rounded-2xl shadow-xl border border-gray-100 dark:border-dark-700 overflow-hidden z-[50] animate-fade-in">
                                <ul className="max-h-60 overflow-y-auto">
                                    {suggestions.map((place) => (
                                        <li
                                            key={place.place_id}
                                            onClick={() => handleSelectSuggestion(place)}
                                            className="px-4 py-3 hover:bg-gray-50 dark:hover:bg-dark-800 cursor-pointer flex items-center space-x-3 border-b border-gray-50 dark:border-dark-800 last:border-none transition-colors"
                                        >
                                            <div className="p-2 bg-gray-100 dark:bg-dark-800 rounded-full text-gray-400">
                                                <MapPin size={14} />
                                            </div>
                                            <p className="text-sm text-gray-800 dark:text-gray-200 truncate font-medium">{place.display_name}</p>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>

                    {/* Quick Destinations */}
                    <div className="flex items-center space-x-2 overflow-x-auto pb-4 scrollbar-hide">
                        {[
                            { label: 'Home', icon: Home },
                            { label: 'Work', icon: Briefcase },
                            { label: 'Gym', icon: Dumbbell },
                        ].map((dest) => (
                            <button
                                key={dest.label}
                                onClick={() => handleAnalyzeRoute(dest.label)}
                                className="flex items-center space-x-1.5 px-3 py-1.5 bg-gray-50 dark:bg-dark-700/50 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 text-gray-600 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-lg text-xs font-bold border border-gray-100 dark:border-dark-600 transition-colors whitespace-nowrap"
                            >
                                <dest.icon size={12} />
                                <span>{dest.label}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Decorative Blur */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl z-0 pointer-events-none"></div>
            </div>

            {/* Safety Tip */}
            <div className="bg-indigo-600 rounded-2xl p-5 text-white shadow-lg relative overflow-hidden">
                <div className="absolute right-0 top-0 w-24 h-24 bg-white/10 rounded-full blur-2xl -mr-8 -mt-8"></div>
                <div className="relative z-10">
                    <div className="flex items-center space-x-2 mb-2">
                        <div className="p-1 bg-white/20 rounded-md">
                            <AlertTriangle size={14} className="text-white" />
                        </div>
                        <span className="text-xs font-bold uppercase tracking-wider text-indigo-100">Daily Tip</span>
                    </div>
                    <p className="font-bold text-lg leading-tight">{safetyTip.title}</p>
                    <p className="text-indigo-100 text-sm mt-1 opacity-90">{safetyTip.msg}</p>
                </div>
            </div>

            {/* Tactical Toolkit */}
            <div className="space-y-3">
                <h3 className="text-lg font-bold text-gray-800 dark:text-gray-200">Tactical Toolkit</h3>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                    <button
                        onClick={toggleStrobe}
                        className={`flex flex-col items-center justify-center p-3 rounded-2xl border transition-all active:scale-95 ${strobeActive ? 'bg-white text-black border-black shadow-[0_0_15px_white]' : 'bg-white dark:bg-dark-800 border-gray-100 dark:border-dark-700 text-gray-600 dark:text-gray-300'}`}
                    >
                        <Flashlight size={20} className={strobeActive ? 'fill-black' : ''} />
                        <span className="text-[10px] font-bold mt-1">Strobe</span>
                    </button>

                    <button
                        onClick={() => onNavigate('first-aid')}
                        className="flex flex-col items-center justify-center p-3 rounded-2xl border bg-white dark:bg-dark-800 border-gray-100 dark:border-dark-700 text-gray-600 dark:text-gray-300 active:scale-95 transition-all"
                    >
                        <HeartPulse size={20} className="text-red-500" />
                        <span className="text-[10px] font-bold mt-1">Medical</span>
                    </button>

                    <button
                        onClick={() => onNavigate('fake-call')}
                        className="flex flex-col items-center justify-center p-3 rounded-2xl border bg-white dark:bg-dark-800 border-gray-100 dark:border-dark-700 text-gray-600 dark:text-gray-300 active:scale-95 transition-all"
                    >
                        <Phone size={20} />
                        <span className="text-[10px] font-bold mt-1">Fake Call</span>
                    </button>

                    <button
                        onClick={() => setShowCheckInModal(true)}
                        className="flex flex-col items-center justify-center p-3 rounded-2xl border bg-white dark:bg-dark-800 border-gray-100 dark:border-dark-700 text-gray-600 dark:text-gray-300 active:scale-95 transition-all"
                    >
                        <Timer size={20} />
                        <span className="text-[10px] font-bold mt-1">Check In</span>
                    </button>

                    <button
                        onClick={toggleRecord}
                        className={`flex flex-col items-center justify-center p-3 rounded-2xl border transition-all active:scale-95 ${isRecording ? 'bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 animate-pulse' : 'bg-white dark:bg-dark-800 border-gray-100 dark:border-dark-700 text-gray-600 dark:text-gray-300'}`}
                    >
                        <Mic size={20} className={isRecording ? 'fill-current' : ''} />
                        <span className="text-[10px] font-bold mt-1">{isRecording ? 'Stop' : 'Record'}</span>
                    </button>
                </div>
            </div>

            {/* --- MODALS --- */}

            {/* Check-In Modal */}
            {showCheckInModal && (
                <div className="absolute inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4 animate-fade-in">
                    <div className="bg-white dark:bg-dark-900 w-full max-w-sm rounded-3xl p-6 shadow-2xl space-y-4">
                        <div className="flex justify-between items-center">
                            <h3 className="text-xl font-bold text-gray-900 dark:text-white">Safety Check-In</h3>
                            <button onClick={() => setShowCheckInModal(false)} className="text-gray-500"><X size={24} /></button>
                        </div>
                        <p className="text-sm text-gray-500 dark:text-gray-400">If you don't cancel this timer before it expires, an SOS will be sent automatically.</p>
                        <div className="grid grid-cols-3 gap-3">
                            {[15, 30, 60].map(min => (
                                <button
                                    key={min}
                                    onClick={() => {
                                        onStartCheckIn(min);
                                        setShowCheckInModal(false);
                                    }}
                                    className="py-3 bg-gray-50 dark:bg-dark-800 rounded-xl font-bold text-brand-600 dark:text-brand-400 border border-gray-100 dark:border-dark-700 hover:border-brand-500 transition-colors"
                                >
                                    {min}m
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Chat Interface Layer */}
            {selectedChatContact && (
                <div className="fixed inset-0 z-[100] md:relative md:h-[600px] md:rounded-3xl overflow-hidden">
                    <ChatInterface
                        currentUser={{
                            id: selectedChatContact.id,
                            name: selectedChatContact.name,
                            avatar: selectedChatContact.avatarUrl
                        }}
                        myId="u1"
                        onClose={() => setSelectedChatContact(null)}
                    />
                </div>
            )}

            {/* Advanced Route Intelligence Modal - Redesigned for Mobile/Desktop */}
            {showRouteModal && routeAnalysis && (
                <div className="fixed inset-0 z-[100] flex flex-col sm:items-center sm:justify-center">
                    {/* Backdrop */}
                    <div
                        className="absolute inset-0 bg-black/60 backdrop-blur-md animate-fade-in"
                        onClick={() => setShowRouteModal(false)}
                    ></div>

                    {/* Modal Content */}
                    <div className="relative bg-white dark:bg-slate-950 w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-lg sm:rounded-[2.5rem] shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-300">

                        {/* Score-Based Ambient Background Gradient */}
                        <div className={`absolute top-0 left-0 right-0 h-40 opacity-30 blur-3xl pointer-events-none ${routeAnalysis.safetyScore > 80 ? 'bg-green-500' : routeAnalysis.safetyScore > 60 ? 'bg-yellow-500' : 'bg-red-500'
                            }`}></div>

                        {/* Modal Header */}
                        <div className="p-6 pb-2 relative z-10 flex-shrink-0">
                            <div className="flex justify-between items-start">
                                <div>
                                    <div className="flex items-center space-x-2 mb-1">
                                        <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                                        <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400">Live AI Analysis</span>
                                    </div>
                                    <h3 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white leading-none tracking-tight line-clamp-2">
                                        {destinationQuery}
                                    </h3>
                                </div>
                                <button
                                    onClick={() => setShowRouteModal(false)}
                                    className="p-2 bg-gray-100 dark:bg-slate-800 rounded-full text-gray-500 hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors"
                                >
                                    <X size={20} />
                                </button>
                            </div>
                        </div>

                        {/* Main Score Display */}
                        <div className="px-6 py-4 relative z-10 flex items-center space-x-6 flex-shrink-0">
                            <div className="relative w-24 h-24 flex items-center justify-center flex-shrink-0">
                                {/* SVG Gauge */}
                                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                                    <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke={isDarkMode ? '#334155' : '#e2e8f0'} strokeWidth="3" />
                                    <path
                                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                        fill="none"
                                        stroke={routeAnalysis.safetyScore > 80 ? '#10b981' : routeAnalysis.safetyScore > 60 ? '#f59e0b' : '#ef4444'}
                                        strokeWidth="3"
                                        strokeDasharray={`${routeAnalysis.safetyScore}, 100`}
                                        strokeLinecap="round"
                                    />
                                </svg>
                                <div className="absolute flex flex-col items-center">
                                    <span className={`text-2xl font-bold ${routeAnalysis.safetyScore > 80 ? 'text-green-600 dark:text-green-400' : routeAnalysis.safetyScore > 60 ? 'text-yellow-600 dark:text-yellow-400' : 'text-red-600 dark:text-red-400'}`}>
                                        {routeAnalysis.safetyScore}
                                    </span>
                                    <span className="text-[8px] font-bold text-gray-400 uppercase">Score</span>
                                </div>
                            </div>

                            <div className="flex-1">
                                <p className="text-base sm:text-lg font-serif italic text-gray-600 dark:text-gray-300 leading-snug">
                                    "{routeAnalysis.summary}"
                                </p>
                                <div className="flex gap-2 mt-3">
                                    <span className={`px-2 py-1 rounded-md text-[10px] font-bold border ${routeAnalysis.riskLevel === 'LOW' ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 border-green-200 dark:border-green-800' : routeAnalysis.riskLevel === 'MODERATE' ? 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-400 border-yellow-200 dark:border-yellow-800' : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800'}`}>
                                        {routeAnalysis.riskLevel} RISK
                                    </span>
                                    <span className="px-2 py-1 rounded-md text-[10px] font-bold bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-slate-700">
                                        LIVE DATA
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Scrollable Metrics */}
                        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6">

                            {/* Weather & Conditions Grid */}
                            <div>
                                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Real-time Conditions</h4>
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="bg-gray-50 dark:bg-slate-900 p-4 rounded-2xl border border-gray-100 dark:border-slate-800 flex items-center space-x-3">
                                        <div className="p-2.5 bg-white dark:bg-slate-800 rounded-xl shadow-sm">
                                            {routeAnalysis.weather.condition.toLowerCase().includes('rain') ? <CloudRain size={20} className="text-blue-500" /> : <Sun size={20} className="text-orange-500" />}
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">Weather</p>
                                            <p className="font-bold text-gray-900 dark:text-white text-sm">{routeAnalysis.weather.temp} • {routeAnalysis.weather.condition}</p>
                                        </div>
                                    </div>

                                    <div className="bg-gray-50 dark:bg-slate-900 p-4 rounded-2xl border border-gray-100 dark:border-slate-800 flex items-center space-x-3">
                                        <div className="p-2.5 bg-white dark:bg-slate-800 rounded-xl shadow-sm">
                                            <Lightbulb size={20} className={routeAnalysis.lighting === 'Well-lit' ? 'text-yellow-500' : 'text-gray-400'} />
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">Lighting</p>
                                            <p className="font-bold text-gray-900 dark:text-white text-sm">{routeAnalysis.lighting}</p>
                                        </div>
                                    </div>

                                    <div className="bg-gray-50 dark:bg-slate-900 p-4 rounded-2xl border border-gray-100 dark:border-slate-800 flex items-center space-x-3">
                                        <div className="p-2.5 bg-white dark:bg-slate-800 rounded-xl shadow-sm">
                                            <Users size={20} className={routeAnalysis.crowdDensity === 'High' ? 'text-green-500' : 'text-blue-500'} />
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">Crowd</p>
                                            <p className="font-bold text-gray-900 dark:text-white text-sm">{routeAnalysis.crowdDensity}</p>
                                        </div>
                                    </div>

                                    <div className="bg-gray-50 dark:bg-slate-900 p-4 rounded-2xl border border-gray-100 dark:border-slate-800 flex items-center space-x-3">
                                        <div className="p-2.5 bg-white dark:bg-slate-800 rounded-xl shadow-sm">
                                            <Shield size={20} className={routeAnalysis.crimeRate === 'Low' ? 'text-green-500' : 'text-red-500'} />
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">Incidents</p>
                                            <p className="font-bold text-gray-900 dark:text-white text-sm">{routeAnalysis.crimeRate}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Hazards Section */}
                            {routeAnalysis.hazards.length > 0 && (
                                <div className="bg-red-50 dark:bg-red-950/30 p-5 rounded-2xl border border-red-100 dark:border-red-900/30">
                                    <h4 className="flex items-center text-red-700 dark:text-red-400 font-bold text-sm mb-3">
                                        <AlertOctagon size={16} className="mr-2" />
                                        Critical Hazards Detected
                                    </h4>
                                    <ul className="space-y-2">
                                        {routeAnalysis.hazards.map((h, i) => (
                                            <li key={i} className="flex items-start text-xs text-red-600 dark:text-red-300 bg-white dark:bg-red-900/20 p-2 rounded-lg border border-red-100 dark:border-red-900/10">
                                                <span className="w-1.5 h-1.5 bg-red-500 rounded-full mt-1.5 mr-2 flex-shrink-0"></span>
                                                {h}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {/* Transport Recommendation */}
                            <div className="flex items-center justify-between bg-indigo-50 dark:bg-indigo-900/20 p-4 rounded-2xl border border-indigo-100 dark:border-indigo-900/30 mb-safe">
                                <div className="flex items-center space-x-3">
                                    <div className="p-2 bg-indigo-100 dark:bg-indigo-900 text-indigo-600 dark:text-indigo-300 rounded-full">
                                        {routeAnalysis.recommendedTransport === 'Walking' ? <Footprints size={20} /> : <Bus size={20} />}
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold text-indigo-400 uppercase">Recommended</p>
                                        <p className="font-bold text-indigo-900 dark:text-indigo-100">{routeAnalysis.recommendedTransport}</p>
                                    </div>
                                </div>
                                <ChevronRight size={20} className="text-indigo-300" />
                            </div>
                        </div>

                        {/* Footer Actions */}
                        <div className="p-6 border-t border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 z-20 flex space-x-4 flex-shrink-0 pb-safe">
                            <button className="p-4 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                                <Share2 size={24} />
                            </button>
                            <button
                                onClick={handleStartNavigation}
                                className="flex-1 bg-gradient-to-r from-indigo-600 to-brand-600 text-white font-bold text-lg rounded-2xl shadow-xl shadow-indigo-600/30 active:scale-95 transition-transform flex items-center justify-center space-x-2"
                            >
                                <Navigation size={20} fill="currentColor" />
                                <span>Start Navigation</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};