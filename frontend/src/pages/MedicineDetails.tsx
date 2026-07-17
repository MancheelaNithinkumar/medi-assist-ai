import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import api from '../services/api';
import DashboardLayout from '../components/common/DashboardLayout';
import { 
  ArrowLeft, 
  Edit3, 
  Calendar, 
  Clock, 
  FileText, 
  Sparkles,
  AlertCircle,
  Activity,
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
        <div className="flex flex-col items-center justify-center min-h-[50vh]">
          <div className="w-10 h-10 rounded-full border-4 border-t-teal-500 border-r-transparent border-b-transparent border-l-transparent animate-spin mb-3"></div>
          <p className="text-slate-400 text-sm">Retrieving medicine records...</p>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !medicine) {
    return (
      <DashboardLayout>
        <div className="p-6 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 flex flex-col items-center justify-center text-center max-w-xl mx-auto mt-12">
          <AlertCircle className="w-12 h-12 mb-3" />
          <h3 className="font-bold text-lg">Error loading medication</h3>
          <p className="text-sm mt-1 mb-4">{error}</p>
          <button 
            onClick={() => navigate('/medicines')}
            className="px-5 py-2 bg-slate-900 border border-slate-800 text-slate-200 font-bold rounded-xl text-sm hover:bg-slate-800 transition-all"
          >
            Back to List
          </button>
        </div>
      </DashboardLayout>
    );
  }

  const doseTimes = getDoseTimes(medicine);

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-4xl">
        {/* Navigation / Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => navigate('/medicines')}
              className="p-2 bg-slate-900 border border-slate-800 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-all cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-100">{medicine.name}</h2>
              {medicine.generic_name && (
                <p className="text-slate-400 text-sm mt-1 italic">Generic: {medicine.generic_name}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to={`/medicines/${medicine.id}/analysis`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-teal-500/20 text-teal-400 hover:bg-teal-500/10 font-bold transition-all text-sm"
            >
              <Sparkles className="w-4 h-4 fill-teal-400/20" />
              <span>AI Analysis</span>
            </Link>

            <Link
              to={`/medicines/${medicine.id}/edit`}
              className="glow-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-400 text-slate-950 font-bold shadow-lg shadow-teal-500/20 hover:shadow-teal-500/30 transition-all text-sm"
            >
              <Edit3 className="w-4 h-4" />
              <span>Edit Details</span>
            </Link>

            <button
              onClick={handleDelete}
              className="p-2.5 rounded-xl border border-red-500/20 text-red-400 hover:bg-red-500/10 transition-all cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Detailed Grid Info */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Main info card */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Core facts panel */}
            <div className="glass-panel rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
              <h3 className="text-lg font-bold text-slate-200 flex items-center gap-2.5">
                <Activity className="w-5 h-5 text-teal-400" />
                <span>Medication Parameters</span>
              </h3>

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Strength</span>
                  <p className="text-slate-200 font-semibold">{medicine.strength}</p>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Dosage Amount</span>
                  <p className="text-slate-200 font-semibold">{medicine.dosage}</p>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Food Relation</span>
                  <p className="text-teal-400 font-semibold">
                    {medicine.before_food ? 'Take Before Food' : medicine.after_food ? 'Take After Food' : 'No Food Constraints'}
                  </p>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Total Daily Doses</span>
                  <p className="text-slate-200 font-semibold">{doseTimes.length} times a day</p>
                </div>
              </div>

              <hr className="border-slate-800/80" />

              {/* Scheduling logs */}
              <div className="space-y-4">
                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">Daily Schedule Details</span>
                <div className="grid gap-3">
                  {doseTimes.map(dose => (
                    <div key={dose.name} className="flex items-center justify-between p-4 rounded-2xl bg-slate-900 border border-slate-800">
                      <div className="flex items-center gap-3">
                        <Clock className="w-4.5 h-4.5 text-teal-400" />
                        <div>
                          <h4 className="text-sm font-bold text-slate-200">{dose.name} Slot</h4>
                          <span className="text-[10px] text-slate-500">Scheduled time frame</span>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-slate-300 bg-slate-800 px-3 py-1 rounded-full border border-slate-700">
                        {dose.time}
                      </span>
                    </div>
                  ))}
                  {doseTimes.length === 0 && (
                    <p className="text-xs text-slate-500 italic">No specific daily slots enabled. Intended as needed (PRN).</p>
                  )}
                </div>
              </div>

              {/* Custom instructions / Notes */}
              {medicine.notes && (
                <>
                  <hr className="border-slate-800/80" />
                  <div className="space-y-2.5">
                    <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider flex items-center gap-2">
                      <FileText className="w-4 h-4 text-slate-500" />
                      <span>Directions & Clinical Notes</span>
                    </span>
                    <p className="text-sm text-slate-300 bg-slate-950/20 p-4 rounded-2xl border border-slate-800/60 leading-relaxed font-normal">
                      {medicine.notes}
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Right sidebar details */}
          <div className="space-y-6">
            
            {/* Timeline duration info */}
            <div className="glass-panel rounded-3xl p-6 shadow-xl space-y-4">
              <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                <Calendar className="w-4 h-4 text-teal-400" />
                <span>Prescription Duration</span>
              </h3>

              <div className="space-y-4 text-xs">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-slate-500">Start Date</span>
                  <span className="font-semibold text-slate-200">
                    {new Date(medicine.start_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                </div>
                
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-slate-500">End Date</span>
                  <span className="font-semibold text-slate-200">
                    {medicine.end_date 
                      ? new Date(medicine.end_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
                      : 'Ongoing Schedule'
                    }
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Status</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-teal-500/10 text-teal-400 border border-teal-500/20 font-bold uppercase text-[9px] tracking-wider animate-pulse">
                    Active
                  </span>
                </div>
              </div>
            </div>

            {/* Simulated Smart Advice side card */}
            <div className="bg-gradient-to-br from-indigo-950/50 to-slate-900 border border-indigo-500/20 rounded-3xl p-6 shadow-xl space-y-4 relative overflow-hidden">
              <div className="absolute -top-12 -right-12 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl"></div>
              
              <div className="flex items-center gap-2 text-indigo-400 relative z-10">
                <Sparkles className="w-4.5 h-4.5 fill-indigo-400/20" />
                <h4 className="text-xs font-bold uppercase tracking-wider">Clinical Guidance</h4>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed relative z-10 font-normal">
                Avoid taking other supplements or alcohol within 2 hours of this medication. If you experience persistent vomiting, headaches, or dizziness, notify your physician immediately. Keep this medication stored at room temperature (59°-86°F), away from heat, moisture, and light.
              </p>
            </div>
            
          </div>
          
        </div>
      </div>
    </DashboardLayout>
  );
};

export default MedicineDetails;
