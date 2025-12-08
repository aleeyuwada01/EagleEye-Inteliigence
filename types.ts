
export enum UserRole {
  CHIEF_COMMANDER = 'CHIEF_COMMANDER',
  OFFICER = 'OFFICER'
}

export interface User {
  id: string;
  username: string;
  role: UserRole;
  createdAt: string;
}

export interface FacePPSettings {
  apiKey: string;
  apiSecret: string;
  useProxy?: boolean; 
  region?: 'US' | 'CN';
}

export interface Biometrics {
  gender: { value: 'Male' | 'Female', confidence: number };
  age: { value: number };
  emotion: { [key: string]: number }; // e.g. happiness: 99.9
}

export interface Suspect {
  faceToken: string;
  name: string;
  crime: string;
  nin: string; // National Identity Number
  location: string;
  imageUrl: string;
  sourceUrl: string; // For crawled data
  isRelativeToId?: string; // ID of another suspect if genetically linked
  coordinates?: { lat: number; lng: number }; // Geospatial data
  
  // Advanced Fields
  dob?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER';
  physicalMarks?: string; // Tattoos, scars
  status?: 'WANTED' | 'IN_CUSTODY' | 'CLEARED' | 'DECEASED';
  notes?: string;
}

export interface AuditLog {
  logId: string;
  officerId: string;
  searchImagePath: string; // Base64 or URL
  timestamp: string;
  resultCount: number;
  searchType: 'LOCAL' | 'DEEP_WEB';
}

export interface SearchResult {
  suspect: Suspect;
  confidence: number;
  matchType: 'EXACT' | 'RELATIVE' | 'NONE';
}

export interface CrawlerStatus {
  isRunning: boolean;
  facesIndexed: number;
  currentUrl: string;
  logs: string[];
}