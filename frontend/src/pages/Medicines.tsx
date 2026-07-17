import React, { useEffect, useState } from 'react';
import api from '../services/api';
import DashboardLayout from '../components/common/DashboardLayout';
import { 
  Search, 
  Plus, 
  Trash2, 
  Edit3, 
  ExternalLink, 
  Calendar, 
  FileText,
  AlertCircle,
  Tag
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

const Medicines: React.FC = () => {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [search, setSearch] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMedicines = async (query: string = '') => {
    setLoading(true);
    try {
      const response = await api.get('/medicines', {
        params: { search: query }
      });
      setMedicines(response.data);
    } catch (err: any) {
      console.error(err);
      setError('Could not retrieve medications. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Basic debounce for search input
    const delayDebounceFn = setTimeout(() => {
      fetchMedicines(search);
    }, 400);

    return () => clearTimeout(delayDebounceFn);
  }, [search]);

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to remove this medication from your schedule?')) {
      return;
    }
    
    try {
      await api.delete(`/medicines/${id}`);
      setMedicines(medicines.filter(m => m.id !== id));
      
      // Update local storage taken statuses if any
      const savedStates = localStorage.getItem('mediassist_taken_states');
      if (savedStates) {
        const states = JSON.parse(savedStates);
        const updatedStates = { ...states };
        delete updatedStates[`${id}-Morning`];
        delete updatedStates[`${id}-Afternoon`];
        delete updatedStates[`${id}-Night`];
        localStorage.setItem('mediassist_taken_states', JSON.stringify(updatedStates));
      }
    } catch (err: any) {
      console.error(err);
      alert('Failed to delete medication.');
    }
  };

  const formatSchedule = (med: Medicine) => {
    const slots = [];
    if (med.morning) slots.push('Morning');
    if (med.afternoon) slots.push('Afternoon');
    if (med.night) slots.push('Night');
    
    return slots.length > 0 ? slots.join(', ') : 'As needed';
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Upper Header Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-100">My Medications</h2>
            <p className="text-slate-400 text-sm mt-1">Manage and track your active prescription schedules.</p>
          </div>
          
          <Link
            to="/medicines/new"
            className="glow-btn inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-400 text-slate-950 font-bold shadow-lg shadow-teal-500/20 hover:shadow-teal-500/30 transition-all cursor-pointer self-start sm:self-center"
          >
            <Plus className="w-5 h-5" />
            <span>Add Medication</span>
          </Link>
        </div>

        {/* Filter / Search Bar */}
        <div className="glass-panel rounded-2xl p-4 flex items-center gap-3">
          <Search className="w-5 h-5 text-slate-500 flex-shrink-0" />
          <input
            type="text"
            placeholder="Search by name, generic name, or notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent border-none text-slate-200 placeholder-slate-500 focus:outline-none text-sm"
          />
        </div>

        {/* Medication Grid */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-10 h-10 rounded-full border-4 border-t-teal-500 border-r-transparent border-b-transparent border-l-transparent animate-spin mb-3"></div>
            <p className="text-slate-400 text-sm">Searching medications...</p>
          </div>
        ) : error ? (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-center gap-2">
            <AlertCircle className="w-5 h-5" />
            <span>{error}</span>
          </div>
        ) : medicines.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-slate-800 rounded-3xl p-6">
            <p className="text-slate-500">No medications found matching your filter.</p>
            {search && (
              <button 
                onClick={() => setSearch('')}
                className="text-xs text-teal-400 font-semibold mt-1 hover:underline"
              >
                Clear Search Filter
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {medicines.map((med) => (
              <div 
                key={med.id}
                className="glass-panel glass-panel-hover rounded-3xl p-6 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  {/* Header Title */}
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-extrabold text-slate-100 text-lg leading-tight truncate max-w-[180px]">
                        {med.name}
                      </h3>
                      {med.generic_name && (
                        <p className="text-xs text-slate-500 italic mt-0.5 truncate max-w-[180px]">
                          ({med.generic_name})
                        </p>
                      )}
                    </div>
                    <span className="text-[10px] px-2.5 py-1 rounded-full bg-teal-500/10 text-teal-400 border border-teal-500/20 font-bold uppercase tracking-wider">
                      {med.strength}
                    </span>
                  </div>

                  {/* Schedule Details block */}
                  <div className="space-y-2 border-t border-slate-800/80 pt-3 text-xs text-slate-400">
                    <div className="flex items-center gap-2.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                      <span>{formatSchedule(med)}</span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <Tag className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                      <span>
                        {med.before_food ? 'Before Food' : med.after_food ? 'After Food' : 'With Water'} • {med.dosage}
                      </span>
                    </div>

                    {med.notes && (
                      <div className="flex items-start gap-2.5 mt-2 bg-slate-950/20 p-2.5 rounded-xl border border-slate-800/50">
                        <FileText className="w-3.5 h-3.5 text-slate-500 flex-shrink-0 mt-0.5" />
                        <p className="line-clamp-2 leading-relaxed text-slate-400">{med.notes}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Operations Footer */}
                <div className="flex items-center justify-between border-t border-slate-800/80 mt-5 pt-4">
                  <span className="text-[10px] text-slate-500">
                    Started: {new Date(med.start_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>

                  <div className="flex items-center gap-2">
                    <Link
                      to={`/medicines/${med.id}`}
                      className="p-2 rounded-lg bg-slate-800/50 text-slate-400 hover:text-teal-400 hover:bg-slate-800 transition-all"
                      title="View Details"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                    
                    <Link
                      to={`/medicines/${med.id}/edit`}
                      className="p-2 rounded-lg bg-slate-800/50 text-slate-400 hover:text-amber-400 hover:bg-slate-800 transition-all"
                      title="Edit"
                    >
                      <Edit3 className="w-4 h-4" />
                    </Link>

                    <button
                      onClick={() => handleDelete(med.id)}
                      className="p-2 rounded-lg bg-slate-800/50 text-slate-400 hover:text-red-400 hover:bg-slate-800 transition-all cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Medicines;
