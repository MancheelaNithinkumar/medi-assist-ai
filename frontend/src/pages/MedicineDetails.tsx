import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import api from '../services/api';
import DashboardLayout from '../components/common/DashboardLayout';
import {
  ArrowLeft,
  Edit3,
  Sparkles,
  AlertCircle,
  Trash2
} from 'lucide-react';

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
  created_at: string;
  updated_at: string;
}

const MedicineDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [medicine, setMedicine] = useState<Medicine | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchMedicine = async () => {
      try {
        const response = await api.get(`/medicines/${id}`);
        setMedicine(response.data);
      } catch (err: any) {
        console.error(err);
        setError('Failed to fetch medication details. It may have been deleted.');
      } finally {
        setLoading(false);
      }
    };
    fetchMedicine();
  }, [id]);

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this medication schedule?')) {
      return;
    }
    try {
      await api.delete(`/medicines/${id}`);
      navigate('/medicines');
    } catch (err: any) {
      console.error(err);
      setError('Could not delete medication.');
    }
  };

  const getDoseTimes = (med: Medicine) => {
    const times = [];
    if (med.morning) times.push({ name: 'Morning', time: '8:00 AM' });
    if (med.afternoon) times.push({ name: 'Afternoon', time: '1:00 PM' });
    if (med.night) times.push({ name: 'Night', time: '8:00 PM' });
    return times;
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="max-w-3xl space-y-4 animate-pulse">
          <div className="h-7 w-48 bg-[#F5F5F5] rounded" />
          <div className="h-64 bg-[#F8F9FB] border border-[#EAEAEA] rounded-lg" />
        </div>
      </DashboardLayout>
    );
  }

  if (error || !medicine) {
    return (
      <DashboardLayout>
        <div className="p-4 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error || 'Medication not found.'}</span>
        </div>
      </DashboardLayout>
    );
  }

  const doseTimes = getDoseTimes(medicine);

  return (
    <DashboardLayout>
      <div className="max-w-3xl space-y-6">
        {/* Header */}
        <div className="pb-5 border-b border-[#EAEAEA] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <button
              type="button"
              onClick={() => navigate('/medicines')}
              className="inline-flex items-center gap-1.5 text-xs text-[#737373] hover:text-[#171717] mb-3 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Medicines</span>
            </button>
            <h1 className="text-xl font-semibold text-[#171717] tracking-tight">
              {medicine.name}
            </h1>
            {medicine.generic_name && (
              <p className="text-sm text-[#737373] mt-0.5">{medicine.generic_name}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/medicines/${medicine.id}/analysis`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#EAEAEA] bg-white hover:bg-[#F5F5F5] text-xs font-medium text-[#171717] transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#0F766E]" />
              <span>AI Analysis</span>
            </Link>
            <Link
              to={`/medicines/${medicine.id}/edit`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#EAEAEA] bg-white hover:bg-[#F5F5F5] text-xs font-medium text-[#171717] transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit</span>
            </Link>
            <button
              type="button"
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-red-200 bg-white hover:bg-red-50 text-xs font-medium text-red-600 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>
        </div>

        {/* Details Grid */}
        <div className="bg-white border border-[#EAEAEA] rounded-lg divide-y divide-[#EAEAEA]">
          <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-[#737373]">Strength</p>
              <p className="text-sm font-medium text-[#171717] mt-1">{medicine.strength}</p>
            </div>
            <div>
              <p className="text-xs text-[#737373]">Dosage</p>
              <p className="text-sm font-medium text-[#171717] mt-1">{medicine.dosage}</p>
            </div>
            <div>
              <p className="text-xs text-[#737373]">Food Timing</p>
              <p className="text-sm font-medium text-[#171717] mt-1">
                {medicine.before_food ? 'Before food' : medicine.after_food ? 'After food' : 'Anytime'}
              </p>
            </div>
          </div>

          <div className="p-5">
            <p className="text-xs text-[#737373] mb-2.5">Daily Schedule</p>
            {doseTimes.length === 0 ? (
              <p className="text-sm text-[#525252]">As needed</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {doseTimes.map((t) => (
                  <span
                    key={t.name}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F8F9FB] border border-[#EAEAEA] text-xs font-medium text-[#171717]"
                  >
                    <span>{t.name}</span>
                    <span className="text-[#737373] font-normal">({t.time})</span>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-[#737373]">Start Date</p>
              <p className="text-sm font-medium text-[#171717] mt-1">{medicine.start_date}</p>
            </div>
            <div>
              <p className="text-xs text-[#737373]">End Date</p>
              <p className="text-sm font-medium text-[#171717] mt-1">{medicine.end_date || 'Ongoing'}</p>
            </div>
          </div>

          {medicine.notes && (
            <div className="p-5">
              <p className="text-xs text-[#737373] mb-1">Notes</p>
              <p className="text-sm text-[#525252] leading-relaxed">{medicine.notes}</p>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default MedicineDetails;
