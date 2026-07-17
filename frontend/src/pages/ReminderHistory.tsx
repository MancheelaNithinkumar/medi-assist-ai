import React, { useEffect, useState } from 'react';
import api from '../services/api';
import DashboardLayout from '../components/common/DashboardLayout';
import { 
  Clock, 
  Filter, 
  ExternalLink,
  CheckCircle,
  XCircle,
  HelpCircle,
  Play,
  AlertCircle
} from 'lucide-react';
import { Link } from 'react-router-dom';

interface Medicine {
  id: number;
  name: string;
  generic_name?: string;
  strength: string;
  dosage: string;
}

interface ReminderLog {
  id: number;
  time_slot: string;
  status: string;
  scheduled_date: string;
  sent_at?: string;
  status_updated_at?: string;
  medicine?: Medicine;
}

const ReminderHistory: React.FC = () => {
  const [logs, setLogs] = useState<ReminderLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  
  // Filter states
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [dateFilter, setDateFilter] = useState<string>('');
  
  // Simulator state
  const [simulating, setSimulating] = useState<boolean>(false);
  const [simSuccess, setSimSuccess] = useState<string | null>(null);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (statusFilter) params.status = statusFilter;
      if (dateFilter) {
        params.start_date = dateFilter;
        params.end_date = dateFilter;
      }
      
      const response = await api.get('/reminders/history', { params });
      setLogs(response.data);
    } catch (err: any) {
      console.error(err);
      setError('Failed to fetch reminder history log.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [statusFilter, dateFilter]);

  const triggerSimulation = async (slot: string) => {
    setSimulating(true);
    setSimSuccess(null);
    try {
      await api.post(`/reminders/trigger-check?slot=${slot}`);
      setSimSuccess(`Medication checks for slot '${slot}' triggered successfully!`);
      // Reload history list after 1 second to show the generated reminders
      setTimeout(() => {
        fetchHistory();
        setSimSuccess(null);
      }, 1000);
    } catch (err: any) {
      console.error(err);
      alert('Simulation check failed.');
    } finally {
      setSimulating(false);
    }
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'Taken':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'Missed':
        return 'bg-red-500/10 text-red-400 border-red-500/20';
      case 'Skipped':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'Sent':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      default:
        return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Taken':
        return <CheckCircle className="w-4 h-4" />;
      case 'Missed':
        return <XCircle className="w-4 h-4" />;
      case 'Skipped':
        return <HelpCircle className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        
        {/* Header Title section */}
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-100">Reminder Logs & History</h2>
          <p className="text-slate-400 text-sm mt-1">Audit compliance status, taken logs, and scheduler dispatches.</p>
        </div>

        {/* MOCK SIMULATOR PANEL (PREMIUM TESTING TOOL) */}
        <div className="glass-panel rounded-3xl p-5 border border-indigo-500/10 relative overflow-hidden bg-slate-900/50">
          <div className="absolute -top-12 -right-12 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl"></div>
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
            <div>
              <h4 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                <Play className="w-4 h-4 text-indigo-400 fill-indigo-400/20" />
                <span>Test Reminder Simulation Panel</span>
              </h4>
              <p className="text-xs text-slate-400 mt-1">
                Fast-forward the minutes! Manually trigger the scheduler checks for any dosing slot to instantly generate mock dispatches.
              </p>
            </div>
            
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => triggerSimulation('Morning')}
                disabled={simulating}
                className="px-3.5 py-2 text-xs font-bold bg-slate-800 hover:bg-indigo-500/20 border border-slate-700 hover:border-indigo-500/30 text-slate-200 rounded-xl transition-all cursor-pointer disabled:opacity-50"
              >
                Morning (8 AM)
              </button>
              <button
                onClick={() => triggerSimulation('Afternoon')}
                disabled={simulating}
                className="px-3.5 py-2 text-xs font-bold bg-slate-800 hover:bg-indigo-500/20 border border-slate-700 hover:border-indigo-500/30 text-slate-200 rounded-xl transition-all cursor-pointer disabled:opacity-50"
              >
                Afternoon (1 PM)
              </button>
              <button
                onClick={() => triggerSimulation('Night')}
                disabled={simulating}
                className="px-3.5 py-2 text-xs font-bold bg-slate-800 hover:bg-indigo-500/20 border border-slate-700 hover:border-indigo-500/30 text-slate-200 rounded-xl transition-all cursor-pointer disabled:opacity-50"
              >
                Night (8 PM)
              </button>
            </div>
          </div>
          
          {simSuccess && (
            <div className="mt-3 p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 text-xs flex items-center gap-2 animate-pulse">
              <CheckCircle className="w-4 h-4 flex-shrink-0" />
              <span>{simSuccess}</span>
            </div>
          )}
        </div>

        {/* Filter Toolbar */}
        <div className="glass-panel rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-400">
            <Filter className="w-4 h-4 text-teal-400" />
            <span>Filter Search Results</span>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            {/* Date filter input */}
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-3.5 py-2 text-xs rounded-xl bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
            />

            {/* Status select input */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3.5 py-2 text-xs rounded-xl bg-slate-950 border border-slate-800 text-slate-400 focus:text-slate-200 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
            >
              <option value="">All Statuses</option>
              <option value="Sent">Sent (Pending)</option>
              <option value="Taken">Taken</option>
              <option value="Skipped">Skipped</option>
              <option value="Missed">Missed</option>
            </select>
          </div>
        </div>

        {/* History Results */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-10 h-10 rounded-full border-4 border-t-teal-500 border-r-transparent border-b-transparent border-l-transparent animate-spin mb-3"></div>
            <p className="text-slate-400 text-sm">Searching reminder logs...</p>
          </div>
        ) : error ? (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-slate-800 rounded-3xl p-6 bg-slate-900/10">
            <p className="text-slate-500 text-sm">No reminder logs found matching filters.</p>
            {(statusFilter || dateFilter) && (
              <button 
                onClick={() => { setStatusFilter(''); setDateFilter(''); }}
                className="text-xs text-teal-400 font-semibold mt-2 hover:underline cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="glass-panel rounded-3xl p-6 shadow-xl overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-slate-850 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                  <th className="pb-4">Medication</th>
                  <th className="pb-4">Dosage</th>
                  <th className="pb-4">Scheduled Date</th>
                  <th className="pb-4">Slot</th>
                  <th className="pb-4">Status</th>
                  <th className="pb-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850/50 text-slate-200">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-900/30 transition-all group">
                    <td className="py-4 pr-4">
                      <div className="font-bold text-slate-100 group-hover:text-teal-400 transition-colors">
                        {log.medicine?.name || 'Unknown Medication'}
                      </div>
                      {log.medicine?.generic_name && (
                        <div className="text-[10px] text-slate-500 italic">({log.medicine.generic_name})</div>
                      )}
                    </td>
                    <td className="py-4 pr-4 text-sm font-normal text-slate-400">
                      {log.medicine?.strength} • {log.medicine?.dosage}
                    </td>
                    <td className="py-4 pr-4 text-sm font-semibold text-slate-300">
                      {new Date(log.scheduled_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                    <td className="py-4 pr-4">
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-950 text-slate-300 border border-slate-850 uppercase font-semibold tracking-wider">
                        {log.time_slot}
                      </span>
                    </td>
                    <td className="py-4 pr-4">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold ${getStatusStyle(log.status)}`}>
                        {getStatusIcon(log.status)}
                        <span>{log.status}</span>
                      </span>
                    </td>
                    <td className="py-4 text-right">
                      <Link
                        to={`/reminders/${log.id}`}
                        className="p-2 bg-slate-850 hover:bg-slate-800 text-slate-400 hover:text-teal-400 rounded-xl transition-all inline-flex items-center"
                        title="View Details"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default ReminderHistory;
