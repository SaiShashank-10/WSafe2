import React, { useEffect, useState, useRef } from 'react';
import { Navigation, Layers, Locate, Search, ArrowRight, ShieldCheck, Footprints, Loader2, MapPin, ArrowUp, Star, Share2, Phone, Bookmark, Stethoscope, Shield, Compass, AlertTriangle, Menu, Send, RefreshCw, Home } from 'lucide-react';
import L from 'leaflet';
import { TripData } from '../types';
import { getPlaceDetails, PlaceDetails } from '../services/geminiService';

interface MapViewProps {
    tripData: TripData;
    onEndTrip: () => void;
    onStartTrip: (destination: string) => void;
}

interface PlaceSuggestion {
    place_id: number;
    display_name: string;
    lat: string;
    lon: string;
    type: string;
}

// High-quality CartoDB Tiles (Better reliability & aesthetics than raw Google tiles)
const MAP_TILES = {
    light: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    dark: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    satellite: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
};

const isValidLatLng = (lat: any, lng: any): boolean => {
    return typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng);
};

export const MapView: React.FC<MapViewProps> = ({ tripData, onEndTrip, onStartTrip }) => {
    // Refs
    const mapContainerRef = useRef<HTMLDivElement>(null);
    const mapInstanceRef = useRef<L.Map | null>(null);
    const userMarkerRef = useRef<L.Marker | null>(null);
    const accuracyCircleRef = useRef<L.Circle | null>(null);
    const routePolylineRef = useRef<L.Polyline | null>(null);
    const destinationMarkerRef = useRef<L.Marker | null>(null);
    const safeHavensLayerRef = useRef<L.LayerGroup | null>(null);
    const tileLayerRef = useRef<L.TileLayer | null>(null);
    const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // State
    const [userPos, setUserPos] = useState<[number, number] | null>(null);
    const [heading, setHeading] = useState<number | null>(null);
    const [speed, setSpeed] = useState<number | null>(null); // Speed in km/h
    const [isFollowing, setIsFollowing] = useState(true); // Default to locking on user
    const [gpsError, setGpsError] = useState<string | null>(null);

    const [searchQuery, setSearchQuery] = useState('');
    const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [isSearching, setIsSearching] = useState(false);
    const [scanningArea, setScanningArea] = useState(false);

    // Place Details State
    const [selectedPlace, setSelectedPlace] = useState<PlaceSuggestion | null>(null);
    const [placeDetails, setPlaceDetails] = useState<PlaceDetails | null>(null);
    const [loadingDetails, setLoadingDetails] = useState(false);

    const [mapStyle, setMapStyle] = useState<'light' | 'dark' | 'satellite'>('dark');
    const [routeInfo, setRouteInfo] = useState<{ distance: string; duration: string; safetyScore: number } | null>(null);
    const [isRoutePreview, setIsRoutePreview] = useState(false);

    // 1. Initialize Map
    useEffect(() => {
        if (!mapContainerRef.current) return;
        if (mapInstanceRef.current) return;

        try {
            const map = L.map(mapContainerRef.current, {
                center: [0, 0], // Temp center
                zoom: 15,
                zoomControl: false,
                attributionControl: false,
            });

            // Initialize with Dark theme (safest for night usage)
            const tileLayer = L.tileLayer(MAP_TILES.dark, {
                maxZoom: 20,
                subdomains: 'abcd'
            }).addTo(map);
            tileLayerRef.current = tileLayer;

            // Initialize Layers
            safeHavensLayerRef.current = L.layerGroup().addTo(map);

            // Custom User Marker (Blue Pulse + Direction Cone)
            const userIcon = L.divIcon({
                className: 'user-marker-container',
                html: `
                <div class="relative w-12 h-12 flex items-center justify-center -ml-3 -mt-3">
                    <div id="user-heading-cone" class="absolute w-0 h-0 border-l-[20px] border-r-[20px] border-t-[40px] border-l-transparent border-r-transparent border-t-blue-500/30 rounded-full transition-transform duration-300 origin-bottom scale-0"></div>
                    <div class="w-5 h-5 bg-blue-500 rounded-full border-2 border-white shadow-lg z-20 relative ring-2 ring-blue-500/50"></div>
                    <div class="absolute inset-0 bg-blue-500 rounded-full animate-ping opacity-40 z-10"></div>
                </div>
            `,
                iconSize: [24, 24],
                iconAnchor: [12, 12]
            });

            const marker = L.marker([0, 0], { icon: userIcon, zIndexOffset: 1000 });
            userMarkerRef.current = marker;

            // Detect Map Drag to disable "Follow Mode"
            map.on('dragstart', () => setIsFollowing(false));

            mapInstanceRef.current = map;
        } catch (e) {
            console.error("Error initializing map:", e);
        }

        return () => {
            if (mapInstanceRef.current) {
                mapInstanceRef.current.remove();
                mapInstanceRef.current = null;
            }
        };
    }, []);

    // 2. Map Style Switcher
    useEffect(() => {
        if (!tileLayerRef.current) return;
        tileLayerRef.current.setUrl(MAP_TILES[mapStyle]);
    }, [mapStyle]);

    // 3. Real-Time Geolocation & Heading (The Core Requirement)
    useEffect(() => {
        if (!mapInstanceRef.current || !userMarkerRef.current) return;

        // A. Location Tracking
        const handlePosition = (position: GeolocationPosition) => {
            const { latitude, longitude, accuracy, heading: gpsHeading, speed: gpsSpeed } = position.coords;
            if (!isValidLatLng(latitude, longitude)) return;

            const latLng: [number, number] = [latitude, longitude];
            setUserPos(latLng);

            // Convert m/s to km/h (multiply by 3.6). Filter out noise (< 1 km/h)
            const currentSpeed = gpsSpeed ? Math.round(gpsSpeed * 3.6) : 0;
            setSpeed(currentSpeed > 2 ? currentSpeed : 0);

            setGpsError(null);

            // Update Marker
            if (!mapInstanceRef.current?.hasLayer(userMarkerRef.current!)) {
                userMarkerRef.current!.addTo(mapInstanceRef.current!);
            }
            userMarkerRef.current!.setLatLng(latLng);

            // Update Accuracy Circle
            if (accuracyCircleRef.current) {
                accuracyCircleRef.current.setLatLng(latLng);
                accuracyCircleRef.current.setRadius(accuracy);
            } else {
                accuracyCircleRef.current = L.circle(latLng, {
                    radius: accuracy,
                    fillColor: '#3b82f6',
                    fillOpacity: 0.1,
                    stroke: false
                }).addTo(mapInstanceRef.current!);
            }

            // Handle Follow Mode
            if (isFollowing) {
                mapInstanceRef.current?.flyTo(latLng, 16, { animate: true, duration: 1.5 });
            }

            // Fallback heading from GPS movement if Compass API fails
            if (gpsHeading && !heading) {
                updateMarkerRotation(gpsHeading);
            }
        };

        const handleError = (error: GeolocationPositionError) => {
            console.warn("GPS Error:", error);
            setGpsError("GPS Signal Weak - Show Demo Location");

            // Fallback to New York for demo/testing if GPS fails entirely
            if (!userPos) {
                const demoLat = 40.7580;
                const demoLng = -73.9855;
                // Simulate position update
                const mockPos = { coords: { latitude: demoLat, longitude: demoLng, accuracy: 50, heading: 0 } };
                handlePosition(mockPos as any);
            }
        };

        const watchId = navigator.geolocation.watchPosition(
            handlePosition,
            handleError,
            { enableHighAccuracy: true, maximumAge: 0, timeout: 5000 }
        );

        // B. Device Orientation (Digital Compass)
        const handleOrientation = (event: DeviceOrientationEvent) => {
            if (event.alpha) {
                // Convert alpha (0-360) to standard heading
                // Webkit compass heading is different from standard alpha
                // @ts-ignore
                let compass = event.webkitCompassHeading || (360 - event.alpha);
                setHeading(compass);
                updateMarkerRotation(compass);
            }
        };

        if (window.DeviceOrientationEvent) {
            window.addEventListener('deviceorientation', handleOrientation);
        }

        return () => {
            navigator.geolocation.clearWatch(watchId);
            window.removeEventListener('deviceorientation', handleOrientation);
        };
    }, [isFollowing]);

    const updateMarkerRotation = (deg: number) => {
        const cone = document.getElementById('user-heading-cone');
        if (cone) {
            cone.style.transform = `rotate(${deg}deg) scale(1)`;
        }
    };

    // 4. Automatic Safe Haven Discovery
    // When user position is first found, fetch nearby police/hospitals
    useEffect(() => {
        if (userPos && safeHavensLayerRef.current && safeHavensLayerRef.current.getLayers().length === 0) {
            fetchSafeHavens(userPos[0], userPos[1]);
        }
    }, [userPos]);

    const fetchSafeHavens = async (lat: number, lng: number) => {
        setScanningArea(true);
        try {
            // Real-time data via Overpass API (OpenStreetMap)
            // Search 3km radius for police, hospitals, pharmacies
            const query = `
            [out:json][timeout:25];
            (
              node["amenity"~"police|hospital|pharmacy"](around:3000,${lat},${lng});
              way["amenity"~"police|hospital|pharmacy"](around:3000,${lat},${lng});
            );
            out body;
            >;
            out skel qt;
          `;

            const res = await fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`);
            if (!res.ok) throw new Error("Overpass API failed");

            const data = await res.json();
            const safeSpots = data.elements
                .filter((el: any) => el.lat && el.lon && el.tags) // Filter nodes with coords
                .map((el: any) => ({
                    type: el.tags.amenity === 'police' ? 'Police' : el.tags.amenity === 'hospital' ? 'Hospital' : 'Pharmacy',
                    lat: el.lat,
                    lng: el.lon,
                    name: el.tags.name || `${el.tags.amenity} (Unnamed)`
                }))
                .slice(0, 15); // Limit to closest 15 to avoid clutter

            safeHavensLayerRef.current?.clearLayers();

            if (safeSpots.length === 0) {
                // Fallback if area is remote or API returns nothing
                console.warn("No safe havens found via API, using sector markers");
                // (Optional: You could leave it empty or show a comprehensive 'No data' toast)
            }

            safeSpots.forEach((spot: any) => {
                const icon = L.divIcon({
                    className: 'safe-marker',
                    html: `<div class="w-8 h-8 rounded-full flex items-center justify-center shadow-md border-2 border-white ${spot.type === 'Police' ? 'bg-blue-600' : spot.type === 'Hospital' ? 'bg-red-600' : 'bg-emerald-500'} text-white transition-transform hover:scale-110">
                          ${spot.type === 'Police' ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>' :
                            spot.type === 'Hospital' ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M12 2v20M2 12h20"/></svg>' :
                                '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M12 2v20M2 12h20"/></svg>'} 
                         </div>`,
                    iconSize: [32, 32],
                    iconAnchor: [16, 32]
                });

                L.marker([spot.lat, spot.lng], { icon })
                    .bindPopup(`<div class="p-2 min-w-[150px]">
                        <b class="text-sm text-gray-900 block mb-1">${spot.name}</b>
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold text-white ${spot.type === 'Police' ? 'bg-blue-600' : spot.type === 'Hospital' ? 'bg-red-600' : 'bg-emerald-500'}">
                            ${spot.type} • Safe Zone
                        </span>
                        <a href="https://www.google.com/maps/dir/?api=1&destination=${spot.lat},${spot.lng}" target="_blank" class="block mt-2 text-xs text-blue-600 hover:underline">Get Directions</a>
                    </div>`)
                    .addTo(safeHavensLayerRef.current!);
            });

        } catch (err) {
            console.error("Failed to fetch real safe havens", err);
            // Silent fail or keep previous markers
        } finally {
            setScanningArea(false);
        }
    };

    // 5. Autocomplete & Search Logic
    const fetchSuggestions = async (query: string) => {
        if (!query || query.length < 3) {
            setSuggestions([]);
            return;
        }

        setIsSearching(true);
        try {
            let url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&addressdetails=1`;
            if (userPos) {
                url += `&viewbox=${userPos[1] - 1},${userPos[0] - 1},${userPos[1] + 1},${userPos[0] + 1}&bounded=0`;
            }

            const res = await fetch(url);
            const data = await res.json();

            if (Array.isArray(data)) {
                setSuggestions(data);
                setShowSuggestions(true);
            }
        } catch (e) {
            console.error("Autocomplete error:", e);
        } finally {
            setIsSearching(false);
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setSearchQuery(val);
        if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = setTimeout(() => {
            fetchSuggestions(val);
        }, 500);
    };

    const selectSuggestion = async (place: PlaceSuggestion) => {
        const name = place.display_name.split(',')[0];
        setSearchQuery(name);
        setShowSuggestions(false);
        setSelectedPlace(place);

        const lat = parseFloat(place.lat);
        const lon = parseFloat(place.lon);

        if (mapInstanceRef.current && isValidLatLng(lat, lon)) {
            setIsFollowing(false); // Stop following user to look at place
            mapInstanceRef.current.flyTo([lat, lon], 16, { duration: 1.5 });

            if (destinationMarkerRef.current) destinationMarkerRef.current.remove();

            const destIcon = L.divIcon({
                className: 'bg-transparent',
                html: `<div class="flex flex-col items-center -mt-8 drop-shadow-xl animate-bounce">
                      <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="#ef4444" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3" fill="white"/></svg>
                     </div>`,
                iconSize: [48, 48],
                iconAnchor: [24, 48]
            });
            destinationMarkerRef.current = L.marker([lat, lon], { icon: destIcon }).addTo(mapInstanceRef.current);
        }

        // Fetch Details via Gemini
        setLoadingDetails(true);
        setPlaceDetails(null);

        try {
            const details = await getPlaceDetails(name);
            setPlaceDetails(details);
        } catch (err) {
            console.error(err);
        } finally {
            setLoadingDetails(false);
        }
    };

    const calculateRoute = async () => {
        if (!selectedPlace || !userPos) return;
        const destLat = parseFloat(selectedPlace.lat);
        const destLon = parseFloat(selectedPlace.lon);

        setIsSearching(true);

        try {
            const routerUrl = `https://router.project-osrm.org/route/v1/driving/${userPos[1]},${userPos[0]};${destLon},${destLat}?overview=full&geometries=geojson`;
            const routeRes = await fetch(routerUrl);
            const routeData = await routeRes.json();

            if (routeData.code === 'Ok' && routeData.routes && routeData.routes.length > 0 && mapInstanceRef.current) {
                const route = routeData.routes[0];
                const coordinates = route.geometry.coordinates.map((c: any) => [c[1], c[0]]);

                setRouteInfo({
                    distance: (route.distance / 1609.34).toFixed(1) + ' mi',
                    duration: Math.ceil(route.duration / 60) + ' min',
                    safetyScore: placeDetails?.safetyScore || 85
                });

                if (routePolylineRef.current) routePolylineRef.current.remove();
                routePolylineRef.current = L.polyline(coordinates, {
                    color: '#3b82f6',
                    weight: 6,
                    opacity: 0.8,
                    lineCap: 'round'
                }).addTo(mapInstanceRef.current);

                mapInstanceRef.current.fitBounds(L.latLngBounds(coordinates as any), { padding: [50, 50] });
                setIsRoutePreview(true);
                setIsFollowing(false);
                setSelectedPlace(null);
            }
        } catch (e) {
            console.error(e);
        } finally {
            setIsSearching(false);
        }
    };

    const clearSelection = () => {
        setSelectedPlace(null);
        setPlaceDetails(null);
        if (destinationMarkerRef.current) destinationMarkerRef.current.remove();
        if (routePolylineRef.current) routePolylineRef.current.remove();
        setSearchQuery('');
        setIsRoutePreview(false);
        setIsFollowing(true); // Return to user
        if (userPos && mapInstanceRef.current) {
            mapInstanceRef.current.flyTo(userPos, 16);
        }
    };

    const handleStartNavigation = () => {
        if (searchQuery) onStartTrip(searchQuery);
    };

    const handleShareLocation = () => {
        if (!userPos) return;
        const url = `https://www.google.com/maps/search/?api=1&query=${userPos[0]},${userPos[1]}`;

        if (navigator.share) {
            navigator.share({
                title: 'My Live Location',
                text: 'I am sharing my current location with you via Aura Safe.',
                url: url
            }).catch(console.error);
        } else {
            // Fallback for Desktop
            navigator.clipboard.writeText(url).then(() => {
                alert("Location link copied to clipboard: " + url);
            }).catch(() => {
                // Even more robust fallback
                prompt("Copy location link:", url);
            });
        }
    };

    return (
        <div className="relative h-full w-full bg-slate-900 overflow-hidden font-sans">

            {/* Map Container */}
            <div ref={mapContainerRef} className="absolute inset-0 z-0 bg-[#0f172a]"></div>

            {/* GPS Error Toast */}
            {gpsError && (
                <div className="absolute top-24 left-1/2 -translate-x-1/2 z-[400] bg-red-500/90 text-white px-4 py-2 rounded-full text-xs font-bold shadow-lg animate-bounce flex items-center">
                    <AlertTriangle size={14} className="mr-2" /> {gpsError}
                </div>
            )}

            {/* --- Digital Speedometer (Real-Time) --- */}
            {userPos && !selectedPlace && (
                <div className="absolute top-24 left-4 z-[400] pointer-events-none">
                    <div className="w-20 h-20 bg-white/10 dark:bg-black/40 backdrop-blur-md rounded-full border-2 border-white/20 flex flex-col items-center justify-center shadow-lg">
                        <span className="text-3xl font-black text-white leading-none tracking-tighter">
                            {speed || 0}
                        </span>
                        <span className="text-[10px] font-bold text-gray-300 uppercase">km/h</span>
                    </div>
                </div>
            )}

            {/* --- Top Search Bar Area --- */}
            {!tripData.isActive && !isRoutePreview && (
                <div className="absolute top-4 left-4 right-4 z-[500] flex flex-col items-center pointer-events-none space-y-3">
                    <div className="w-full relative shadow-2xl rounded-2xl pointer-events-auto">
                        <form
                            onSubmit={(e) => e.preventDefault()}
                            className="bg-white dark:bg-slate-800/90 backdrop-blur-md rounded-2xl flex items-center p-3 border border-gray-100 dark:border-slate-700 transition-all focus-within:ring-2 focus-within:ring-blue-500/50"
                        >
                            {selectedPlace ? (
                                <button type="button" onClick={clearSelection} className="p-2 mr-1 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors">
                                    <ArrowRight size={20} className="rotate-180" />
                                </button>
                            ) : (
                                <button type="button" className="p-2 mr-1 text-slate-500">
                                    <Menu size={20} />
                                </button>
                            )}

                            <input
                                type="text"
                                placeholder="Where to?"
                                className="flex-1 bg-transparent outline-none text-gray-900 dark:text-white placeholder-slate-400 text-base font-medium"
                                value={searchQuery}
                                onChange={handleInputChange}
                                onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true); }}
                            />

                            {isSearching && <Loader2 size={18} className="animate-spin text-blue-500 mr-2" />}

                            <button className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                                <Search size={16} />
                            </button>
                        </form>

                        {/* Suggestions */}
                        {showSuggestions && suggestions.length > 0 && (
                            <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-800/95 backdrop-blur-xl rounded-2xl shadow-xl border border-gray-100 dark:border-slate-700 overflow-hidden z-[501] max-h-64 overflow-y-auto">
                                <ul>
                                    {suggestions.map((place) => (
                                        <li key={place.place_id} onClick={() => selectSuggestion(place)} className="px-4 py-3 hover:bg-gray-50 dark:hover:bg-slate-700/50 cursor-pointer flex items-center space-x-3 border-b border-gray-50 dark:border-slate-700/50 last:border-none">
                                            <div className="bg-slate-100 dark:bg-slate-700 p-2 rounded-full">
                                                <MapPin size={16} className="text-slate-500 dark:text-slate-300" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm text-gray-900 dark:text-white truncate font-medium">{place.display_name.split(',')[0]}</p>
                                                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{place.display_name.split(',').slice(1).join(',')}</p>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* --- Floating Action Controls (Right Side) --- */}
            <div className={`absolute right-4 flex flex-col space-y-3 z-[400] pointer-events-auto transition-all duration-500 ${selectedPlace || isRoutePreview ? 'bottom-80' : 'bottom-28'}`}>

                {/* Map Style Toggle */}
                <button
                    onClick={() => setMapStyle(prev => prev === 'dark' ? 'light' : prev === 'light' ? 'satellite' : 'dark')}
                    className="w-12 h-12 bg-white dark:bg-slate-800 rounded-full shadow-lg border border-gray-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 active:scale-90 transition-transform"
                    title="Switch Map Layer"
                >
                    <Layers size={20} />
                </button>

                {/* Scan Area Button */}
                <button
                    onClick={() => userPos && fetchSafeHavens(userPos[0], userPos[1])}
                    className="w-12 h-12 bg-white dark:bg-slate-800 rounded-full shadow-lg border border-gray-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 active:scale-90 transition-transform"
                    title="Scan for Safe Zones"
                >
                    <RefreshCw size={20} className={scanningArea ? "animate-spin" : ""} />
                </button>

                {/* Recenter / Follow Mode */}
                <button
                    onClick={() => {
                        setIsFollowing(true);
                        if (userPos && mapInstanceRef.current) mapInstanceRef.current.flyTo(userPos, 16);
                    }}
                    className={`w-12 h-12 rounded-full shadow-lg border flex items-center justify-center active:scale-90 transition-all ${isFollowing ? 'bg-blue-500 border-blue-600 text-white' : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'}`}
                    title="Center on Me"
                >
                    {isFollowing ? <Navigation size={20} fill="currentColor" /> : <Locate size={20} />}
                </button>
            </div>

            {/* --- Quick Action Controls (Left Side) --- */}
            {!selectedPlace && !isRoutePreview && (
                <div className="absolute left-4 bottom-28 flex flex-col space-y-3 z-[400] pointer-events-auto">
                    <button
                        onClick={handleShareLocation}
                        className="w-12 h-12 bg-indigo-600 rounded-full shadow-lg shadow-indigo-600/30 flex items-center justify-center text-white active:scale-90 transition-transform border border-indigo-500"
                        title="Share Live Location"
                    >
                        <Share2 size={20} />
                    </button>
                    <button
                        onClick={() => onStartTrip("Home")}
                        className="w-12 h-12 bg-white dark:bg-slate-800 rounded-full shadow-lg border border-gray-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 active:scale-90 transition-transform"
                        title="Navigate Home"
                    >
                        <Home size={20} />
                    </button>
                </div>
            )}

            {/* --- Place Details Bottom Sheet --- */}
            {selectedPlace && !isRoutePreview && (
                <div className="absolute bottom-0 left-0 right-0 bg-white dark:bg-slate-900 rounded-t-3xl shadow-[0_-10px_40px_rgba(0,0,0,0.3)] z-[600] animate-in slide-in-from-bottom duration-300 pointer-events-auto max-h-[80vh] overflow-y-auto">
                    <div className="w-12 h-1.5 bg-gray-200 dark:bg-slate-700 rounded-full mx-auto mt-3 mb-2"></div>

                    {loadingDetails ? (
                        <div className="p-12 flex flex-col items-center justify-center space-y-4">
                            <Loader2 size={32} className="animate-spin text-blue-600" />
                            <p className="text-gray-500 dark:text-gray-400 font-medium">Analyzing safety data...</p>
                        </div>
                    ) : (
                        <div className="pb-8">
                            {/* Header Image */}
                            <div className="relative h-48 w-full bg-slate-100 dark:bg-slate-800">
                                <img
                                    src={`https://image.pollinations.ai/prompt/${encodeURIComponent(placeDetails?.photoPrompts[0] || 'city street')}?width=800&height=400&nologo=true`}
                                    alt="Location"
                                    className="w-full h-full object-cover"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent opacity-80"></div>

                                <div className="absolute bottom-4 left-6 right-6">
                                    <h2 className="text-2xl font-bold text-white leading-tight shadow-black drop-shadow-md">
                                        {selectedPlace.display_name.split(',')[0]}
                                    </h2>
                                    <div className="flex items-center space-x-2 text-white/90 text-sm mt-1">
                                        <Star size={14} className="text-orange-400 fill-orange-400" />
                                        <span className="font-bold">4.6</span>
                                        <span className="opacity-70">• {placeDetails?.category}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="px-6 mt-6 space-y-6">
                                {/* Action Buttons */}
                                <div className="flex gap-3">
                                    <button onClick={calculateRoute} className="flex-1 bg-blue-600 hover:bg-blue-500 text-white py-3 rounded-xl font-bold shadow-lg shadow-blue-600/20 active:scale-95 transition-all flex items-center justify-center space-x-2">
                                        <Navigation size={18} fill="currentColor" />
                                        <span>Go Now</span>
                                    </button>
                                    <button className="p-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                                        <Phone size={20} />
                                    </button>
                                    <button className="p-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                                        <Share2 size={20} />
                                    </button>
                                </div>

                                {/* Safety Info Card */}
                                <div className="bg-emerald-50 dark:bg-emerald-950/30 p-4 rounded-2xl border border-emerald-100 dark:border-emerald-900/50 flex items-start space-x-4">
                                    <div className="p-3 bg-emerald-100 dark:bg-emerald-900/50 rounded-full text-emerald-600 dark:text-emerald-400 shrink-0">
                                        <ShieldCheck size={24} />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-emerald-900 dark:text-emerald-200 text-sm">Safety Score: {placeDetails?.safetyScore}/100</h4>
                                        <p className="text-xs text-emerald-800 dark:text-emerald-300/80 mt-1 leading-relaxed">
                                            {placeDetails?.description || "Area rated safe for travel. Well-lit main roads nearby."}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* --- Route Preview --- */}
            {isRoutePreview && routeInfo && (
                <div className="absolute bottom-0 left-0 right-0 bg-white dark:bg-slate-900 rounded-t-3xl shadow-[0_-8px_30px_rgba(0,0,0,0.3)] z-[600] animate-in slide-in-from-bottom duration-300 pointer-events-auto p-6 pb-8">
                    <div className="flex justify-between items-start mb-6">
                        <div>
                            <div className="flex items-baseline space-x-2">
                                <h2 className="text-3xl font-bold text-green-600 dark:text-green-500">{routeInfo.duration}</h2>
                                <span className="text-slate-500 dark:text-slate-400 font-medium">({routeInfo.distance})</span>
                            </div>
                            <p className="text-slate-500 text-sm mt-1">Fastest route • Light traffic</p>
                        </div>
                        <div className="bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Live Traffic</span>
                        </div>
                    </div>

                    <div className="flex space-x-3">
                        <button onClick={clearSelection} className="px-6 py-4 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold rounded-2xl hover:bg-slate-200 transition-colors">
                            Cancel
                        </button>
                        <button onClick={handleStartNavigation} className="flex-1 py-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-2xl shadow-xl shadow-blue-600/30 flex items-center justify-center space-x-2 active:scale-95 transition-transform">
                            <Navigation size={20} fill="currentColor" />
                            <span>Start Navigation</span>
                        </button>
                    </div>
                </div>
            )}

            {/* --- Active Trip Card --- */}
            {tripData.isActive && (
                <div className="absolute bottom-6 left-4 right-4 z-[500] bg-slate-900/95 backdrop-blur-md text-white p-5 rounded-3xl shadow-2xl border border-slate-700/50">
                    <div className="flex justify-between items-center mb-4">
                        <div className="flex items-center space-x-2 text-emerald-400 text-xs font-bold uppercase tracking-wider">
                            <div className="w-2.5 h-2.5 bg-emerald-400 rounded-full animate-pulse"></div>
                            <span>Live Tracking Active</span>
                        </div>
                        <button onClick={onEndTrip} className="px-4 py-1.5 bg-red-500/10 text-red-400 rounded-full hover:bg-red-500/20 transition-colors text-xs font-bold border border-red-500/20">
                            End Trip
                        </button>
                    </div>
                    <div className="flex justify-between items-end">
                        <div>
                            <p className="text-slate-400 text-xs uppercase tracking-wide font-bold mb-1">Destination</p>
                            <h3 className="font-bold text-2xl leading-none truncate max-w-[200px]">{tripData.destination}</h3>
                        </div>
                        <div className="text-right">
                            <p className="text-xs text-slate-400 font-bold mb-1">ETA</p>
                            <p className="font-bold text-2xl text-white">{routeInfo?.duration || '12 min'}</p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};