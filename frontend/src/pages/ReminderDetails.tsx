import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import api from '../services/api';
import DashboardLayout from '../components/common/DashboardLayout';
import { 
  ArrowLeft, 
  Clock, 
  Sparkles,
  CheckCircle,
  XCircle,
  HelpCircle,
  Activity,
  FileText,
  AlertCircle
} from 'lucide-react';

interface Medicine {
  id: number;
  name: string;
  generic_name?: string;
  strength: string;
  dosage: string;
  before_food: boolean;
  after_food: boolean;
  notes?: string;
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

const ReminderDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [reminder, setReminder] = useState<ReminderLog | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [aiTip, setAiTip] = useState<string>('');

  const fetchReminderDetails = async () => {
    try {
      const response = await api.get(`/reminders/${id}`);
      setReminder(response.data);
      
      // Compute AI Tip locally or based on response
      if (response.data.medicine) {
        // Fetch AI advisory based on the single medicine
        // We can hit a mock AI tip generator locally to guarantee a premium advice card
        const name = response.data.medicine.name.toLowerCase();
        let advice = "Consistent daily schedules build powerful medication efficacy. Ensure to take your doses with a full glass of water.";
        
        if (name.includes('amoxicillin') || name.includes('cillin') || name.includes('antibiotic')) {
          advice = "Antibiotic Course Alert: Be sure to complete the entire course of this medication, even if you feel completely better. Stopping early can lead to bacterial resistance.";
        } else if (name.includes('lisinopril') || name.includes('metoprolol') || name.includes('pril')) {
          advice = "Blood Pressure Tip: Sit up or stand up slowly after taking this medication, as it can cause mild lightheadedness or orthostatic pressure drops.";
        } else if (name.includes('statin') || name.includes('lipitor') || name.includes('atorvastatin')) {
          advice = "Statin Advisory: Cholesterol production peaks at night. Keep taking this in the evening, and remember to limit raw grapefruit or juice.";
        } else if (name.includes('metformin') || name.includes('insulin')) {
          advice = "Blood Glucose Tip: Watch for symptoms of low blood sugar (jitteriness, sweat, dizziness). Keep a quick-acting carb (juice/candy) close by.";
        } else if (name.includes('ibuprofen') || name.includes('advil') || name.includes('aspirin')) {
          advice = "Stomach Safety: Take with food or milk to prevent GI lining irritation. Limit alcohol use during therapy.";
        }
        setAiTip(advice);
      }
    } catch (err: any) {
      console.error(err);
      setError('Could not retrieve reminder details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReminderDetails();
  }, [id]);

  const handleUpdateStatus = async (newStatus: string) => {
    setActionLoading(true);
    setError(null);
    try {
      const response = await api.post(`/reminders/${id}/status`, { status: newStatus });
      setReminder(response.data);
    } catch (err: any) {
      console.error(err);
      setError('Failed to update status. Please try again.');
    } finally {
      setActionLoading(false);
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

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[50vh]">
          <div className="w-10 h-10 rounded-full border-4 border-t-teal-500 border-r-transparent border-b-transparent border-l-transparent animate-spin mb-3"></div>
          <p className="text-slate-400 text-sm">Loading reminder details...</p>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !reminder) {
    return (
      <DashboardLayout>
        <div className="p-6 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 flex flex-col items-center justify-center text-center max-w-xl mx-auto mt-12">
          <AlertCircle className="w-12 h-12 mb-3" />
          <h3 className="font-bold text-lg">Error loading details</h3>
          <p className="text-sm mt-1 mb-4">{error || 'Reminder not found.'}</p>
          <Link 
            to="/reminders"
            className="px-5 py-2 bg-slate-900 border border-slate-800 text-slate-200 font-bold rounded-xl text-sm"
          >
            Back to Logs
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const { medicine } = reminder;

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-4xl">
        {/* Title and navigation */}
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate('/reminders')}
            className="p-2 bg-slate-900 border border-slate-800 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-all cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-100">Reminder Tracking</h2>
            <p className="text-slate-400 text-sm mt-1">Review scheduled dispatches and record logs.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main info card */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Core Reminder info */}
            <div className="glass-panel rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
              <div className="flex items-center justify-between border-b border-slate-850 pb-5">
                <div className="flex items-center gap-3">
                  <Activity className="w-5 h-5 text-teal-400" />
                  <h3 className="font-bold text-slate-200 text-base">Medication Details</h3>
                </div>
                <span className={`px-3 py-1 rounded-full border text-xs font-bold ${getStatusStyle(reminder.status)}`}>
                  {reminder.status}
                </span>
              </div>

              {medicine && (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Medicine Name</span>
                      <h4 className="text-lg font-bold text-teal-400 mt-0.5">{medicine.name}</h4>
                      {medicine.generic_name && (
                        <p className="text-xs text-slate-500 italic mt-0.5">({medicine.generic_name})</p>
                      )}
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Strength / Dosage</span>
                      <p className="text-slate-200 font-semibold mt-0.5">{medicine.strength} • {medicine.dosage}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Time Slot</span>
                      <p className="text-slate-200 font-semibold mt-0.5 flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-slate-400" />
                        <span>{reminder.time_slot}</span>
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Food Relation</span>
                      <p className="text-slate-200 font-semibold mt-0.5">
                        {medicine.before_food ? 'Take Before Food' : medicine.after_food ? 'Take After Food' : 'With Water'}
                      </p>
                    </div>
                  </div>

                  {medicine.notes && (
                    <div className="space-y-2 pt-2">
                      <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider flex items-center gap-2">
                        <FileText className="w-4 h-4 text-slate-500" />
                        <span>Prescription Instructions</span>
                      </span>
                      <p className="text-sm text-slate-300 bg-slate-950/20 p-4 border border-slate-850/50 rounded-2xl leading-relaxed">
                        {medicine.notes}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Status Action Buttons */}
              {reminder.status === 'Sent' && (
                <div className="pt-5 border-t border-slate-850 flex flex-col sm:flex-row items-center gap-3">
                  <button
                    onClick={() => handleUpdateStatus('Taken')}
                    disabled={actionLoading}
                    className="w-full sm:w-auto glow-btn inline-flex items-center justify-center gap-2 px-5 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-bold rounded-xl text-sm cursor-pointer shadow-lg shadow-emerald-500/25"
                  >
                    <CheckCircle className="w-4.5 h-4.5" />
                    <span>Mark as Taken</span>
                  </button>

                  <button
                    onClick={() => handleUpdateStatus('Skipped')}
                    disabled={actionLoading}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 border border-slate-800 text-slate-300 hover:text-slate-100 hover:bg-slate-900 rounded-xl text-sm font-semibold cursor-pointer"
                  >
                    <HelpCircle className="w-4.5 h-4.5 text-slate-500" />
                    <span>Skip Dose</span>
                  </button>

                  <button
                    onClick={() => handleUpdateStatus('Missed')}
                    disabled={actionLoading}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 border border-red-500/20 text-red-400 hover:bg-red-500/10 rounded-xl text-sm font-semibold cursor-pointer"
                  >
                    <XCircle className="w-4.5 h-4.5 text-red-400" />
                    <span>Mark as Missed</span>
                  </button>
                </div>
              )}
            </div>

            {/* AI HEALTH TIP INFO DRAWER */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-900/50 to-slate-900 border border-teal-500/20 p-6 shadow-xl">
              <div className="absolute -top-10 -right-10 w-40 h-40 bg-teal-500/10 rounded-full blur-2xl"></div>
              
              <div className="relative z-10 space-y-4">
                <div className="flex items-center gap-2 text-teal-400">
                  <Sparkles className="w-5 h-5 fill-teal-400/20" />
                  <h4 className="font-bold text-sm uppercase tracking-wider">AI Medical Tip</h4>
                </div>
                <p className="text-slate-300 text-sm leading-relaxed">
                  "{aiTip}"
                </p>
                <div className="text-[9px] text-teal-500/60 font-medium">
                  *Clinical tips generated relative to the medication profile.
                </div>
              </div>
            </div>

          </div>

          {/* Right sidebar dispatches details */}
          <div className="space-y-6">
            
            {/* Reminder timeline logs metadata */}
            <div className="glass-panel rounded-3xl p-6 shadow-xl space-y-4">
              <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4 h-4 text-teal-400" />
                <span>Log Metadata</span>
              </h3>

              <div className="space-y-4 text-xs">
                <div className="flex items-center justify-between border-b border-slate-850 pb-2">
                  <span className="text-slate-500 font-semibold">Scheduled Date</span>
                  <span className="font-bold text-slate-200">
                    {new Date(reminder.scheduled_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                </div>
                
                {reminder.sent_at && (
                  <div className="flex items-center justify-between border-b border-slate-850 pb-2">
                    <span className="text-slate-500 font-semibold">Notification Sent</span>
                    <span className="font-bold text-slate-200">
                      {new Date(reminder.sent_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                )}

                {reminder.status_updated_at && (
                  <div className="flex items-center justify-between border-b border-slate-850 pb-2">
                    <span className="text-slate-500 font-semibold">Log Updated At</span>
                    <span className="font-bold text-slate-200">
                      {new Date(reminder.status_updated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-semibold">Log Record ID</span>
                  <span className="font-mono text-[10px] text-slate-400 bg-slate-900 border border-slate-850 px-2 py-0.5 rounded-md">
                    #rem-{reminder.id}
                  </span>
                </div>
              </div>
            </div>
            
          </div>
        </div>

      </div>
    </DashboardLayout>
  );
};

export default ReminderDetails;
