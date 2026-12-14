import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import DashboardLayout from '../components/common/DashboardLayout';
import { ArrowLeft, AlertCircle } from 'lucide-react';

const medicineFormSchema = z.object({
  name: z.string().min(1, 'Medicine Name is required').max(100),
  generic_name: z.string().max(100).optional().or(z.literal('')),
  strength: z.string().min(1, 'Strength is required (e.g., 500mg)').max(50),
  dosage: z.string().min(1, 'Dosage is required (e.g., 1 tablet)').max(50),
  morning: z.boolean(),
  afternoon: z.boolean(),
  night: z.boolean(),
  before_food: z.boolean(),
  after_food: z.boolean(),
  start_date: z.string().min(1, 'Start date is required'),
  end_date: z.string().optional().or(z.literal('')),
  notes: z.string().optional().or(z.literal('')),
}).refine((data) => !(data.before_food && data.after_food), {
  message: 'Medicine cannot be scheduled both before food and after food',
  path: ['after_food'],
}).refine((data) => {
  if (data.end_date && data.start_date && new Date(data.end_date) < new Date(data.start_date)) {
    return false;
  }
  return true;
}, {
  message: 'End date must be on or after start date',
  path: ['end_date'],
});

type MedicineFormData = z.infer<typeof medicineFormSchema>;

const AddMedicine: React.FC = () => {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<MedicineFormData>({
    resolver: zodResolver(medicineFormSchema),
    defaultValues: {
      morning: false,
      afternoon: false,
      night: false,
      before_food: false,
      after_food: false,
      start_date: new Date().toISOString().split('T')[0],
      end_date: '',
      notes: ''
    }
  });

  const beforeFood = watch('before_food');
  const afterFood = watch('after_food');

  const handleBeforeFoodChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const checked = e.target.checked;
    setValue('before_food', checked);
    if (checked) setValue('after_food', false);
  };

  const handleAfterFoodChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const checked = e.target.checked;
    setValue('after_food', checked);
    if (checked) setValue('before_food', false);
  };

  const onSubmit = async (data: MedicineFormData) => {
    setError(null);
    setLoading(true);

    const payload = {
      ...data,
      generic_name: data.generic_name || null,
      end_date: data.end_date || null,
      notes: data.notes || null,
    };

    try {
      await api.post('/medicines', payload);
      navigate('/medicines');
    } catch (err: any) {
      console.error(err);
      setError(
        err.response?.data?.detail ||
        'Could not save medication schedule. Please inspect values and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const inputCls = (hasError?: boolean) =>
    `w-full px-3 py-2 rounded-md bg-white border text-sm text-[#171717] placeholder-[#A3A3A3] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 focus:border-[#0F766E] transition-colors ${
      hasError ? 'border-red-400' : 'border-[#EAEAEA]'
    }`;

  return (
    <DashboardLayout>
      <div className="max-w-2xl space-y-6">
        <div className="pb-5 border-b border-[#EAEAEA]">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 text-xs text-[#737373] hover:text-[#171717] mb-3 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
          <h1 className="text-xl font-semibold text-[#171717] tracking-tight">
            Add Medicine
          </h1>
          <p className="text-sm text-[#737373] mt-0.5">
            Create a new medication schedule and reminder routine
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="bg-white border border-[#EAEAEA] rounded-lg p-6 space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="name" className="block text-xs font-medium text-[#171717] mb-1.5">
                Medicine Name *
              </label>
              <input id="name" type="text" placeholder="e.g., Amoxicillin" className={inputCls(!!errors.name)} {...register('name')} />
              {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name.message}</p>}
            </div>

            <div>
              <label htmlFor="generic_name" className="block text-xs font-medium text-[#171717] mb-1.5">
                Generic Name
              </label>
              <input id="generic_name" type="text" placeholder="Optional" className={inputCls(!!errors.generic_name)} {...register('generic_name')} />
            </div>

            <div>
              <label htmlFor="strength" className="block text-xs font-medium text-[#171717] mb-1.5">
                Strength *
              </label>
              <input id="strength" type="text" placeholder="e.g., 500mg" className={inputCls(!!errors.strength)} {...register('strength')} />
              {errors.strength && <p className="text-xs text-red-600 mt-1">{errors.strength.message}</p>}
            </div>

            <div>
              <label htmlFor="dosage" className="block text-xs font-medium text-[#171717] mb-1.5">
                Dosage *
              </label>
              <input id="dosage" type="text" placeholder="e.g., 1 tablet" className={inputCls(!!errors.dosage)} {...register('dosage')} />
              {errors.dosage && <p className="text-xs text-red-600 mt-1">{errors.dosage.message}</p>}
            </div>
          </div>

          {/* Time Slots */}
          <div className="pt-4 border-t border-[#EAEAEA] space-y-3">
            <p className="text-xs font-medium text-[#171717]">Daily Schedule</p>
            <div className="flex flex-wrap gap-4">
              {(['morning', 'afternoon', 'night'] as const).map((slot) => (
                <label key={slot} className="inline-flex items-center gap-2 text-sm text-[#171717] cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-4 h-4 rounded border-[#D4D4D4] text-[#0F766E] focus:ring-[#0F766E]"
                    {...register(slot)}
                  />
                  <span className="capitalize">{slot}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Food Relation */}
          <div className="pt-4 border-t border-[#EAEAEA] space-y-3">
            <p className="text-xs font-medium text-[#171717]">Food Timing</p>
            <div className="flex flex-wrap gap-4">
              <label className="inline-flex items-center gap-2 text-sm text-[#171717] cursor-pointer">
                <input
                  type="checkbox"
                  checked={beforeFood}
                  onChange={handleBeforeFoodChange}
                  className="w-4 h-4 rounded border-[#D4D4D4] text-[#0F766E] focus:ring-[#0F766E]"
                />
                <span>Before food</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-[#171717] cursor-pointer">
                <input
                  type="checkbox"
                  checked={afterFood}
                  onChange={handleAfterFoodChange}
                  className="w-4 h-4 rounded border-[#D4D4D4] text-[#0F766E] focus:ring-[#0F766E]"
                />
                <span>After food</span>
              </label>
            </div>
            {errors.after_food && <p className="text-xs text-red-600">{errors.after_food.message}</p>}
          </div>

          {/* Dates */}
          <div className="pt-4 border-t border-[#EAEAEA] grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="start_date" className="block text-xs font-medium text-[#171717] mb-1.5">
                Start Date *
              </label>
              <input id="start_date" type="date" className={inputCls(!!errors.start_date)} {...register('start_date')} />
              {errors.start_date && <p className="text-xs text-red-600 mt-1">{errors.start_date.message}</p>}
            </div>

            <div>
              <label htmlFor="end_date" className="block text-xs font-medium text-[#171717] mb-1.5">
                End Date
              </label>
              <input id="end_date" type="date" className={inputCls(!!errors.end_date)} {...register('end_date')} />
              {errors.end_date && <p className="text-xs text-red-600 mt-1">{errors.end_date.message}</p>}
            </div>
          </div>

          {/* Notes */}
          <div className="pt-4 border-t border-[#EAEAEA]">
            <label htmlFor="notes" className="block text-xs font-medium text-[#171717] mb-1.5">
              Notes
            </label>
            <textarea
              id="notes"
              rows={3}
              placeholder="Any special instructions..."
              className={inputCls(!!errors.notes)}
              {...register('notes')}
            />
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-[#EAEAEA] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/medicines')}
              className="px-4 py-2 rounded-md border border-[#EAEAEA] bg-white hover:bg-[#F5F5F5] text-xs font-medium text-[#171717] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-md bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Saving...' : 'Save Medicine'}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default AddMedicine;
