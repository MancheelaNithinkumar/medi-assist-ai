import React, { useEffect, useState } from 'react';
import api from '../services/api';
import DashboardLayout from '../components/common/DashboardLayout';
import {
  Search,
  Plus,
  Trash2,
  Edit3,
  AlertCircle,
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
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[#EAEAEA]">
          <div>
            <h1 className="text-xl font-semibold text-[#171717] tracking-tight">
              My Medicines
            </h1>
            <p className="text-sm text-[#737373] mt-0.5">
              Manage your active prescriptions and dosing schedules
            </p>
          </div>
          <Link
            to="/medicines/new"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-medium transition-colors self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Medicine</span>
          </Link>
        </div>

        {/* Search Bar */}
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-[#737373] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search medicines..."
            aria-label="Search medicines"
            className="w-full pl-9 pr-3 py-2 rounded-md bg-white border border-[#EAEAEA] text-sm text-[#171717] placeholder-[#A3A3A3] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 focus:border-[#0F766E] transition-colors"
          />
        </div>

        {error && (
          <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Table / List */}
        {loading ? (
          <div className="space-y-2 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 bg-[#F8F9FB] border border-[#EAEAEA] rounded-md" />
            ))}
          </div>
        ) : medicines.length === 0 ? (
          <div className="bg-[#F8F9FB] border border-[#EAEAEA] rounded-lg p-10 text-center">
            <p className="text-sm font-medium text-[#171717]">No medications found</p>
            <p className="text-xs text-[#737373] mt-1 mb-4">
              {search ? 'Try adjusting your search query.' : 'Add your first medication to get started.'}
            </p>
            {!search && (
              <Link
                to="/medicines/new"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-medium transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Medicine</span>
              </Link>
            )}
          </div>
        ) : (
          <div className="bg-white border border-[#EAEAEA] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EAEAEA] bg-[#F8F9FB] text-[11px] font-medium text-[#737373] uppercase tracking-wider">
                    <th className="py-3 px-4">Medication</th>
                    <th className="py-3 px-4">Dosage</th>
                    <th className="py-3 px-4 hidden sm:table-cell">Schedule</th>
                    <th className="py-3 px-4 hidden md:table-cell">Timing</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAEAEA] text-sm">
                  {medicines.map((med) => (
                    <tr key={med.id} className="hover:bg-[#F8F9FB]/60 transition-colors">
                      <td className="py-3 px-4">
                        <Link
                          to={`/medicines/${med.id}`}
                          className="font-medium text-[#171717] hover:text-[#0F766E] transition-colors inline-flex items-center gap-1"
                        >
                          <span>{med.name}</span>
                          <ChevronRight className="w-3.5 h-3.5 text-[#A3A3A3]" />
                        </Link>
                        {med.generic_name && (
                          <p className="text-xs text-[#737373]">{med.generic_name}</p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#525252]">
                        <span className="font-medium text-[#171717]">{med.strength}</span> · {med.dosage}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#525252] hidden sm:table-cell">
                        {formatSchedule(med)}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#737373] hidden md:table-cell">
                        {med.before_food ? 'Before food' : med.after_food ? 'After food' : 'Anytime'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Link
                            to={`/medicines/${med.id}/edit`}
                            className="p-1.5 rounded-md text-[#737373] hover:text-[#171717] hover:bg-[#F5F5F5] transition-colors"
                            aria-label={`Edit ${med.name}`}
                          >
                            <Edit3 className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDelete(med.id)}
                            className="p-1.5 rounded-md text-[#737373] hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                            aria-label={`Delete ${med.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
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

export default Medicines;
