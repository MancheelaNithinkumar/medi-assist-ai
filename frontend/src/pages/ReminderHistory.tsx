import React, { useEffect, useState } from 'react';
import api from '../services/api';
import DashboardLayout from '../components/common/DashboardLayout';
import { Play, AlertCircle, ChevronRight } from 'lucide-react';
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

  const [statusFilter, setStatusFilter] = useState<string>('');
  const [dateFilter, setDateFilter] = useState<string>('');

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
      setSimSuccess(`Medication check for '${slot}' triggered.`);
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

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Taken':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Skipped':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Missed':
        return 'bg-red-50 text-red-700 border-red-200';
      default:
        return 'bg-[#F5F5F5] text-[#525252] border-[#EAEAEA]';
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[#EAEAEA]">
          <div>
            <h1 className="text-xl font-semibold text-[#171717] tracking-tight">
              Reminder Logs
            </h1>
            <p className="text-sm text-[#737373] mt-0.5">
              Track scheduled doses, notifications, and adherence history
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {['Morning', 'Afternoon', 'Night'].map((slot) => (
              <button
                key={slot}
                type="button"
                disabled={simulating}
                onClick={() => triggerSimulation(slot)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#EAEAEA] bg-white hover:bg-[#F5F5F5] text-xs font-medium text-[#171717] transition-colors cursor-pointer disabled:opacity-50"
              >
                <Play className="w-3 h-3 text-[#0F766E]" />
                <span>Test {slot}</span>
              </button>
            ))}
          </div>
        </div>

        {simSuccess && (
          <div className="p-3 rounded-md bg-[#F0FDFA] border border-[#0F766E]/20 text-[#0F766E] text-xs">
            {simSuccess}
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="px-3 py-1.5 rounded-md bg-white border border-[#EAEAEA] text-xs text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 focus:border-[#0F766E]"
          >
            <option value="">All Statuses</option>
            <option value="Taken">Taken</option>
            <option value="Skipped">Skipped</option>
            <option value="Missed">Missed</option>
            <option value="Sent">Sent</option>
            <option value="Upcoming">Upcoming</option>
          </select>

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter by date"
            className="px-3 py-1.5 rounded-md bg-white border border-[#EAEAEA] text-xs text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 focus:border-[#0F766E]"
          />

          {(statusFilter || dateFilter) && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter('');
                setDateFilter('');
              }}
              className="text-xs text-[#737373] hover:text-[#171717] cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>

        {error && (
          <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Table */}
        {loading ? (
          <div className="space-y-2 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 bg-[#F8F9FB] border border-[#EAEAEA] rounded-md" />
            ))}
          </div>
        ) : logs.length === 0 ? (
          <div className="bg-[#F8F9FB] border border-[#EAEAEA] rounded-lg p-10 text-center">
            <p className="text-sm font-medium text-[#171717]">No reminder logs found</p>
            <p className="text-xs text-[#737373] mt-1">
              Trigger a test check above or wait for scheduled reminders.
            </p>
          </div>
        ) : (
          <div className="bg-white border border-[#EAEAEA] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EAEAEA] bg-[#F8F9FB] text-[11px] font-medium text-[#737373] uppercase tracking-wider">
                    <th className="py-3 px-4">Medication</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Slot</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAEAEA] text-sm">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#F8F9FB]/60 transition-colors">
                      <td className="py-3 px-4 font-medium text-[#171717]">
                        {log.medicine?.name || 'Medication'}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#525252]">
                        {log.scheduled_date}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#525252]">
                        {log.time_slot}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-block px-2 py-0.5 rounded border text-[11px] font-medium ${getStatusBadge(log.status)}`}>
                          {log.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Link
                          to={`/reminders/${log.id}`}
                          className="inline-flex items-center gap-1 text-xs text-[#737373] hover:text-[#171717] transition-colors"
                        >
                          <span>View</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default ReminderHistory;
