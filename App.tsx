import React, { useState, useEffect } from 'react';
import { Dashboard } from './pages/Dashboard';
import { Emergency } from './pages/Emergency';
import { Contacts } from './pages/Contacts';
import { MapView } from './pages/Map';
import { Vault } from './pages/Vault';
import { FakeCall } from './pages/FakeCall';
import { ShareTrip } from './pages/ShareTrip';
import { Settings } from './pages/Settings';
import { Auth } from './pages/Auth';
import { FirstAid } from './pages/FirstAid';
import { DiscreetMode } from './pages/DiscreetMode';
import { WalkWithMe } from './pages/WalkWithMe';
import { GuardianDashboard } from './pages/GuardianDashboard';
import { Navigation } from './components/Navigation';
import { AppMode, TripData, Contact, IncidentReport, AppSettings, CheckInTimer, BatteryState, UserRole, MonitoredUser, User } from './types';
import { CheckCircle, AlertCircle, Info, Clock } from 'lucide-react';
import { authService } from './services/authService';

// Mock Initial Data
const INITIAL_CONTACTS: Contact[] = [
  { id: 'g1', name: 'Mom', phone: '+1234567890', relationship: 'Parent', isGuardian: true },
  { id: '2', name: 'Sarah (Roommate)', phone: '+1987654321', relationship: 'Friend', isGuardian: true },
];

const INITIAL_INCIDENTS: IncidentReport[] = [
  {
    id: '1',
    date: 'Oct 24, 2023',
    time: '10:42 PM',
    location: 'Downtown Park',
    type: 'SOS',
    duration: '02:15',
    evidence: { audio: true, video: true, locationTrace: true },
    synced: true
  }
];

const INITIAL_SETTINGS: AppSettings = {
  fallDetection: true,
  shakeSos: true,
  voiceActivation: false,
  ghostMode: false,
  checkIns: true,
  lowBatteryAlert: true,
  sirenType: 'POLICE'
};

const MOCK_MONITORED_USERS: MonitoredUser[] = [
  {
    id: 'u1',
    name: 'Emma Doe',
    battery: { level: 0.85, charging: false },
    location: { lat: 40.7128, lng: -74.0060 },
    status: AppMode.NORMAL,
    lastUpdate: 'Just now',
    sirenActive: false,
    isMoving: true,
    address: 'Broadway, New York',
    phone: '+15550123456',
    speed: 4.5
  },
  {
    id: 'u2',
    name: 'Alex Smith',
    battery: { level: 0.42, charging: true },
    location: { lat: 34.0522, lng: -118.2437 },
    status: AppMode.NORMAL,
    lastUpdate: '5m ago',
    sirenActive: false,
    isMoving: false,
    address: 'Sunset Blvd, LA'
  },
  {
    id: 'u3',
    name: 'Sophie Liu',
    battery: { level: 0.12, charging: false },
    location: { lat: 51.5074, lng: -0.1278 },
    status: AppMode.CAUTION,
    lastUpdate: '1m ago',
    sirenActive: false,
    isMoving: true,
    address: 'Oxford St, London'
  }
];

interface Notification {
  message: string;
  type: 'success' | 'error' | 'info';
  id: number;
}

const App: React.FC = () => {
  // Auth State
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState<UserRole>('USER');
  const [userName, setUserName] = useState('');

  // Guardian Specific State
  const [monitoredUsers, setMonitoredUsers] = useState<MonitoredUser[]>(MOCK_MONITORED_USERS);
  const [selectedUserId, setSelectedUserId] = useState<string>('u1');

  // User State
  const [currentView, setView] = useState('dashboard');
  const [appMode, setAppMode] = useState<AppMode>(AppMode.NORMAL);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  // Global State (Shared logic simulation)
  const [contacts, setContacts] = useState<Contact[]>(INITIAL_CONTACTS);
  const [incidents, setIncidents] = useState<IncidentReport[]>(INITIAL_INCIDENTS);
  const [settings, setSettings] = useState<AppSettings>(INITIAL_SETTINGS);

  // Real-time Hardware State (For "USER" mode)
  const [battery, setBattery] = useState<BatteryState>({ level: 1, charging: false });
  const [checkInTimer, setCheckInTimer] = useState<CheckInTimer>({ active: false, endTime: null, message: '' });
  const [userState, setUserState] = useState<{ lat: number, lng: number, speed: number | null }>({ lat: 40.7128, lng: -74.0060, speed: 0 });
  const [currentAddress, setCurrentAddress] = useState<string>('Locating...');

  const [tripData, setTripData] = useState<TripData>({
    isActive: false,
    destination: '',
    eta: '',
    sharedWith: []
  });

  // Check for existing session on mount
  useEffect(() => {
    const session = authService.getSession();
    if (session) {
      handleLogin(session);
    }
  }, []);

  // --- GUARDIAN SIMULATION EFFECTS ---
  // Simulate live updates for monitored users (Movement, Battery drain)
  useEffect(() => {
    if (userRole !== 'GUARDIAN') return;

    const interval = setInterval(() => {
      setMonitoredUsers(users => users.map(user => {
        // Random small movement for realism
        const latMove = user.isMoving ? (Math.random() - 0.5) * 0.0005 : 0;
        const lngMove = user.isMoving ? (Math.random() - 0.5) * 0.0005 : 0;

        // Random battery drain
        const newBattery = Math.max(0, user.battery.level - (Math.random() * 0.001));

        return {
          ...user,
          location: {
            lat: user.location.lat + (user.isMoving ? latMove : 0),
            lng: user.location.lng + (user.isMoving ? lngMove : 0)
          },
          battery: { ...user.battery, level: newBattery },
          lastUpdate: 'Just now'
        };
      }));
    }, 2000);

    return () => clearInterval(interval);
  }, [userRole]);

  // Sync "User Mode" local state to "Guardian Mode" monitored users list
  useEffect(() => {
    setMonitoredUsers(users => users.map(u => {
      if (u.id === 'u1') { // Link 'u1' to the current device user
        return {
          ...u,
          name: userName || u.name, // Use real name
          status: appMode,
          battery: battery,
          location: { lat: userState.lat, lng: userState.lng },
          address: tripData.isActive ? `En route to ${tripData.destination}` : currentAddress, // Dynamic address/status
          isMoving: tripData.isActive || (userState.speed || 0) > 0.5, // Real movement status
          speed: userState.speed || 0
        };
      }
      return u;
    }));
  }, [appMode, battery, userState, userName, tripData, currentAddress]);


  // Track user location in App for the Guardian to see (Hardware API)
  useEffect(() => {
    if (isAuthenticated && navigator.geolocation) {
      const watchId = navigator.geolocation.watchPosition(
        async (pos) => {
          const { latitude, longitude, speed } = pos.coords;

          setUserState({
            lat: latitude,
            lng: longitude,
            speed: speed
          });

          // Reverse Geocoding (throttled/simulated for now to avoid spamming API)
          if (Math.random() > 0.7) { // Only fetch sometimes to save rate limits
            try {
              const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
              const data = await res.json();
              if (data.display_name) {
                setCurrentAddress(data.display_name.split(',')[0]);
              }
            } catch (e) {
              console.error("Geocoding failed", e);
            }
          }
        },
        (err) => console.log(err),
        { enableHighAccuracy: true }
      );
      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, [isAuthenticated]);

  // Apply dark mode class to root
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Battery Monitoring
  useEffect(() => {
    let bat: any = null;
    let updateBattery: (() => void) | null = null;

    const getBattery = async () => {
      // @ts-ignore
      if (typeof navigator.getBattery !== 'function') return;

      try {
        // @ts-ignore
        bat = await navigator.getBattery();
        updateBattery = () => {
          setBattery({ level: bat.level, charging: bat.charging });
          if (settings.lowBatteryAlert && bat.level < 0.15 && !bat.charging) {
            showNotification('Low Battery: Safety features may be limited', 'error');
          }
        };
        updateBattery();

        if (bat.addEventListener) {
          bat.addEventListener('levelchange', updateBattery);
          bat.addEventListener('chargingchange', updateBattery);
        } else {
          bat.onlevelchange = updateBattery;
          bat.onchargingchange = updateBattery;
        }
      } catch (e) {
        console.error("Battery API not supported or failed", e);
      }
    };
    getBattery();

    return () => {
      if (bat && updateBattery) {
        if (bat.removeEventListener) {
          bat.removeEventListener('levelchange', updateBattery);
          bat.removeEventListener('chargingchange', updateBattery);
        } else {
          bat.onlevelchange = null;
          bat.onchargingchange = null;
        }
      }
    };
  }, [settings.lowBatteryAlert]);

  // Check-In Timer Countdown Logic
  useEffect(() => {
    let interval: any;
    if (checkInTimer.active && checkInTimer.endTime) {
      interval = setInterval(() => {
        const timeLeft = checkInTimer.endTime! - Date.now();
        if (timeLeft <= 0) {
          // Time expired! Trigger SOS
          setCheckInTimer({ active: false, endTime: null, message: '' });
          setAppMode(AppMode.EMERGENCY);
          showNotification("Check-in missed. Emergency Mode Activated.", "error");
        }
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [checkInTimer]);

  const toggleTheme = () => setIsDarkMode(!isDarkMode);

  // Notification Logic
  const showNotification = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now();
    setNotifications(prev => [...prev, { message, type, id }]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 4000);
  };

  // Auth Handlers
  const handleLogin = (user: User) => {
    setUserName(user.name);
    setUserRole(user.role);
    setIsAuthenticated(true);
    if (user.role === 'GUARDIAN') {
      showNotification(`Welcome back, Guardian ${user.name.split(' ')[0]}.`, "success");
    }
  };

  const handleLogout = () => {
    authService.logout();
    setIsAuthenticated(false);
    setUserRole('USER');
    setView('dashboard');
  };

  // Actions
  const addContact = (contact: Contact) => {
    setContacts([...contacts, contact]);
    showNotification(`Added ${contact.name} to circle`, 'success');
  };

  const removeContact = (id: string) => {
    setContacts(contacts.filter(c => c.id !== id));
    showNotification('Contact removed', 'info');
  };

  const toggleGuardianStatus = (id: string) => {
    setContacts(contacts.map(c => {
      if (c.id === id) {
        const newStatus = !c.isGuardian;
        showNotification(`${c.name} is ${newStatus ? 'now' : 'no longer'} a Guardian`, 'success');
        return { ...c, isGuardian: newStatus };
      }
      return c;
    }));
  };

  const addIncident = (incident: IncidentReport) => {
    setIncidents([incident, ...incidents]);
  };

  const deleteIncident = (id: string) => {
    setIncidents(incidents.filter(i => i.id !== id));
    showNotification('Evidence deleted permanently', 'info');
  };

  const updateSettings = (key: keyof AppSettings, value: boolean) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const startTrip = (destination: string) => {
    setTripData({
      isActive: true,
      destination,
      eta: '14 mins',
      sharedWith: ['Mom', 'Sarah']
    });
    setView('map');
    showNotification(`Trip to ${destination} started`, 'success');
  };

  const endTrip = () => {
    setTripData({
      isActive: false,
      destination: '',
      eta: '',
      sharedWith: []
    });
    setView('dashboard');
    showNotification('Trip ended safely', 'success');
  };

  // Check-In Timer Actions
  const startCheckIn = (minutes: number) => {
    setCheckInTimer({
      active: true,
      endTime: Date.now() + minutes * 60000,
      message: 'Safety Check'
    });
    showNotification(`Check-in timer set for ${minutes} minutes`, 'success');
  };

  const cancelCheckIn = () => {
    setCheckInTimer({ active: false, endTime: null, message: '' });
    showNotification('Safety Check-in cancelled', 'info');
  };

  const handleEmergencyComplete = (report: IncidentReport) => {
    addIncident(report);
    setAppMode(AppMode.NORMAL);
    setView('vault'); // Redirect to vault to see the evidence
    showNotification('Incident saved to secure vault', 'success');
  };

  const handleToggleRemoteSiren = (userId: string) => {
    setMonitoredUsers(users => users.map(u => {
      if (u.id === userId) {
        const newState = !u.sirenActive;
        showNotification(`Siren ${newState ? 'ACTIVATED' : 'DEACTIVATED'} for ${u.name}`, newState ? 'error' : 'info');
        return { ...u, sirenActive: newState };
      }
      return u;
    }));
  };

  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return <Dashboard
          setAppMode={setAppMode}
          userName={userName}
          toggleTheme={toggleTheme}
          isDarkMode={isDarkMode}
          onNavigate={setView}
          settings={settings}
          showNotification={showNotification}
          battery={battery}
          checkInTimer={checkInTimer}
          onStartCheckIn={startCheckIn}
          onCancelCheckIn={cancelCheckIn}
          contacts={contacts}
        />;
      case 'sos':
        setAppMode(AppMode.EMERGENCY);
        return null;
      case 'contacts':
        return <Contacts
          contacts={contacts}
          onAdd={addContact}
          onRemove={removeContact}
          onToggleGuardian={toggleGuardianStatus} // Passing the new handler
        />;
      case 'map':
        return <MapView tripData={tripData} onEndTrip={endTrip} onStartTrip={startTrip} />;
      case 'vault':
        return <Vault incidents={incidents} onDelete={deleteIncident} />;
      case 'fake-call':
        return <FakeCall onEnd={() => setView('dashboard')} />;
      case 'share-trip':
        return <ShareTrip goBack={() => setView('dashboard')} startTrip={startTrip} />;
      case 'settings':
        return <Settings settings={settings} onUpdate={updateSettings} goBack={() => setView('dashboard')} onLogout={handleLogout} />;
      case 'first-aid':
        return <FirstAid goBack={() => setView('dashboard')} />;
      case 'discreet-mode':
        return <DiscreetMode onExit={() => setView('dashboard')} setAppMode={setAppMode} />;
      case 'walk-with-me':
        return <WalkWithMe goBack={() => setView('dashboard')} setAppMode={setAppMode} />;
      default:
        return <Dashboard
          setAppMode={setAppMode}
          userName={userName}
          toggleTheme={toggleTheme}
          isDarkMode={isDarkMode}
          onNavigate={setView}
          settings={settings}
          showNotification={showNotification}
          battery={battery}
          checkInTimer={checkInTimer}
          onStartCheckIn={startCheckIn}
          onCancelCheckIn={cancelCheckIn}
          contacts={contacts}
        />;
    }
  };

  if (!isAuthenticated) {
    return <Auth onLogin={handleLogin} />;
  }

  if (userRole === 'GUARDIAN') {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-slate-950 transition-colors duration-300 md:flex md:justify-center">
        <div className="w-full md:max-w-md bg-gray-50 dark:bg-slate-950 min-h-screen shadow-2xl relative overflow-hidden transition-colors duration-300 flex flex-col border-x border-gray-200 dark:border-slate-800">
          <GuardianDashboard
            monitoredUsers={monitoredUsers}
            selectedUserId={selectedUserId}
            onSelectUser={setSelectedUserId}
            onToggleSiren={handleToggleRemoteSiren}
            onLogout={handleLogout}
            incidents={incidents}
            tripData={tripData}
            isDarkMode={isDarkMode}
            toggleTheme={toggleTheme}
          />
        </div>
      </div>
    );
  }

  const showNav = !['fake-call', 'share-trip', 'settings', 'first-aid', 'discreet-mode', 'walk-with-me'].includes(currentView);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-dark-950 transition-colors duration-300 md:flex md:justify-center">
      <div className="w-full md:max-w-md bg-white dark:bg-dark-900 min-h-screen shadow-2xl relative overflow-hidden transition-colors duration-300 flex flex-col">

        {/* Check-In Overlay (if active) */}
        {checkInTimer.active && checkInTimer.endTime && (
          <div className="bg-brand-600 text-white px-4 py-2 flex justify-between items-center text-sm font-bold z-50">
            <div className="flex items-center space-x-2">
              <Clock size={16} className="animate-pulse" />
              <span>Check In: {Math.ceil((checkInTimer.endTime - Date.now()) / 60000)}m left</span>
            </div>
            <button onClick={cancelCheckIn} className="bg-white/20 hover:bg-white/30 px-3 py-1 rounded-full text-xs">
              I'm Safe
            </button>
          </div>
        )}

        {/* Global Toast Notification Container */}
        <div className="absolute top-12 left-4 right-4 z-[60] flex flex-col space-y-2 pointer-events-none">
          {notifications.map(n => (
            <div key={n.id} className="bg-gray-900/90 dark:bg-white/90 backdrop-blur text-white dark:text-gray-900 px-4 py-3 rounded-xl shadow-xl flex items-center space-x-3 animate-fade-in mx-auto w-full max-w-sm">
              {n.type === 'success' && <CheckCircle size={20} className="text-green-400 dark:text-green-600" />}
              {n.type === 'error' && <AlertCircle size={20} className="text-red-400 dark:text-red-600" />}
              {n.type === 'info' && <Info size={20} className="text-blue-400 dark:text-blue-600" />}
              <span className="font-medium text-sm">{n.message}</span>
            </div>
          ))}
        </div>

        {/* Main Content Area */}
        <main className={`flex-1 overflow-y-auto ${showNav && appMode !== AppMode.EMERGENCY ? 'pb-24' : ''} scroll-smooth`}>
          {appMode === AppMode.EMERGENCY ? (
            <Emergency
              setAppMode={setAppMode}
              userName={userName}
              onComplete={handleEmergencyComplete}
            />
          ) : (
            renderView()
          )}
        </main>

        {/* Navigation */}
        {showNav && appMode !== AppMode.EMERGENCY && (
          <Navigation
            currentView={currentView}
            setView={setView}
            appMode={appMode}
          />
        )}
      </div>
    </div>
  );
};

export default App;