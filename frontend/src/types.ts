// =======================
// USER & AUTH
// =======================

export enum UserRole {
  SUPER_ADMIN = "super_admin", // ✅ FIXED
  ADMIN = "admin",
  NURSE = "nurse",
}

export interface User {
  id: string;
  name: string;
  role: UserRole;
}

// =======================
// PATIENT
// =======================

export interface Patient {
  _id: string;
  name: string;
  roomNumber: string;
  doctorPhone: string;
  healthStatus: "Normal" | "Stable" | "Critical";
  emotionStatus: "Normal" | "Cry" | "Help" | "Anxious";

  // 🔥 IMPORTANT: backend POPULATES nurse
  assignedNurse?:
    | {
        _id: string;
        name: string;
        email: string;
      }
    | null;

  createdAt?: string;
  updatedAt?: string;
}

// =======================
// ALERT (FUTURE USE)
// =======================

export interface Alert {
  id: string;
  patientId: string;
  patientName: string;
  message: string;
  severity: "low" | "medium" | "high" | "critical";
  timestamp: string;
  isRead: boolean;
}

// =======================
// HOSPITAL (SUPER ADMIN)
// =======================

export interface Hospital {
  id: string;
  name: string;
  status: "online" | "offline";
  activeNurses: number;
  patientCount: number;
}
