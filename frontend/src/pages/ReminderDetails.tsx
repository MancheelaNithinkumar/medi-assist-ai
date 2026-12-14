import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import api from '../services/api';
import DashboardLayout from '../components/common/DashboardLayout';
import { ArrowLeft, AlertCircle } from 'lucide-react';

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

      if (response.data.medicine) {
        const name = response.data.medicine.name.toLowerCase();
        let advice = 'Consistent daily schedules build medication efficacy. Take your doses with a full glass of water.';
        if (name.includes('amoxicillin') || name.includes('cillin') || name.includes('antibiotic')) {
          advice = 'Complete the entire course of this antibiotic even if you feel better. Stopping early can lead to resistance.';
        } else if (name.includes('lisinopril') || name.includes('metoprolol') || name.includes('pril')) {
          advice = 'Stand up slowly after taking this medication, as it can cause mild lightheadedness.';
        } else if (name.includes('statin') || name.includes('lipitor') || name.includes('atorvastatin')) {
          advice = 'Cholesterol production peaks at night. Keep taking this in the evening and limit grapefruit juice.';
        } else if (name.includes('metformin') || name.includes('insulin')) {
          advice = 'Watch for symptoms of low blood sugar (jitteriness, sweat, dizziness) and keep a quick-acting carb nearby.';
        } else if (name.includes('ibuprofen') || name.includes('advil') || name.includes('aspirin')) {
          advice = 'Take with food or milk to prevent stomach irritation, and limit alcohol use during therapy.';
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
      setError('Could not update reminder status.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="max-w-2xl space-y-4 animate-pulse">
          <div className="h-7 w-40 bg-[#F5F5F5] rounded" />
          <div className="h-56 bg-[#F8F9FB] border border-[#EAEAEA] rounded-lg" />
        </div>
      </DashboardLayout>
    );
  }

  if (error || !reminder) {
    return (
      <DashboardLayout>
        <div className="p-4 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error || 'Reminder not found.'}</span>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-2xl space-y-6">
        <div className="pb-5 border-b border-[#EAEAEA]">
          <button
            type="button"
            onClick={() => navigate('/reminders')}
            className="inline-flex items-center gap-1.5 text-xs text-[#737373] hover:text-[#171717] mb-3 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Reminder Logs</span>
          </button>
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-semibold text-[#171717] tracking-tight">
                {reminder.medicine?.name || 'Medication Reminder'}
              </h1>
              <p className="text-sm text-[#737373] mt-0.5">
                {reminder.scheduled_date} · {reminder.time_slot}
              </p>
            </div>
            <span className="px-2.5 py-1 rounded border border-[#EAEAEA] bg-[#F8F9FB] text-xs font-medium text-[#171717]">
              {reminder.status}
            </span>
          </div>
        </div>

        <div className="bg-white border border-[#EAEAEA] rounded-lg divide-y divide-[#EAEAEA]">
          {reminder.medicine && (
            <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-[#737373]">Strength</p>
                <p className="text-sm font-medium text-[#171717] mt-1">{reminder.medicine.strength}</p>
              </div>
              <div>
                <p className="text-xs text-[#737373]">Dosage</p>
                <p className="text-sm font-medium text-[#171717] mt-1">{reminder.medicine.dosage}</p>
              </div>
              <div>
                <p className="text-xs text-[#737373]">Food Timing</p>
                <p className="text-sm font-medium text-[#171717] mt-1">
                  {reminder.medicine.before_food ? 'Before food' : reminder.medicine.after_food ? 'After food' : 'Anytime'}
                </p>
              </div>
            </div>
          )}

          {aiTip && (
            <div className="p-5 bg-[#F8F9FB]">
              <p className="text-xs font-medium text-[#171717] mb-1">Clinical Guidance</p>
              <p className="text-xs text-[#525252] leading-relaxed">{aiTip}</p>
            </div>
          )}

          <div className="p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleUpdateStatus('Taken')}
                className="px-3.5 py-1.5 rounded-md bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
              >
                Mark Taken
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleUpdateStatus('Skipped')}
                className="px-3.5 py-1.5 rounded-md border border-[#EAEAEA] bg-white hover:bg-[#F5F5F5] text-[#171717] text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
              >
                Mark Skipped
              </button>
            </div>

            {reminder.medicine && (
              <Link
                to={`/medicines/${reminder.medicine.id}`}
                className="text-xs text-[#0F766E] hover:underline font-medium"
              >
                View Medicine
              </Link>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ReminderDetails;
