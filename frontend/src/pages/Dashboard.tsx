import React, { useEffect, useState } from 'react';
import api from '../services/api';
import DashboardLayout from '../components/common/DashboardLayout';
import { 
  Bell, 
  Clock, 
  Sparkles, 
  Plus, 
  Calendar,
  AlertCircle,
  TrendingUp,
  Activity,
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
  
  // Local state for checking off medications interactively
  const [takenStatus, setTakenStatus] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const response = await api.get('/dashboard/summary');
        setData(response.data);
        
        // Load initial checkbox states from localStorage if available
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
    
    // Add to activity list dynamically for display purposes
    if (data && newStates[key]) {
      const med = data.today_medicines.find(m => m.id === medId);
      if (med) {
        const timeNow = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const newAct: RecentActivity = {
          id: `act-local-${Date.now()}`,
          medicine_name: med.name,
          dosage: med.dosage,
          time_slot: slot,
          timestamp: timeNow,
          status: 'taken'
        };
        setData({
          ...data,
          recent_activity: [newAct, ...data.recent_activity].slice(0, 5)
        });
      }
    }
  };

  const getGreeting = () => {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good Morning';
    if (hr < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <div className="w-12 h-12 rounded-full border-4 border-t-teal-500 border-r-transparent border-b-transparent border-l-transparent animate-spin mb-4"></div>
          <p className="text-slate-400 font-medium">Fetching dashboard metrics...</p>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !data) {
    return (
      <DashboardLayout>
        <div className="p-6 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 flex flex-col items-center justify-center text-center max-w-xl mx-auto mt-12">
          <AlertCircle className="w-12 h-12 mb-3" />
          <h3 className="font-bold text-lg">Error loading dashboard</h3>
          <p className="text-sm mt-1 mb-4">{error || 'An unexpected error occurred.'}</p>
          <button 
            onClick={() => window.location.reload()}
            className="px-5 py-2 bg-red-500 text-slate-950 font-bold rounded-xl text-sm"
          >
            Retry
          </button>
        </div>
      </DashboardLayout>
    );
  }

  // Categorize medications by slot
  const morningMeds = data.today_medicines.filter(m => m.morning);
  const afternoonMeds = data.today_medicines.filter(m => m.afternoon);
  const nightMeds = data.today_medicines.filter(m => m.night);

  const totalDoses = morningMeds.length + afternoonMeds.length + nightMeds.length;
  const completedDoses = Object.keys(takenStatus).filter(key => takenStatus[key]).length;
  const progressPercent = totalDoses > 0 ? Math.round((completedDoses / totalDoses) * 100) : 0;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Welcome Header & Progress Row */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-100 capitalize">
              {getGreeting()}, User
            </h2>
            <p className="text-slate-400 text-sm mt-1">
              Here is your medication tracking summary for today, {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}.
            </p>
          </div>

          {/* Overall completion card */}
          <div className="glass-panel rounded-2xl p-5 flex items-center gap-4 min-w-[280px]">
            <div className="relative w-14 h-14 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90">
                <circle cx="28" cy="28" r="24" className="stroke-slate-800 fill-none" strokeWidth="4" />
                <circle 
                  cx="28" 
                  cy="28" 
                  r="24" 
                  className="stroke-teal-500 fill-none transition-all duration-500" 
                  strokeWidth="4" 
                  strokeDasharray={`${2 * Math.PI * 24}`}
                  strokeDashoffset={`${2 * Math.PI * 24 * (1 - progressPercent / 100)}`}
                />
              </svg>
              <span className="absolute text-xs font-bold text-teal-400">{progressPercent}%</span>
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-200">Daily Compliance</h4>
              <p className="text-xs text-slate-400 mt-0.5">{completedDoses} of {totalDoses} doses marked taken</p>
            </div>
          </div>
        </div>

        {/* Dashboard Grid Details */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Column 1 & 2: Medication checklist */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Today's Schedule Card */}
            <div className="glass-panel rounded-3xl p-6 shadow-xl space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Calendar className="w-5 h-5 text-teal-400" />
                  <h3 className="text-lg font-bold text-slate-200">Today's Schedule</h3>
                </div>
                <span className="text-xs px-2.5 py-1 rounded-full bg-slate-800 text-slate-400 font-semibold border border-slate-700">
                  {data.today_medicines.length} Medications
                </span>
              </div>

              {data.today_medicines.length === 0 ? (
                <div className="text-center py-12 border border-dashed border-slate-800 rounded-2xl p-6">
                  <p className="text-slate-500 text-sm">No medications are scheduled for today.</p>
                  <Link 
                    to="/medicines/new" 
                    className="inline-flex items-center gap-1.5 text-xs text-teal-400 font-bold mt-2 hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add your first medicine</span>
                  </Link>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* MORNING SLOT */}
                  {morningMeds.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-xs font-bold text-teal-400 uppercase tracking-widest flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Morning Doses (8:00 AM)</span>
                      </h4>
                      <div className="grid gap-3">
                        {morningMeds.map(med => (
                          <div 
                            key={`morning-${med.id}`}
                            className={`flex items-center justify-between p-4 rounded-2xl border transition-all duration-300 ${takenStatus[`${med.id}-Morning`] ? 'bg-slate-900/40 border-teal-500/20 opacity-70' : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'}`}
                          >
                            <div>
                              <h5 className="font-bold text-slate-200 text-sm">{med.name}</h5>
                              <p className="text-xs text-slate-400 mt-0.5">
                                {med.strength} • {med.dosage} • {med.before_food ? 'Before Food' : med.after_food ? 'After Food' : 'With Water'}
                              </p>
                            </div>
                            <button
                              onClick={() => toggleMedCheck(med.id, 'Morning')}
                              className={`w-6 h-6 rounded-full flex items-center justify-center border transition-all duration-200 cursor-pointer ${takenStatus[`${med.id}-Morning`] ? 'bg-teal-500 border-teal-500 text-slate-950' : 'border-slate-700 hover:border-teal-500'}`}
                            >
                              {takenStatus[`${med.id}-Morning`] && <Check className="w-4 h-4 stroke-[3]" />}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* AFTERNOON SLOT */}
                  {afternoonMeds.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-xs font-bold text-amber-400 uppercase tracking-widest flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Afternoon Doses (1:00 PM)</span>
                      </h4>
                      <div className="grid gap-3">
                        {afternoonMeds.map(med => (
                          <div 
                            key={`afternoon-${med.id}`}
                            className={`flex items-center justify-between p-4 rounded-2xl border transition-all duration-300 ${takenStatus[`${med.id}-Afternoon`] ? 'bg-slate-900/40 border-teal-500/20 opacity-70' : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'}`}
                          >
                            <div>
                              <h5 className="font-bold text-slate-200 text-sm">{med.name}</h5>
                              <p className="text-xs text-slate-400 mt-0.5">
                                {med.strength} • {med.dosage} • {med.before_food ? 'Before Food' : med.after_food ? 'After Food' : 'With Water'}
                              </p>
                            </div>
                            <button
                              onClick={() => toggleMedCheck(med.id, 'Afternoon')}
                              className={`w-6 h-6 rounded-full flex items-center justify-center border transition-all duration-200 cursor-pointer ${takenStatus[`${med.id}-Afternoon`] ? 'bg-teal-500 border-teal-500 text-slate-950' : 'border-slate-700 hover:border-teal-500'}`}
                            >
                              {takenStatus[`${med.id}-Afternoon`] && <Check className="w-4 h-4 stroke-[3]" />}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* NIGHT SLOT */}
                  {nightMeds.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-widest flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Night Doses (8:00 PM)</span>
                      </h4>
                      <div className="grid gap-3">
                        {nightMeds.map(med => (
                          <div 
                            key={`night-${med.id}`}
                            className={`flex items-center justify-between p-4 rounded-2xl border transition-all duration-300 ${takenStatus[`${med.id}-Night`] ? 'bg-slate-900/40 border-teal-500/20 opacity-70' : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'}`}
                          >
                            <div>
                              <h5 className="font-bold text-slate-200 text-sm">{med.name}</h5>
                              <p className="text-xs text-slate-400 mt-0.5">
                                {med.strength} • {med.dosage} • {med.before_food ? 'Before Food' : med.after_food ? 'After Food' : 'With Water'}
                              </p>
                            </div>
                            <button
                              onClick={() => toggleMedCheck(med.id, 'Night')}
                              className={`w-6 h-6 rounded-full flex items-center justify-center border transition-all duration-200 cursor-pointer ${takenStatus[`${med.id}-Night`] ? 'bg-teal-500 border-teal-500 text-slate-950' : 'border-slate-700 hover:border-teal-500'}`}
                            >
                              {takenStatus[`${med.id}-Night`] && <Check className="w-4 h-4 stroke-[3]" />}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* AI HEALTH TIP SECTION */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-900/50 to-slate-900 border border-teal-500/20 p-6 shadow-xl">
              {/* Dynamic shining background dots */}
              <div className="absolute -top-10 -right-10 w-40 h-40 bg-teal-500/10 rounded-full blur-2xl"></div>
              
              <div className="relative z-10 space-y-4">
                <div className="flex items-center gap-2 text-teal-400">
                  <Sparkles className="w-5 h-5 fill-teal-400/20" />
                  <h4 className="font-bold text-sm uppercase tracking-wider">AI Health Advisory</h4>
                </div>
                <p className="text-slate-300 text-sm leading-relaxed">
                  "{data.ai_health_tip}"
                </p>
                <div className="text-[10px] text-teal-500/70 font-medium">
                  *AI advice is for reference only. Consult a clinical provider before making major medical adjustments.
                </div>
              </div>
            </div>
          </div>

          {/* Column 3: Upcoming reminders, Quick actions, Timeline logs */}
          <div className="space-y-6">
            
            {/* UPCOMING REMINDER CARD */}
            <div className="glass-panel rounded-3xl p-6 shadow-xl border border-teal-500/10 relative overflow-hidden">
              {data.upcoming_reminder ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-amber-400">
                    <Bell className="w-5 h-5 animate-bounce" />
                    <h4 className="text-sm font-bold uppercase tracking-wider">Upcoming Dose</h4>
                  </div>
                  
                  <div className="bg-slate-900/60 rounded-2xl p-4 border border-slate-800">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-extrabold text-teal-400 text-base">{data.upcoming_reminder.medicine_name}</h4>
                        {data.upcoming_reminder.generic_name && (
                          <p className="text-xs text-slate-500 italic mt-0.5">({data.upcoming_reminder.generic_name})</p>
                        )}
                      </div>
                      <span className="text-[10px] px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700 uppercase font-bold tracking-wider">
                        {data.upcoming_reminder.time_slot}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center gap-4 text-xs text-slate-400 border-t border-slate-800/80 pt-3">
                      <div className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-500" />
                        <span>{data.upcoming_reminder.time_label}</span>
                      </div>
                      <div>•</div>
                      <div>{data.upcoming_reminder.strength}</div>
                      <div>•</div>
                      <div>{data.upcoming_reminder.dosage}</div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-6">
                  <Bell className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                  <h4 className="font-bold text-slate-400 text-sm">No Pending Reminders</h4>
                  <p className="text-xs text-slate-500 mt-1">All doses for today have been completed or none are scheduled.</p>
                </div>
              )}
            </div>

            {/* QUICK ACTIONS CARD */}
            <div className="glass-panel rounded-3xl p-6 shadow-xl space-y-4">
              <h4 className="text-sm font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                <Activity className="w-4 h-4 text-teal-400" />
                <span>Quick Actions</span>
              </h4>
              
              <div className="grid gap-2.5">
                <Link 
                  to="/medicines/new"
                  className="w-full flex items-center justify-between p-3 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-teal-500/20 text-slate-200 hover:text-teal-400 transition-all text-sm font-semibold group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-teal-500/10 flex items-center justify-center text-teal-400">
                      <Plus className="w-4 h-4" />
                    </div>
                    <span>Add New Medication</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-600 group-hover:translate-x-0.5 transition-transform" />
                </Link>

                <Link 
                  to="/medicines"
                  className="w-full flex items-center justify-between p-3 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-teal-500/20 text-slate-200 hover:text-teal-400 transition-all text-sm font-semibold group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <span>View Medication Log</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-600 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>
            </div>

            {/* RECENT REMINDER ACTIVITY TIMELINE */}
            <div className="glass-panel rounded-3xl p-6 shadow-xl space-y-4">
              <h4 className="text-sm font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-teal-400" />
                <span>Activity Timeline</span>
              </h4>

              {data.recent_activity.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">No recent actions logged. Mark doses on your schedule to see activity logs.</p>
              ) : (
                <div className="relative border-l-2 border-slate-800/80 ml-3.5 pl-5 space-y-5">
                  {data.recent_activity.map((act) => (
                    <div key={act.id} className="relative group text-left">
                      {/* Circle Dot Indicator */}
                      <span className="absolute -left-[27px] top-1 w-3 h-3 rounded-full bg-teal-500 ring-4 ring-slate-950 flex-shrink-0"></span>
                      
                      <div>
                        <h5 className="text-xs font-bold text-slate-300">
                          {act.medicine_name} <span className="text-[10px] text-teal-400 font-semibold uppercase ml-1">Taken</span>
                        </h5>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          {act.dosage} • {act.time_slot} dose logged at {act.timestamp}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
          </div>
          
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
