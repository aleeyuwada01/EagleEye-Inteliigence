
import { User, Suspect, AuditLog, UserRole } from '../types';

// Seed data for the "Face++" database simulation
const SEED_SUSPECTS: Suspect[] = [
  {
    faceToken: 'ft_001',
    name: 'Emmanuel Okafor',
    crime: 'Armed Robbery',
    nin: 'NIN-9928312',
    location: 'Lagos, Ikeja',
    imageUrl: 'https://picsum.photos/id/1025/200/200',
    sourceUrl: 'police_db',
    status: 'WANTED', // Seeded as HVT
    coordinates: { lat: 6.6018, lng: 3.3515 } // Ikeja
  },
  {
    faceToken: 'ft_002',
    name: 'Chinedu Eze',
    crime: 'Cybercrime (Yahoo)',
    nin: 'NIN-1122334',
    location: 'Abuja, FCT',
    imageUrl: 'https://picsum.photos/id/1012/200/200',
    sourceUrl: 'police_db',
    status: 'CLEARED',
    coordinates: { lat: 9.0765, lng: 7.3986 } // Abuja
  },
  {
    faceToken: 'ft_003',
    name: 'Adebayo Adebayo',
    crime: 'Petty Theft',
    nin: 'NIN-5566778',
    location: 'Ibadan',
    imageUrl: 'https://picsum.photos/id/1005/200/200',
    sourceUrl: 'punch.ng',
    isRelativeToId: 'ft_001', // Genetic link to Emmanuel
    status: 'IN_CUSTODY',
    coordinates: { lat: 7.3775, lng: 3.9470 } // Ibadan
  }
];

class DatabaseService {
  private USER_KEY = 'eagleeye_users';
  private SUSPECT_KEY = 'eagleeye_suspects';
  private AUDIT_KEY = 'eagleeye_audits';

  constructor() {
    try {
        this.init();
    } catch (e) {
        console.error("DB Initialization Failed:", e);
    }
  }

  private init() {
    try {
        if (!localStorage.getItem(this.SUSPECT_KEY)) {
            localStorage.setItem(this.SUSPECT_KEY, JSON.stringify(SEED_SUSPECTS));
        }
        if (!localStorage.getItem(this.AUDIT_KEY)) {
            localStorage.setItem(this.AUDIT_KEY, JSON.stringify([]));
        }
    } catch (e) {
        console.error("Error seeding DB:", e);
    }
  }

  // Safe JSON parse helper
  private safeGet<T>(key: string, defaultValue: T): T {
    try {
        const item = localStorage.getItem(key);
        return item ? JSON.parse(item) : defaultValue;
    } catch (e) {
        console.error(`Error parsing ${key}:`, e);
        // Recover by resetting key if needed, or just return default
        return defaultValue;
    }
  }

  // Safe write helper
  private safeSet(key: string, value: any): void {
      try {
          localStorage.setItem(key, JSON.stringify(value));
      } catch (e) {
          console.error(`Error writing ${key}:`, e);
      }
  }

  // --- User Operations ---
  getUsers(): User[] {
    return this.safeGet<User[]>(this.USER_KEY, []);
  }

  addUser(user: User): void {
    const users = this.getUsers();
    users.push(user);
    this.safeSet(this.USER_KEY, users);
  }

  bulkCreateOfficers(count: number): void {
    const users = this.getUsers();
    const startIdx = users.length + 1;
    for (let i = 0; i < count; i++) {
      users.push({
        id: `off_${Date.now()}_${i}`,
        username: `Officer_${(startIdx + i).toString().padStart(3, '0')}`,
        role: UserRole.OFFICER,
        createdAt: new Date().toISOString()
      });
    }
    this.safeSet(this.USER_KEY, users);
  }

  // --- Suspect Operations ---
  getSuspects(): Suspect[] {
    return this.safeGet<Suspect[]>(this.SUSPECT_KEY, []);
  }

  addSuspect(suspect: Suspect): void {
    const suspects = this.getSuspects();
    suspects.push(suspect);
    this.safeSet(this.SUSPECT_KEY, suspects);
  }

  updateSuspect(updatedSuspect: Suspect): void {
    const suspects = this.getSuspects();
    const index = suspects.findIndex(s => s.faceToken === updatedSuspect.faceToken);
    if (index !== -1) {
        suspects[index] = updatedSuspect;
        this.safeSet(this.SUSPECT_KEY, suspects);
    }
  }

  updateSuspectStatus(faceToken: string, status: Suspect['status']): void {
    const suspects = this.getSuspects();
    const index = suspects.findIndex(s => s.faceToken === faceToken);
    if (index !== -1) {
        suspects[index].status = status;
        this.safeSet(this.SUSPECT_KEY, suspects);
    }
  }

  // --- Audit Operations ---
  getAuditLogs(): AuditLog[] {
    return this.safeGet<AuditLog[]>(this.AUDIT_KEY, []);
  }

  logSearch(log: AuditLog): void {
    const logs = this.getAuditLogs();
    logs.unshift(log); // Newest first
    this.safeSet(this.AUDIT_KEY, logs);
  }
}

export const db = new DatabaseService();
