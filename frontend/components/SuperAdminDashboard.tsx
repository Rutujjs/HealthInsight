
import React from 'react';
import { MOCK_HOSPITALS } from '../src/constants';

interface SuperAdminDashboardProps {
  userName: string;
  onLogout: () => void;
}

const SuperAdminDashboard: React.FC<SuperAdminDashboardProps> = ({ userName, onLogout }) => {
  return (
    <div className="flex flex-col min-h-screen bg-slate-900 text-white">
      <header className="border-b border-slate-800 px-8 py-6 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="bg-emerald-500 p-2 rounded-lg">
            <svg className="w-6 h-6 text-slate-900" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path></svg>
          </div>
          <div>
            <h1 className="text-xl font-bold">System SuperAdmin</h1>
            <p className="text-[10px] text-slate-400 uppercase tracking-widest">Master Control Panel</p>
          </div>
        </div>
        <div className="flex items-center space-x-6">
          <div className="px-4 py-2 bg-slate-800 rounded-xl border border-slate-700 flex items-center space-x-3">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
            <span className="text-xs font-bold text-slate-300">System Status: Online</span>
          </div>
          <button onClick={onLogout} className="text-slate-500 hover:text-white transition-colors">
            Logout
          </button>
        </div>
      </header>

      <main className="p-8 max-w-[1400px] mx-auto w-full flex flex-col gap-8">
        {/* Network Metrics */}
        <div className="grid grid-cols-4 gap-6">
          <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700">
            <p className="text-slate-500 text-[10px] font-bold uppercase mb-2">Connected Hospitals</p>
            <p className="text-4xl font-black">{MOCK_HOSPITALS.length}</p>
          </div>
          <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700">
            <p className="text-slate-500 text-[10px] font-bold uppercase mb-2">Active Sessions</p>
            <p className="text-4xl font-black text-emerald-500">0</p>
          </div>
          <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700">
            <p className="text-slate-500 text-[10px] font-bold uppercase mb-2">Alerts Dispatched (24h)</p>
            <p className="text-4xl font-black text-amber-500">0</p>
          </div>
          <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700">
            <p className="text-slate-500 text-[10px] font-bold uppercase mb-2">Data Processing Latency</p>
            <p className="text-4xl font-black text-blue-500">-- ms</p>
          </div>
        </div>

        {/* Hospital Fleet */}
        <div className="bg-slate-800/30 rounded-2xl border border-slate-800 overflow-hidden">
          <div className="p-6 border-b border-slate-800 flex justify-between items-center">
            <h2 className="text-xl font-bold">Hospital Network Status</h2>
            <button className="text-emerald-500 text-sm font-bold hover:underline">Download Global Report</button>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 gap-4">
              {MOCK_HOSPITALS.length === 0 ? (
                <div className="p-20 text-center bg-slate-800/20 rounded-2xl border-2 border-dashed border-slate-700">
                   <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">No hospitals connected to the central network.</p>
                </div>
              ) : (
                MOCK_HOSPITALS.map(h => (
                  <div key={h.id} className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700 flex items-center justify-between hover:border-emerald-500/50 transition-colors">
                    <div className="flex items-center space-x-6">
                      <div className="w-16 h-16 bg-slate-700 rounded-2xl flex items-center justify-center font-black text-2xl text-slate-400">
                        {h.name[0]}
                      </div>
                      <div>
                        <h3 className="text-lg font-bold">{h.name}</h3>
                        <p className="text-sm text-slate-500">{h.location}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-12 text-center">
                      <div>
                        <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Active Nurses</p>
                        <p className="text-xl font-bold">{h.activeNurses}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Active Admins</p>
                        <p className="text-xl font-bold">{h.activeAdmins}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Patients</p>
                        <p className="text-xl font-bold">{h.patientCount}</p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="px-3 py-1 bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 rounded-full text-[10px] font-bold uppercase mb-2">
                        Online
                      </span>
                      <button className="text-xs text-slate-400 hover:text-white underline">System Logs</button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Audit Log (Minimalistic) */}
        <div className="bg-slate-800/30 rounded-2xl border border-slate-800 overflow-hidden">
          <div className="p-6 border-b border-slate-800">
            <h2 className="text-xl font-bold">System Audit Logs</h2>
          </div>
          <div className="p-6 font-mono text-[11px] text-slate-400 space-y-2">
            <p><span className="text-slate-500">[{new Date().toISOString().split('T')[0]}]</span> SYSTEM_INITIALIZED: Ready for manual registration.</p>
            <p><span className="text-slate-500">[{new Date().toISOString().split('T')[0]}]</span> DATABASE_READY: Local storage context verified.</p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default SuperAdminDashboard;
