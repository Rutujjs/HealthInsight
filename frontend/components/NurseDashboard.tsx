import React, { useState, useEffect } from "react";
import API from "../src/api";
import { connectSocket } from "../src/socket";
import { Patient, Alert } from "../src/types";

interface NurseDashboardProps {
  userName: string;
  onLogout: () => void;
}

const NurseDashboard: React.FC<NurseDashboardProps> = ({ userName, onLogout }) => {
  const [patients, setPatients] = useState<any[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString());
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  // ===============================
  // FETCH ASSIGNED PATIENTS (REAL)
  // ===============================
  useEffect(() => {
    const fetchAssignedPatients = async () => {
      try {
        const res = await API.get("/patients/assigned/me");
        setPatients(res.data);

        if (res.data.length > 0) {
          setSelectedPatientId(res.data[0]._id);
        }
      } catch (err) {
        console.error("Failed to load assigned patients", err);
      } finally {
        setIsInitialized(true);
      }
    };

    fetchAssignedPatients();
  }, []);

  // ===============================
  // SOCKET REAL-TIME UPDATES
  // ===============================
  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    if (!user?.id) return;

    const socket = connectSocket(user.id, user.role);

    socket.on("assignment-updated", async () => {
      const res = await API.get("/patients/assigned/me");
      setPatients(res.data);
    });

    socket.on("patient-status-updated", (data: any) => {
      setPatients((prev) =>
        prev.map((p) =>
          p._id === data.patientId
            ? {
                ...p,
                healthStatus: data.healthStatus,
                emotionStatus: data.emotionStatus,
              }
            : p
        )
      );
    });

    socket.on("patient-discharged", async () => {
      const res = await API.get("/patients/assigned/me");
      setPatients(res.data);
      // Reset selected patient if current one was discharged
      if (res.data.length > 0 && !res.data.find((p: any) => p._id === selectedPatientId)) {
        setSelectedPatientId(res.data[0]._id);
      } else if (res.data.length === 0) {
        setSelectedPatientId(null);
      }
    });

    return () => socket.disconnect();
  }, []);

  // ===============================
  // CLOCK
  // ===============================
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // ===============================
  // LOADING STATE
  // ===============================
  if (!isInitialized) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-50">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-500 font-medium">Synchronizing medical data...</p>
        </div>
      </div>
    );
  }

  // ===============================
  // EMPTY STATE
  // ===============================
  if (patients.length === 0) {
    return (
      <div className="flex flex-col h-screen bg-slate-50">
        <header className="bg-white border-b px-6 py-4 flex justify-between">
          <h1 className="text-xl font-bold">HealthInsight</h1>
          <button onClick={onLogout}>Logout</button>
        </header>
        <div className="flex-1 flex items-center justify-center text-center">
          <p className="text-slate-500 font-medium">
            No patients assigned. Please contact admin.
          </p>
        </div>
      </div>
    );
  }

  // ===============================
  // NORMALIZE BACKEND DATA → UI
  // ===============================
  const normalizedPatients = patients.map((p) => ({
    ...p,
    status: p.healthStatus || "Stable",
    room: p.roomNumber,
    id: p._id,
  }));

  const selectedPatient =
    normalizedPatients.find((p) => p._id === selectedPatientId) ||
    normalizedPatients[0];

  const patientAlertHistory = alerts.filter(
    (a) => a.patientId === selectedPatient._id
  );

  // ===============================
  // RENDER UI (UNCHANGED)
  // ===============================
  return (
    <div className="flex flex-col h-screen bg-slate-50">
      {/* HEADER */}
      <header className="bg-white border-b px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold">HealthInsight Pro</h1>
        <div className="flex items-center gap-4">
          <span className="text-sm font-bold">{userName}</span>
          <span className="text-xs text-slate-400">{currentTime}</span>
          <button onClick={onLogout} className="text-red-500 font-bold">
            Logout
          </button>
        </div>
      </header>

      {/* MAIN */}
      <main className="flex flex-1 overflow-hidden">
        {/* PATIENT LIST */}
        <div className="w-1/3 bg-white border-r p-4 overflow-y-auto">
          {normalizedPatients.map((patient) => (
            <button
              key={patient._id}
              onClick={() => setSelectedPatientId(patient._id)}
              className={`w-full text-left p-4 rounded-xl mb-3 ${
                selectedPatientId === patient._id
                  ? "bg-blue-600 text-white"
                  : "bg-slate-50 hover:bg-slate-100"
              }`}
            >
              <div className="font-bold">{patient.name}</div>
              <div className="text-xs opacity-80">Room {patient.room}</div>
              <div className="text-xs font-bold mt-1">{patient.status}</div>
            </button>
          ))}
        </div>

        {/* PATIENT DETAILS */}
        <div className="flex-1 p-8 overflow-y-auto">
          <h2 className="text-3xl font-black mb-4">
            {selectedPatient.name}
          </h2>
          <p className="text-slate-500 mb-2">
            Room: {selectedPatient.room}
          </p>
          <p className="text-slate-500 mb-2">
            Doctor Phone: {selectedPatient.doctorPhone}
          </p>
          <p className="font-bold mb-4">
            Status:{" "}
            <span
              className={
                selectedPatient.status === "Critical"
                  ? "text-red-600"
                  : selectedPatient.status === "Warning"
                  ? "text-amber-500"
                  : "text-emerald-600"
              }
            >
              {selectedPatient.status}
            </span>
          </p>

          <button
            onClick={() => setIsHistoryModalOpen(true)}
            className="px-6 py-3 bg-blue-600 text-white rounded-xl font-bold"
          >
            View Alert History
          </button>
        </div>
      </main>

      {/* HISTORY MODAL */}
      {isHistoryModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
          <div className="bg-white rounded-xl p-6 w-[600px]">
            <h3 className="font-bold text-lg mb-4">Alert History</h3>
            {patientAlertHistory.length === 0 ? (
              <p className="text-slate-400">No alerts recorded.</p>
            ) : (
              patientAlertHistory.map((a) => (
                <div key={a.id} className="border-b py-2">
                  <p className="font-bold">{a.message}</p>
                  <p className="text-xs text-slate-400">{a.timestamp}</p>
                </div>
              ))
            )}
            <button
              onClick={() => setIsHistoryModalOpen(false)}
              className="mt-4 px-4 py-2 bg-slate-200 rounded"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default NurseDashboard;
