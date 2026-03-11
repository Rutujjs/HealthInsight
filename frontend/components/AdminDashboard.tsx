import React, { useEffect, useState } from "react";
import API from "../src/api";
import { connectSocket } from "../src/socket";
import { Patient } from "../src/types";

interface Nurse {
  _id: string;
  name: string;
  email: string;
  isActive: boolean;
}

interface SimulationStatus {
  active: boolean;
  audioProfile?: string;
  chunkIndex?: number;
}

interface AdminDashboardProps {
  userName: string;
  onLogout: () => void;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({
  userName,
  onLogout,
}) => {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [nurses, setNurses] = useState<Nurse[]>([]);
  const [loadingAssign, setLoadingAssign] = useState<string | null>(null);
  const [simulationStatus, setSimulationStatus] = useState<Map<string, SimulationStatus>>(new Map());
  const [loadingSimulation, setLoadingSimulation] = useState<string | null>(null);
  
  // Local state for immediate UI updates
  const [localAudioProfiles, setLocalAudioProfiles] = useState<Map<string, string>>(new Map());
  const [localNurseAssignments, setLocalNurseAssignments] = useState<Map<string, string>>(new Map());

  // ───────── Modals ─────────
  const [isPatientModalOpen, setIsPatientModalOpen] = useState(false);
  const [isNurseModalOpen, setIsNurseModalOpen] = useState(false);

  const [newPatientName, setNewPatientName] = useState("");
  const [newPatientRoom, setNewPatientRoom] = useState("");
  const [newPatientContact, setNewPatientContact] = useState("");

  const [nurseName, setNurseName] = useState("");
  const [nurseEmail, setNurseEmail] = useState("");
  const [nursePassword, setNursePassword] = useState("");

  // =========================
  // LOAD DATA (single source)
  // =========================
  const loadData = async () => {
    try {
      const [pRes, nRes, sRes] = await Promise.all([
        API.get("/patients"),
        API.get("/nurses"),
        API.get("/simulation/status"),
      ]);
      setPatients(pRes.data);
      setNurses(nRes.data);
      
      // Update simulation status
      const statusMap = new Map();
      const audioProfileMap = new Map();
      const nurseAssignmentMap = new Map();
      
      sRes.data.forEach((patient: any) => {
        statusMap.set(patient._id, patient.simulation);
        audioProfileMap.set(patient._id, patient.simulation.audioProfile || 'calm');
      });
      
      pRes.data.forEach((patient: any) => {
        nurseAssignmentMap.set(patient._id, patient.assignedNurse?._id || '');
      });
      
      setSimulationStatus(statusMap);
      setLocalAudioProfiles(audioProfileMap);
      setLocalNurseAssignments(nurseAssignmentMap);
    } catch (error) {
      console.error("Error loading data:", error);
      alert("Failed to load data. Please refresh the page.");
    }
  };

  useEffect(() => {
    loadData().catch(console.error);
  }, []);
  

  // =========================
  // SOCKET
  // =========================
  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    if (!user?.id) return;

    const socket = connectSocket(user.id, user.role);

    // Listen for hospital-specific events
    socket.on("nurse-added", () => {
      loadData().catch(console.error);
    });

    socket.on("patient-added", () => {
      loadData().catch(console.error);
    });

    socket.on("assignment-updated", () => {
      loadData().catch(console.error);
    });

    socket.on("patient-status-updated", () => {
      loadData().catch(console.error);
    });

    socket.on("nurse-status-updated", () => {
      loadData().catch(console.error);
    });

    socket.on("nurse-deleted", () => {
      loadData().catch(console.error);
    });

    socket.on("patient-discharged", () => {
      loadData().catch(console.error);
    });

    return () => socket.disconnect();
  }, []);

  // =========================
  // ASSIGN NURSE
  // =========================
  const handleAssignNurse = async (patientId: string, nurseId: string) => {
    // Immediately update local state for UI
    const newAssignments = new Map(localNurseAssignments);
    newAssignments.set(patientId, nurseId);
    setLocalNurseAssignments(newAssignments);
    
    if (!nurseId) {
      // Handle unassigning nurse
      nurseId = "";
    }
    
    try {
      setLoadingAssign(patientId);
      await API.put(`/patients/${patientId}/assign-nurse`, { nurseId });
      await loadData();
    } catch (error) {
      console.error("Error assigning nurse:", error);
      alert("Failed to assign nurse");
      // Revert local state on error
      await loadData();
    } finally {
      setLoadingAssign(null);
    }
  };

  // =========================
  // ADD PATIENT
  // =========================
  const handleAddPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await API.post("/patients", {
        name: newPatientName,
        roomNumber: newPatientRoom,
        doctorPhone: newPatientContact,
      });
      
      setIsPatientModalOpen(false);
      setNewPatientName("");
      setNewPatientRoom("");
      setNewPatientContact("");
      
      // Reload data immediately
      await loadData();
    } catch (error) {
      console.error("Error adding patient:", error);
      alert("Failed to add patient. Please try again.");
    }
  };

  // =========================
  // ADD NURSE
  // =========================
  const handleAddNurse = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await API.post("/nurses", {
        name: nurseName,
        email: nurseEmail,
        password: nursePassword,
      });
      
      setIsNurseModalOpen(false);
      setNurseName("");
      setNurseEmail("");
      setNursePassword("");
      
      // Reload data immediately
      await loadData();
    } catch (error) {
      console.error("Error adding nurse:", error);
      alert("Failed to add nurse. Please try again.");
    }
  };

  // =========================
  // SIMULATION CONTROLS
  // =========================
  const handleStartMonitoring = async (patientId: string) => {
    try {
      setLoadingSimulation(patientId);
      
      // Immediately update UI state
      setSimulationStatus(prev => {
        const newStatus = new Map(prev);
        newStatus.set(patientId, { active: true, audioProfile: newStatus.get(patientId)?.audioProfile || 'calm' });
        return newStatus;
      });
      
      await API.post(`/simulation/start/${patientId}`);
      await loadData();
    } catch (error) {
      console.error("Error starting monitoring:", error);
      alert("Failed to start monitoring");
      // Revert optimistic update on error
      await loadData();
    } finally {
      setLoadingSimulation(null);
    }
  };

  const handleStopMonitoring = async (patientId: string) => {
    try {
      setLoadingSimulation(patientId);
      
      // Immediately update UI state
      setSimulationStatus(prev => {
        const newStatus = new Map(prev);
        newStatus.set(patientId, { active: false, audioProfile: newStatus.get(patientId)?.audioProfile || 'calm' });
        return newStatus;
      });
      
      await API.post(`/simulation/stop/${patientId}`);
      await loadData();
    } catch (error) {
      console.error("Error stopping monitoring:", error);
      alert("Failed to stop monitoring");
      // Revert optimistic update on error
      await loadData();
    } finally {
      setLoadingSimulation(null);
    }
  };

  const handleAssignAudioProfile = async (patientId: string, profile: string) => {
    // Immediately update local state for UI
    const newProfiles = new Map(localAudioProfiles);
    newProfiles.set(patientId, profile);
    setLocalAudioProfiles(newProfiles);
    
    try {
      // Also update simulation status
      setSimulationStatus(prev => {
        const newStatus = new Map(prev);
        const currentStatus = newStatus.get(patientId) || { active: false };
        newStatus.set(patientId, { ...currentStatus, audioProfile: profile });
        return newStatus;
      });
      
      await API.post(`/simulation/assign-profile/${patientId}`, { profile });
      await loadData();
    } catch (error) {
      console.error("Error assigning audio profile:", error);
      alert("Failed to assign audio profile");
      // Revert optimistic update on error
      await loadData();
    }
  };

  // =========================
  // DISCHARGE PATIENT
  // =========================
  const handleDischargePatient = async (patientId: string, patientName: string) => {
    if (!confirm(`Are you sure you want to discharge patient ${patientName}?`)) {
      return;
    }

    try {
      await API.delete(`/patients/${patientId}`);
      await loadData();
    } catch (error) {
      console.error("Error discharging patient:", error);
      alert("Failed to discharge patient");
    }
  };

  // =========================
  // DELETE NURSE
  // =========================
  const handleDeleteNurse = async (nurseId: string, nurseName: string) => {
    if (!confirm(`Are you sure you want to delete nurse ${nurseName}? This will unassign all their patients.`)) {
      return;
    }

    try {
      await API.delete(`/nurses/${nurseId}`);
      await loadData();
    } catch (error) {
      console.error("Error deleting nurse:", error);
      alert("Failed to delete nurse");
    }
  };

  // =========================
  // UI
  // =========================
  return (
    <div className="min-h-screen bg-slate-50">
      {/* HEADER */}
      <header className="bg-indigo-700 text-white px-8 py-6 flex justify-between">
        <h1 className="text-2xl font-bold">Hospital Management</h1>
        <div className="flex gap-4 items-center">
          <span className="font-semibold">{userName}</span>
          <button onClick={onLogout} className="underline">
            Logout
          </button>
        </div>
      </header>

      <main className="p-8 max-w-7xl mx-auto">
        {/* STATS */}
        <div className="grid grid-cols-3 gap-6 mb-8">
          <Stat title="Total Nurses" value={nurses.length} />
          <Stat title="Total Patients" value={patients.length} />
          <Stat
            title="Critical Patients"
            value={patients.filter(p => p.healthStatus === "Critical").length}
            danger
          />
        </div>

        {/* ACTIONS */}
        <div className="flex justify-end gap-4 mb-4">
          <ActionButton
            label="Add Nurse"
            color="emerald"
            onClick={() => setIsNurseModalOpen(true)}
          />
          <ActionButton
            label="Add Patient"
            color="indigo"
            onClick={() => setIsPatientModalOpen(true)}
          />
        </div>

        {/* PATIENTS TABLE */}
        <div className="bg-white rounded-xl overflow-hidden shadow mb-8">
          <div className="px-6 py-4 bg-slate-100 border-b">
            <h3 className="text-lg font-bold">Patients</h3>
          </div>
          <table className="w-full text-left">
            <thead className="bg-slate-50">
              <tr>
                <Th>Name</Th>
                <Th className="text-center">Room</Th>
                <Th>Status</Th>
                <Th>Assigned Nurse</Th>
                <Th>Audio Profile</Th>
                <Th>Monitoring</Th>
                <Th>Actions</Th>
              </tr>
            </thead>
            <tbody>
              {patients.map(p => {
                const simulation = simulationStatus.get(p._id) || { active: false };
                return (
                  <tr key={p._id} className="border-t">
                    <Td>{p.name}</Td>
                    <Td className="text-center">{p.roomNumber}</Td>
                    <Td
                      className={
                        p.healthStatus === "Critical"
                          ? "text-red-600 font-semibold"
                          : ""
                      }
                    >
                      {p.healthStatus}
                    </Td>
                    <Td>
                      <select
                        value={localNurseAssignments.get(p._id) || ""}
                        onChange={e => {
                          const nurseId = e.target.value;
                          handleAssignNurse(p._id, nurseId);
                        }}
                        disabled={loadingAssign === p._id}
                        className="border rounded px-3 py-2 w-full"
                      >
                        <option value="">Unassigned</option>
                        {nurses.filter(n => n.isActive).map(n => (
                          <option key={n._id} value={n._id}>
                            {n.name}
                          </option>
                        ))}
                      </select>
                    </Td>
                    <Td>
                      <select
                        value={localAudioProfiles.get(p._id) || 'calm'}
                        onChange={e => {
                          const profile = e.target.value;
                          handleAssignAudioProfile(p._id, profile);
                        }}
                        className="border rounded px-2 py-1 text-sm"
                        disabled={simulation.active}
                      >
                        <option value="calm">Calm</option>
                        <option value="distress">Distress</option>
                        <option value="severe">Severe</option>
                      </select>
                    </Td>
                    <Td>
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-semibold ${
                            simulation.active
                              ? "bg-green-100 text-green-800"
                              : "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {simulation.active ? "Active" : "Inactive"}
                        </span>
                        {simulation.active ? (
                          <button
                            onClick={() => handleStopMonitoring(p._id)}
                            disabled={loadingSimulation === p._id}
                            className="text-red-600 hover:text-red-800 text-sm font-semibold"
                          >
                            {loadingSimulation === p._id ? "Stopping..." : "Stop"}
                          </button>
                        ) : (
                          <button
                            onClick={() => handleStartMonitoring(p._id)}
                            disabled={loadingSimulation === p._id}
                            className="text-green-600 hover:text-green-800 text-sm font-semibold"
                          >
                            {loadingSimulation === p._id ? "Starting..." : "Start"}
                          </button>
                        )}
                      </div>
                    </Td>
                    <Td>
                      <button
                        onClick={() => handleDischargePatient(p._id, p.name)}
                        className="text-red-600 hover:text-red-800 font-semibold"
                      >
                        Discharge
                      </button>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* NURSES TABLE */}
        <div className="bg-white rounded-xl overflow-hidden shadow">
          <div className="px-6 py-4 bg-slate-100 border-b">
            <h3 className="text-lg font-bold">Nurses</h3>
          </div>
          <table className="w-full text-left">
            <thead className="bg-slate-50">
              <tr>
                <Th>Name</Th>
                <Th>Email</Th>
                <Th>Status</Th>
                <Th>Actions</Th>
              </tr>
            </thead>
            <tbody>
              {nurses.map(n => (
                <tr key={n._id} className="border-t">
                  <Td>{n.name}</Td>
                  <Td>{n.email}</Td>
                  <Td>
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        n.isActive
                          ? "bg-green-100 text-green-800"
                          : "bg-gray-100 text-gray-800"
                      }`}
                    >
                      {n.isActive ? "Active" : "Inactive"}
                    </span>
                  </Td>
                  <Td>
                    <button
                      onClick={() => handleDeleteNurse(n._id, n.name)}
                      className="text-red-600 hover:text-red-800 font-semibold"
                    >
                      Delete
                    </button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>

      {/* ADD PATIENT MODAL */}
      {isPatientModalOpen && (
        <Modal title="Add Patient" onClose={() => setIsPatientModalOpen(false)} onSubmit={handleAddPatient}>
          <ModalInput value={newPatientName} set={setNewPatientName} placeholder="Patient Name" />
          <ModalInput value={newPatientRoom} set={setNewPatientRoom} placeholder="Room Number" />
          <ModalInput value={newPatientContact} set={setNewPatientContact} placeholder="Doctor Phone" />
          <ModalSubmit label="Add Patient" />
        </Modal>
      )}

      {/* ADD NURSE MODAL */}
      {isNurseModalOpen && (
        <Modal title="Register Nurse" onClose={() => setIsNurseModalOpen(false)} onSubmit={handleAddNurse}>
          <ModalInput value={nurseName} set={setNurseName} placeholder="Full Name" />
          <ModalInput value={nurseEmail} set={setNurseEmail} placeholder="Email" />
          <ModalInput value={nursePassword} set={setNursePassword} placeholder="Temporary Password" type="password" />
          <ModalSubmit label="Register Nurse" />
        </Modal>
      )}
    </div>
  );
};

/* ───────── Reusable UI ───────── */

const Stat = ({ title, value, danger }: any) => (
  <div className="bg-white p-6 rounded-xl text-center shadow">
    <p className="text-slate-500">{title}</p>
    <p className={`text-3xl font-bold ${danger ? "text-red-600" : ""}`}>
      {value}
    </p>
  </div>
);

const Th = ({ children, className = "" }: any) => (
  <th className={`p-4 font-semibold text-slate-700 ${className}`}>
    {children}
  </th>
);

const Td = ({ children, className = "" }: any) => (
  <td className={`p-4 ${className}`}>{children}</td>
);

const ActionButton = ({ label, onClick, color }: any) => {
  const colors: any = {
    indigo: "bg-indigo-600 hover:bg-indigo-700",
    emerald: "bg-emerald-600 hover:bg-emerald-700",
  };

  return (
    <button
      onClick={onClick}
      className={`${colors[color]} text-white px-4 py-2 rounded-lg`}
    >
      {label}
    </button>
  );
};

const Modal = ({ title, children, onClose, onSubmit }: any) => (
  <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
    <form
      onSubmit={onSubmit}
      className="bg-white p-6 rounded-xl w-96 space-y-3"
    >
      <h3 className="font-bold text-lg">{title}</h3>
      {children}
      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 bg-gray-200 py-2 rounded"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="flex-1 bg-indigo-600 text-white py-2 rounded"
        >
          Save
        </button>
      </div>
    </form>
  </div>
);

const ModalInput = ({ value, set, placeholder, type = "text" }: any) => (
  <input
    required
    value={value}
    type={type}
    onChange={e => set(e.target.value)}
    placeholder={placeholder}
    className="w-full p-2 border rounded"
  />
);

const ModalSubmit = ({ label }: any) => null; // handled by Modal

export default AdminDashboard;
