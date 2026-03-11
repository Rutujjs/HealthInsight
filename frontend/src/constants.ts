import { Patient, Hospital } from "./types";

/**
 * Optional UI-only thresholds
 * (can be used later for charts / alerts)
 */
export const THRESHOLDS = {
  HEART_RATE: { min: 60, max: 100 },
  OXYGEN: { min: 94 },
  TEMPERATURE: { min: 36.1, max: 37.2 },
};

/**
 * Nurse type for Admin Dashboard
 */
export interface Nurse {
  id: string;
  name: string;
  email?: string;
  isActive: boolean;
}

/**
 * Temporary placeholders
 * (UI depends on these – will be replaced with real backend data in Phase B)
 */
export const MOCK_NURSES: Nurse[] = [];
export const MOCK_PATIENTS: Patient[] = [];
export const MOCK_HOSPITALS: Hospital[] = [];
