import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import DashboardLayout from '../components/common/DashboardLayout';
import { ArrowLeft, AlertCircle, Save, Trash2 } from 'lucide-react';

const medicineFormSchema = z.object({
  name: z.string().min(1, 'Medicine Name is required').max(100),
  generic_name: z.string().max(100).optional().or(z.literal('')),
  strength: z.string().min(1, 'Strength is required').max(50),
  dosage: z.string().min(1, 'Dosage is required').max(50),
  morning: z.boolean(),
  afternoon: z.boolean(),
  night: z.boolean(),
  before_food: z.boolean(),
  after_food: z.boolean(),
  start_date: z.string().min(1, 'Start date is required'),
  end_date: z.string().optional().or(z.literal('')),
  notes: z.string().optional().or(z.literal('')),
}).refine((data) => {
  if (data.before_food && data.after_food) {
    return false;
  }
  return true;
}, {
  message: "Medicine cannot be scheduled both before food and after food",
  path: ["after_food"],
}).refine((data) => {
  if (data.end_date && data.start_date && new Date(data.end_date) < new Date(data.start_date)) {
    return false;
  }
  return true;
}, {
  message: "End date must be on or after start_date",
  path: ["end_date"],
});

type MedicineFormData = z.infer<typeof medicineFormSchema>;

const EditMedicine: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);

  const { register, handleSubmit, setValue, watch, reset, formState: { errors } } = useForm<MedicineFormData>({
    resolver: zodResolver(medicineFormSchema),
  });

  const beforeFood = watch('before_food');
  const afterFood = watch('after_food');

  useEffect(() => {
    const fetchMedicine = async () => {
      try {
        const response = await api.get(`/medicines/${id}`);
        const data = response.data;
        
        // Reset form values with fetched data
        reset({
          name: data.name,
          generic_name: data.generic_name || '',
          strength: data.strength,
          dosage: data.dosage,
          morning: data.morning,
          afternoon: data.afternoon,
          night: data.night,
          before_food: data.before_food,
          after_food: data.after_food,
          start_date: data.start_date,
          end_date: data.end_date || '',
          notes: data.notes || '',
        });
      } catch (err: any) {
        console.error(err);
        setError('Could not retrieve medication details.');
      } finally {
        setLoading(false);
      }
    };
    fetchMedicine();
  }, [id, reset]);

  const handleBeforeFoodChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const checked = e.target.checked;
    setValue('before_food', checked);
    if (checked) {
      setValue('after_food', false);
    }
  };

  const handleAfterFoodChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const checked = e.target.checked;
    setValue('after_food', checked);
    if (checked) {
      setValue('before_food', false);
    }
  };

  const onSubmit = async (data: MedicineFormData) => {
    setError(null);
    setSaving(true);
    
    const payload = {
      ...data,
      generic_name: data.generic_name || null,
      end_date: data.end_date || null,
      notes: data.notes || null,
    };

    try {
      await api.put(`/medicines/${id}`, payload);
      navigate('/medicines');
    } catch (err: any) {
      console.error(err);
      setError(
        err.response?.data?.detail || 
        'Could not update medication schedule. Please check input values.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this medication?')) {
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

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[50vh]">
          <div className="w-10 h-10 rounded-full border-4 border-t-teal-500 border-r-transparent border-b-transparent border-l-transparent animate-spin mb-3"></div>
          <p className="text-slate-400 text-sm">Loading medication details...</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-3xl">
        {/* Back and title */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => navigate('/medicines')}
              className="p-2 bg-slate-900 border border-slate-800 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-all cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-100">Edit Medication</h2>
              <p className="text-slate-400 text-sm mt-1">Modify your dosage frequencies and details.</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDelete}
            className="p-2.5 rounded-xl border border-red-500/20 text-red-400 hover:bg-red-500/10 transition-all flex items-center gap-2 text-sm font-semibold cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span className="hidden sm:inline">Delete Medication</span>
          </button>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Input Form container */}
        <form onSubmit={handleSubmit(onSubmit)} className="glass-panel rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Med Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Medicine Name *
              </label>
              <input
                type="text"
                placeholder="e.g. Lisinopril"
                className={`w-full px-4 py-2.5 rounded-xl bg-slate-950 border ${errors.name ? 'border-red-500/50' : 'border-slate-800'} text-slate-200 placeholder-slate-600 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 transition-all`}
                {...register('name')}
              />
              {errors.name && <span className="text-xs text-red-400 mt-1 block">{errors.name.message}</span>}
            </div>

            {/* Generic Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Generic Name
              </label>
              <input
                type="text"
                placeholder="e.g. Zestril"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 placeholder-slate-600 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 transition-all"
                {...register('generic_name')}
              />
            </div>

            {/* Strength */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Strength *
              </label>
              <input
                type="text"
                placeholder="e.g. 10mg, 500mg, 10ml"
                className={`w-full px-4 py-2.5 rounded-xl bg-slate-950 border ${errors.strength ? 'border-red-500/50' : 'border-slate-800'} text-slate-200 placeholder-slate-600 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 transition-all`}
                {...register('strength')}
              />
              {errors.strength && <span className="text-xs text-red-400 mt-1 block">{errors.strength.message}</span>}
            </div>

            {/* Dosage */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Dosage *
              </label>
              <input
                type="text"
                placeholder="e.g. 1 tablet, 2 puffs, 1 spoonful"
                className={`w-full px-4 py-2.5 rounded-xl bg-slate-950 border ${errors.dosage ? 'border-red-500/50' : 'border-slate-800'} text-slate-200 placeholder-slate-600 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 transition-all`}
                {...register('dosage')}
              />
              {errors.dosage && <span className="text-xs text-red-400 mt-1 block">{errors.dosage.message}</span>}
            </div>

          </div>

          <hr className="border-slate-800/80" />

          {/* Schedule slots */}
          <div className="space-y-4">
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Daily Schedule (Select all that apply)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Morning */}
              <label className="flex items-center gap-3 p-4 rounded-2xl bg-slate-950 border border-slate-800 hover:border-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  className="w-4.5 h-4.5 rounded border-slate-800 text-teal-500 focus:ring-teal-500 focus:ring-offset-slate-950 bg-slate-900"
                  {...register('morning')}
                />
                <span className="text-sm font-semibold text-slate-200">Morning Dose</span>
              </label>

              {/* Afternoon */}
              <label className="flex items-center gap-3 p-4 rounded-2xl bg-slate-950 border border-slate-800 hover:border-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  className="w-4.5 h-4.5 rounded border-slate-800 text-teal-500 focus:ring-teal-500 focus:ring-offset-slate-950 bg-slate-900"
                  {...register('afternoon')}
                />
                <span className="text-sm font-semibold text-slate-200">Afternoon Dose</span>
              </label>

              {/* Night */}
              <label className="flex items-center gap-3 p-4 rounded-2xl bg-slate-950 border border-slate-800 hover:border-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  className="w-4.5 h-4.5 rounded border-slate-800 text-teal-500 focus:ring-teal-500 focus:ring-offset-slate-950 bg-slate-900"
                  {...register('night')}
                />
                <span className="text-sm font-semibold text-slate-200">Night Dose</span>
              </label>
            </div>
          </div>

          <hr className="border-slate-800/80" />

          {/* Relationship to food */}
          <div className="space-y-4">
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Food Relationship
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Before Food */}
              <label className="flex items-center gap-3 p-4 rounded-2xl bg-slate-950 border border-slate-800 hover:border-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={beforeFood}
                  onChange={handleBeforeFoodChange}
                  className="w-4.5 h-4.5 rounded border-slate-800 text-teal-500 focus:ring-teal-500 focus:ring-offset-slate-950 bg-slate-900"
                />
                <span className="text-sm font-semibold text-slate-200">Take Before Food</span>
              </label>

              {/* After Food */}
              <label className="flex items-center gap-3 p-4 rounded-2xl bg-slate-950 border border-slate-800 hover:border-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={afterFood}
                  onChange={handleAfterFoodChange}
                  className="w-4.5 h-4.5 rounded border-slate-800 text-teal-500 focus:ring-teal-500 focus:ring-offset-slate-950 bg-slate-900"
                />
                <span className="text-sm font-semibold text-slate-200">Take After Food</span>
              </label>
            </div>
            {errors.after_food && (
              <span className="text-xs text-red-400 mt-1 block">
                {errors.after_food.message}
              </span>
            )}
          </div>

          <hr className="border-slate-800/80" />

          {/* Active Date Ranges */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Start Date */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Start Date *
              </label>
              <input
                type="date"
                className={`w-full px-4 py-2.5 rounded-xl bg-slate-950 border ${errors.start_date ? 'border-red-500/50' : 'border-slate-800'} text-slate-200 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 transition-all`}
                {...register('start_date')}
              />
              {errors.start_date && <span className="text-xs text-red-400 mt-1 block">{errors.start_date.message}</span>}
            </div>

            {/* End Date */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                End Date (Optional)
              </label>
              <input
                type="date"
                className={`w-full px-4 py-2.5 rounded-xl bg-slate-950 border ${errors.end_date ? 'border-red-500/50' : 'border-slate-800'} text-slate-200 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 transition-all`}
                {...register('end_date')}
              />
              {errors.end_date && <span className="text-xs text-red-400 mt-1 block">{errors.end_date.message}</span>}
            </div>

          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Instructions or Notes
            </label>
            <textarea
              placeholder="e.g. Take with food, avoid grapefruit juice, etc."
              rows={3}
              className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 placeholder-slate-600 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 transition-all resize-none"
              {...register('notes')}
            ></textarea>
          </div>

          {/* Form Actions row */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800/80">
            <button
              type="button"
              onClick={() => navigate('/medicines')}
              className="px-5 py-3 rounded-xl text-sm font-semibold border border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-900 transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="glow-btn inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-400 text-slate-950 font-bold shadow-lg shadow-teal-500/25 hover:shadow-teal-500/35 transition-all cursor-pointer disabled:opacity-50"
            >
              {saving ? (
                <>
                  <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></div>
                  <span>Saving Updates...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Update Medication</span>
                </>
              )}
            </button>
          </div>

        </form>
      </div>
    </DashboardLayout>
  );
};

export default EditMedicine;
