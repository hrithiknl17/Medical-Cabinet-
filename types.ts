
export interface FamilyMember {
  id: string;
  name: string;
  relation: string;
  color: string;
  avatar?: string;
}

export interface User {
  phoneNumber: string;
  name: string;
  email: string;
  bloodGroup: string;
}

export interface Medicine {
  id: string;
  memberId: string;
  name: string;
  expiryDate: string;
  indications: string;
  dosage: string;
  image?: string;
  category?: string;
  quantity: number;
  unit: string;
}

export interface PrescriptionMedicine {
  name: string;
  dosage: string;
}

export interface Prescription {
  id: string;
  memberId: string;
  date: string;
  doctorName: string;
  medicines: PrescriptionMedicine[];
  images?: string[]; // Multiple images support
}

export interface MedicalRecord {
  id: string;
  memberId: string;
  date: string;
  doctorName: string;
  hospitalName: string;
  diagnosis: string;
  notes: string;
  followUpDate?: string;
  images?: string[]; // Multiple images support
}

export interface DosageSchedule {
  id: string;
  memberId: string;
  medicineId: string;
  medicineName: string; // Cache name for easier display
  time: string; // "HH:MM" 24h format
  dosage: string; // "1 tablet"
  days: string[]; // ["Mon", "Tue"] etc. or "Daily"
  active: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export type View = 'cabinet' | 'chat' | 'prescriptions' | 'records' | 'timeline' | 'animator' | 'family' | 'profile' | 'login' | 'edit-profile' | 'schedule';

export enum ExpiryStatus {
  EXPIRED = 'expired',
  EXPIRING_SOON = 'expiring_soon',
  VALID = 'valid'
}

export type SortOption = 'expiry' | 'name' | 'category' | 'stock';

export interface VideoGenerationState {
  status: 'idle' | 'checking_key' | 'uploading' | 'processing' | 'completed' | 'error';
  progress: number;
  videoUrl?: string;
  error?: string;
}
