import React, { useEffect, useState } from 'react';
import api from '../services/api';
import DashboardLayout from '../components/common/DashboardLayout';
import {
  Clock,
  Sparkles,
  Plus,
  AlertCircle,
  Check,
  ChevronRight
} from 'lucide-react';
import { Link } from 'react-router-dom';

interface Medicine {
  id: number;
  name: string;
  generic_name?: string;
  strength: string;
  dosage: string;
  morning: boolean;
  afternoon: boolean;
  night: boolean;
  before_food: boolean;
  after_food: boolean;
  start_date: string;
  end_date?: string;
  notes?: string;
}

interface UpcomingReminder {
  medicine_id: number;
  medicine_name: string;
  generic_name?: string;
  strength: string;
  dosage: string;
  time_slot: string;
  time_label: string;
}

interface QuickAction {
  label: string;
  action: string;
  icon: string;
  route: string;
}

interface RecentActivity {
  id: string;
  medicine_name: string;
  dosage: string;
  time_slot: string;
  timestamp: string;
  status: string;
}

interface DashboardData {
  today_medicines: Medicine[];
  upcoming_reminder: UpcomingReminder | null;
  quick_actions: QuickAction[];
  ai_health_tip: string;
  recent_activity: RecentActivity[];
}

const Dashboard: React.FC = () => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [takenStatus, setTakenStatus] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const response = await api.get('/dashboard/summary');
        setData(response.data);

        const savedStates = localStorage.getItem('mediassist_taken_states');
        if (savedStates) {
          setTakenStatus(JSON.parse(savedStates));
        }
      } catch (err: any) {
        console.error(err);
        setError('Failed to fetch dashboard data. Please try refreshing.');
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  const toggleMedCheck = (medId: number, slot: string) => {
    const key = `${medId}-${slot}`;
    const newStates = {
      ...takenStatus,
      [key]: !takenStatus[key]
    };
    setTakenStatus(newStates);
    localStorage.setItem('mediassist_taken_states', JSON.stringify(newStates));
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="space-y-6 animate-pulse">
          <div className="h-7 w-48 bg-[#F5F5F5] rounded" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 h-64 bg-[#F8F9FB] border border-[#EAEAEA] rounded-lg" />
            <div className="h-64 bg-[#F8F9FB] border border-[#EAEAEA] rounded-lg" />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      </DashboardLayout>
    );
  }

  const todayMeds = data?.today_medicines || [];
  const upcoming = data?.upcoming_reminder;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[#EAEAEA]">
          <div>
            <h1 className="text-xl font-semibold text-[#171717] tracking-tight">
              Dashboard
            </h1>
            <p className="text-sm text-[#737373] mt-0.5">
              Your daily medication schedule and adherence overview
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              to="/ai-assistant"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#EAEAEA] bg-white hover:bg-[#F5F5F5] text-[#171717] text-xs font-medium transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#0F766E]" />
              <span>Ask AI</span>
            </Link>
            <Link
              to="/medicines/new"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-medium transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Medicine</span>
            </Link>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Today's Schedule */}
          <section className="lg:col-span-2 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-[#171717]">
                Today&apos;s Schedule
              </h2>
              <Link
                to="/medicines"
                className="text-xs text-[#737373] hover:text-[#171717] inline-flex items-center gap-1 transition-colors"
              >
                <span>View all</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {todayMeds.length === 0 ? (
              <div className="bg-[#F8F9FB] border border-[#EAEAEA] rounded-lg p-8 text-center">
                <p className="text-sm font-medium text-[#171717]">No medications scheduled for today</p>
                <p className="text-xs text-[#737373] mt-1 mb-4">
                  Add a medication to start tracking your daily doses.
                </p>
                <Link
                  to="/medicines/new"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-medium transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Medicine</span>
                </Link>
              </div>
            ) : (
              <div className="bg-white border border-[#EAEAEA] rounded-lg divide-y divide-[#EAEAEA]">
                {todayMeds.map((med) => {
                  const slots: string[] = [];
                  if (med.morning) slots.push('Morning');
                  if (med.afternoon) slots.push('Afternoon');
                  if (med.night) slots.push('Night');

                  return (
                    <div key={med.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/medicines/${med.id}`}
                            className="text-sm font-medium text-[#171717] hover:text-[#0F766E] transition-colors truncate"
                          >
                            {med.name}
                          </Link>
                          <span className="text-xs text-[#737373]">{med.strength}</span>
                        </div>
                        <p className="text-xs text-[#737373] mt-0.5">
                          {med.dosage}
                          {med.before_food ? ' · Before food' : med.after_food ? ' · After food' : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {slots.map((slot) => {
                          const key = `${med.id}-${slot}`;
                          const isTaken = !!takenStatus[key];
                          return (
                            <button
                              key={slot}
                              type="button"
                              onClick={() => toggleMedCheck(med.id, slot)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                                isTaken
                                  ? 'bg-[#F0FDFA] border-[#0F766E]/30 text-[#0F766E]'
                                  : 'bg-[#F8F9FB] border-[#EAEAEA] text-[#737373] hover:text-[#171717] hover:bg-[#F5F5F5]'
                              }`}
                            >
                              <span
                                className={`w-3.5 h-3.5 rounded-sm flex items-center justify-center border ${
                                  isTaken
                                    ? 'bg-[#0F766E] border-[#0F766E] text-white'
                                    : 'border-[#D4D4D4] bg-white'
                                }`}
                              >
                                {isTaken && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                              </span>
                              <span>{slot}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Right Column: Next Dose & AI Tip */}
          <aside className="space-y-6">
            {/* Next Reminder */}
            <div className="space-y-3">
              <h2 className="text-sm font-medium text-[#171717]">Next Dose</h2>
              {upcoming ? (
                <div className="bg-[#F8F9FB] border border-[#EAEAEA] rounded-lg p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-[#171717]">
                        {upcoming.medicine_name}
                      </p>
                      <p className="text-xs text-[#737373] mt-0.5">
                        {upcoming.strength} · {upcoming.dosage}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-[#EAEAEA] text-[11px] font-medium text-[#0F766E]">
                      <Clock className="w-3 h-3" />
                      {upcoming.time_slot}
                    </span>
                  </div>
                  <p className="text-xs text-[#737373]">{upcoming.time_label}</p>
                </div>
              ) : (
                <div className="bg-[#F8F9FB] border border-[#EAEAEA] rounded-lg p-4">
                  <p className="text-xs text-[#737373]">No upcoming reminders for today.</p>
                </div>
              )}
            </div>

            {/* AI Health Tip */}
            {data?.ai_health_tip && (
              <div className="space-y-3">
                <h2 className="text-sm font-medium text-[#171717]">Clinical Tip</h2>
                <div className="bg-white border border-[#EAEAEA] rounded-lg p-4">
                  <p className="text-xs text-[#525252] leading-relaxed">
                    {data.ai_health_tip}
                  </p>
                </div>
              </div>
            )}

            {/* Recent Activity */}
            {data?.recent_activity && data.recent_activity.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-medium text-[#171717]">Recent Activity</h2>
                  <Link
                    to="/reminders"
                    className="text-xs text-[#737373] hover:text-[#171717] transition-colors"
                  >
                    Logs
                  </Link>
                </div>
                <div className="bg-white border border-[#EAEAEA] rounded-lg divide-y divide-[#EAEAEA]">
                  {data.recent_activity.slice(0, 4).map((act) => (
                    <div key={act.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#171717] truncate">
                          {act.medicine_name}
                        </p>
                        <p className="text-[11px] text-[#737373]">
                          {act.time_slot} · {act.dosage}
                        </p>
                      </div>
                      <span className="text-[11px] font-medium text-[#737373] shrink-0">
                        {act.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
