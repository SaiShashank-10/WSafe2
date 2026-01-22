
export enum AppMode {
  NORMAL = 'NORMAL',
  CAUTION = 'CAUTION',
  EMERGENCY = 'EMERGENCY'
}

export type UserRole = 'USER' | 'GUARDIAN';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
}

export interface Message {
  id: string;
  senderId: string;
  text: string;
  timestamp: string;
  isRead: boolean;
  type: 'text' | 'image' | 'audio';
}

export interface MonitoredUser {
  id: string;
  name: string;
  avatar?: string;
  battery: BatteryState;
  location: { lat: number; lng: number };
  status: AppMode;
  lastUpdate: string;
  sirenActive: boolean;
  isMoving: boolean;
  address: string;
  phone?: string;
  speed?: number;
}

export interface LocationData {
  latitude: number;
  longitude: number;
  address?: string;
  accuracy?: number;
  timestamp: number;
}

export interface Contact {
  id: string;
  name: string;
  phone: string;
  relationship: string;
  isGuardian: boolean;
  avatarUrl?: string;
  status?: 'Safe' | 'Moving' | 'Inactive' | 'Alert';
  lastSeen?: string;
}

export interface NearbyAlert {
  id: string;
  type: 'POLICE' | 'FIRE' | 'MEDICAL' | 'COMMUNITY';
  title: string;
  distance: string;
  timeAgo: string;
  level: 'HIGH' | 'MEDIUM' | 'LOW';
  code?: string; // e.g., "10-31"
}

export interface ActivityLog {
  time: string;
  message: string;
  source: string;
}

export interface SafetyInsight {
  areaScore: number; // 0-100
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH';
  summary: string;
  // Detailed Metrics
  lightingLevel: string; // e.g., "450 Lux (Bright)"
  crowdDensity: string; // e.g., "Moderate (12 ppl/min)"
  patrolFrequency: string; // e.g., "High (Every 15m)"
  crimeTrend: 'Stable' | 'Rising' | 'Falling';
  recentReportsCount: number;
  activityLog: ActivityLog[];
}

export interface IncidentReport {
  id: string;
  date: string;
  time: string;
  location: string;
  type: 'SOS' | 'Fall Detected' | 'Voice Trigger' | 'Manual' | 'Test';
  duration: string;
  evidence: {
    audio: boolean;
    video: boolean;
    locationTrace: boolean;
  };
  synced: boolean;
}

export interface TripData {
  isActive: boolean;
  destination: string;
  eta: string;
  sharedWith: string[];
}

export interface AppSettings {
  fallDetection: boolean;
  shakeSos: boolean;
  voiceActivation: boolean;
  ghostMode: boolean;
  checkIns: boolean;
  lowBatteryAlert: boolean;
  sirenType: 'POLICE' | 'AMBULANCE' | 'ALARM';
}

export interface CheckInTimer {
  active: boolean;
  endTime: number | null;
  message: string;
}

export interface BatteryState {
  level: number;
  charging: boolean;
}
