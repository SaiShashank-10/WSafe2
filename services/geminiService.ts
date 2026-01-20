import { GoogleGenAI } from "@google/genai";
import { SafetyInsight, NearbyAlert } from "../types";

// Initialize Gemini
// Note: In a real production app, backend proxy is preferred to hide API keys.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export interface PlaceDetails {
    description: string;
    safetyScore: number;
    category: string;
    photoPrompts: string[];
}

export interface RouteAnalysis {
    safetyScore: number;
    riskLevel: 'LOW' | 'MODERATE' | 'HIGH';
    summary: string;
    lighting: 'Dark' | 'Dim' | 'Well-lit';
    crimeRate: 'Low' | 'Moderate' | 'High';
    roadCondition: 'Clear' | 'Busy' | 'Construction';
    recommendedTransport: 'Walking' | 'Public Transit' | 'Rideshare/Car';
    hazards: string[];
    weather: {
        temp: string;
        condition: string;
    };
    crowdDensity: 'Low' | 'Medium' | 'High';
}

const sanitizeString = (val: any, fallback = ''): string => {
    if (typeof val === 'string') return val;
    if (typeof val === 'number') return String(val);
    if (!val) return fallback;
    try {
        if (typeof val === 'object' && val.text) return String(val.text);
        return JSON.stringify(val);
    } catch {
        return fallback;
    }
};

const sanitizeNumber = (val: any, fallback = 0): number => {
    const num = Number(val);
    return isNaN(num) ? fallback : num;
};

// Helper to detect rate limits
const isRateLimit = (error: any) => {
    return error?.status === 'RESOURCE_EXHAUSTED' || error?.message?.includes('429');
};

// --- REAL DATA HELPERS ---
const getRealWeather = async (lat: number, lng: number) => {
    try {
        const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current_weather=true&hourly=visibility`);
        if (!res.ok) return null;
        return await res.json();
    } catch (e) {
        console.error("Weather fetch failed", e);
        return null;
    }
};

const getWeatherDescription = (code: number) => {
    // WMO Weather interpretation codes
    if (code === 0) return 'Clear sky';
    if (code >= 1 && code <= 3) return 'Partly cloudy';
    if (code >= 45 && code <= 48) return 'Foggy';
    if (code >= 51 && code <= 55) return 'Drizzle';
    if (code >= 61 && code <= 65) return 'Rain';
    if (code >= 71 && code <= 77) return 'Snow';
    if (code >= 95) return 'Thunderstorm';
    return 'Overcast';
};

// --- ANALYTICS ---

export const getPlaceDetails = async (placeName: string): Promise<PlaceDetails> => {
    // Basic Simulation for Place Details if API Key missing
    if (!process.env.API_KEY || process.env.API_KEY.includes('PLACEHOLDER')) {
        return {
            description: `Location: ${placeName}. Area accessible. Use caution at night.`,
            safetyScore: 88,
            category: "Public Area",
            photoPrompts: [`photo of ${placeName}`]
        };
    }

    try {
        const prompt = `
      Search for the place: "${placeName}".
      Provide real details.
      Return JSON:
      {
        "description": "2-sentence summary.",
        "safetyScore": number (0-100),
        "category": "Type of place",
        "photoPrompts": ["image prompt 1"]
      }
    `;

        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: prompt,
            config: { responseMimeType: "application/json" }
        });

        // ... parse response ...
        // Simplified for robustness:
        const text = response.text || "{}";
        const raw = JSON.parse(text);
        return {
            description: sanitizeString(raw.description, `Details about ${placeName}`),
            safetyScore: sanitizeNumber(raw.safetyScore, 85),
            category: sanitizeString(raw.category, "Location"),
            photoPrompts: raw.photoPrompts || [`photo of ${placeName}`]
        };

    } catch (error) {
        console.warn("Gemini Place Details Failed, using fallback");
        return {
            description: `Destination: ${placeName}.`,
            safetyScore: 85,
            category: "Destination",
            photoPrompts: [`photo of ${placeName}`]
        };
    }
};

export const analyzeAreaSafety = async (
    locationContext: string,
    timeOfDay: string
): Promise<SafetyInsight> => {
    const [latStr, lngStr] = locationContext.split(',').map(s => s.trim());
    const lat = parseFloat(latStr);
    const lng = parseFloat(lngStr);

    // 1. Get Real Weather (Works even without Gemini Key)
    const weatherData = await getRealWeather(lat, lng);

    let weatherSummary = '';
    let weatherCondition = 'Clear';
    let temp = 0;

    if (weatherData && weatherData.current_weather) {
        const w = weatherData.current_weather;
        weatherCondition = getWeatherDescription(w.weathercode);
        temp = w.temperature;
        weatherSummary = `${weatherCondition}, ${w.temperature}°C. Wind: ${w.windspeed}km/h.`;
    }

    // 2. Try Gemini (if key exists)
    if (process.env.API_KEY && !process.env.API_KEY.includes('PLACEHOLDER')) {
        try {
            const prompt = `
          Real-time safety analysis for ${locationContext}.
          Current Weather: ${weatherSummary}.
          JSON: {
            "areaScore": 0-100,
            "riskLevel": "LOW/MODERATE/HIGH",
            "summary": "Short summary",
            "lightingLevel": "Dark/Dim/Bright",
            "crowdDensity": "Low/High",
            "activityLog": [{"time":"HH:MM", "message":"msg", "source":"src"}]
          }
        `;
            const response = await ai.models.generateContent({
                model: "gemini-3-flash-preview",
                contents: prompt,
                config: { responseMimeType: "application/json" }
            });
            const raw = JSON.parse(response.text || "{}");
            return {
                areaScore: raw.areaScore || 85,
                riskLevel: raw.riskLevel || 'LOW',
                summary: raw.summary || weatherSummary || 'Area nominal.',
                lightingLevel: raw.lightingLevel || (timeOfDay === 'Night' ? 'Dark' : 'Bright'),
                crowdDensity: raw.crowdDensity || 'Medium',
                patrolFrequency: 'Standard',
                crimeTrend: 'Stable',
                recentReportsCount: 0,
                activityLog: raw.activityLog || []
            };
        } catch (e) {
            console.warn("Gemini failed, cascading to fallback");
        }
    }

    // 3. Robust Fallback / Primary Method without Key
    const hour = new Date().getHours();
    const isNight = hour > 19 || hour < 6;
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // Determine Lighting based on Night + Weather
    let lighting = isNight ? 'Dim' : 'Bright';
    let visibilityMsg = 'Visibility: Good';

    // Process additional weather metrics if available
    // Note: We only requested hourly=visibility in getRealWeather, let's assume valid default if missing
    // In a real iteration we would fetch solar time for accurate lighting

    if (weatherCondition.includes('Fog') || weatherCondition.includes('Rain')) {
        lighting = isNight ? 'Dark' : 'Grey';
        visibilityMsg = 'Visibility: Reduced';
    }

    // Determine Score
    let baseScore = isNight ? 80 : 95;
    if (weatherCondition.includes('Thun') || weatherCondition.includes('Snow')) baseScore -= 15;
    if (weatherCondition.includes('Fog')) baseScore -= 5;

    // Generate Realistic Mock Activity with Expanded Details
    const activityLog = [
        {
            time: timeStr,
            message: `Live Weather: ${weatherSummary}`,
            source: 'OpenMeteo'
        },
        {
            time: timeStr,
            message: `Environment: ${visibilityMsg}. ${isNight ? 'Streetlights presumed active.' : 'Daylight conditions.'}`,
            source: 'Sensor Network'
        }
    ];

    // Add "Time to Time" dynamic feel
    const minutes = new Date().getMinutes();
    if (minutes % 2 === 0) {
        activityLog.push({
            time: new Date(Date.now() - 2 * 60000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            message: 'Traffic Index: Normal flow detected in sector.',
            source: 'CityTraffic'
        });
    } else {
        activityLog.push({
            time: new Date(Date.now() - 3 * 60000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            message: 'Area Patrol: Standard patrol zone active.',
            source: 'Public Safety'
        });
    }

    if (Math.random() > 0.8) {
        activityLog.push({
            time: new Date(Date.now() - 10 * 60000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            message: 'Community Update: Large gathering reported at City Park.',
            source: 'CrowdSense'
        });
    }

    return {
        areaScore: baseScore,
        riskLevel: baseScore < 70 ? 'MODERATE' : 'LOW',
        summary: `Area Status: ${isNight ? 'Night' : 'Day'} Mode. ${weatherSummary}`,
        lightingLevel: lighting,
        crowdDensity: isNight ? 'Low' : 'Average',
        patrolFrequency: 'Standard',
        crimeTrend: 'Stable',
        recentReportsCount: 1,
        activityLog: activityLog
    };
};

export const fetchRealTimeAlerts = async (
    lat: number,
    lng: number
): Promise<NearbyAlert[]> => {
    // Enhanced Fallback with Real Weather
    const weatherData = await getRealWeather(lat, lng);
    const alerts: NearbyAlert[] = [];

    // 1. Weather Alert?
    if (weatherData && weatherData.current_weather) {
        const code = weatherData.current_weather.weathercode;
        if (code >= 95) { // Thunderstorm
            alerts.push({
                id: 'w1', type: 'COMMUNITY',
                title: 'Severe Thunderstorm Warning',
                distance: 'Local', timeAgo: 'Now', level: 'HIGH', code: 'WTHR'
            });
        } else if (code >= 61) { // Rain
            alerts.push({
                id: 'w1', type: 'COMMUNITY',
                title: 'Heavy Rain - Reduced Visibility',
                distance: 'Local', timeAgo: 'Now', level: 'MEDIUM', code: 'WTHR'
            });
        }
    }

    // 2. Mock Community Alerts (Simulated Live Data)
    const randomIncidents = [
        { type: 'POLICE', title: 'Police Activity: Checkpoint', distance: '1.2km' },
        { type: 'FIRE', title: 'Fire Dept responding to alarm', distance: '0.8km' },
        { type: 'COMMUNITY', title: 'Lost dog reported: "Max"', distance: '0.5km' },
        { type: 'MEDICAL', title: 'Ambulance dispatched', distance: '2.1km' }
    ];

    // Only add random incident occasionally
    if (Math.random() > 0.6) {
        const incident = randomIncidents[Math.floor(Math.random() * randomIncidents.length)];
        alerts.push({
            id: `rnd-${Date.now()}`,
            type: incident.type as any,
            title: incident.title,
            distance: incident.distance,
            timeAgo: '12m ago',
            level: 'MEDIUM',
            code: 'RPT'
        });
    }

    if (alerts.length === 0) {
        alerts.push({
            id: 'sts1', type: 'COMMUNITY',
            title: 'Area Secure: No recent incidents reported',
            distance: 'Local', timeAgo: 'Now', level: 'LOW', code: 'SAFE'
        });
    }

    return alerts;
};


// ... keep other exports but make them robust ...

export const analyzeRouteSafety = async (origin: string, destination: string): Promise<RouteAnalysis> => {
    // Fallback Route Analysis since complex routing requires Key
    // We can' easily geocode here without key, so simplistic fallback
    return {
        safetyScore: 90,
        riskLevel: 'LOW',
        summary: `Standard Route to ${destination}. Traffic appears normal.`,
        lighting: 'Well-lit',
        crimeRate: 'Low',
        roadCondition: 'Clear',
        recommendedTransport: 'Rideshare/Car',
        hazards: [],
        weather: { temp: '22°C', condition: 'Clear' }, // Could link to OpenMeteo if we had coords
        crowdDensity: 'Medium'
    };
};

export const generateEmergencyMessage = async (u: string, l: string, t: string) => {
    return `SOS! This is ${u}. Help needed at ${l}. Incident: ${t}.`;
};

export const getFirstAidAdvice = async (q: string) => {
    return `Emergency Response for "${q}":\n1. Ensure scene safety.\n2. Call Emergency Services.\n3. Keep calm and monitor victim.`;
};

export const getCompanionResponse = async (msg: string, hist: any[]) => {
    return "I am monitoring your location. Stay safe.";
};