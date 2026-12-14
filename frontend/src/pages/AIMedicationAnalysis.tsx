import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import DashboardLayout from '../components/common/DashboardLayout';
import { ArrowLeft, AlertCircle } from 'lucide-react';

interface Source {
  content: string;
  source: string;
  page: number;
  heading?: string;
}

interface AnalysisReport {
  purpose: string;
  how_it_works: string;
  side_effects: string;
  warnings: string;
  food_interactions: string;
  drug_interactions: string;
  lifestyle_tips: string;
  ai_summary: string;
}

interface AnalysisResponse {
  medicine_id: number;
  report: AnalysisReport;
  sources: Source[];
}

interface Medicine {
  id: number;
  name: string;
  generic_name?: string;
  strength: string;
  dosage: string;
}

const AIMedicationAnalysis: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [data, setData] = useState<AnalysisResponse | null>(null);
  const [medicine, setMedicine] = useState<Medicine | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<keyof AnalysisReport>('purpose');

  useEffect(() => {
    const fetchAnalysis = async () => {
      try {
        const medResponse = await api.get(`/medicines/${id}`);
        setMedicine(medResponse.data);

        const analysisResponse = await api.get(`/ai/medication-analysis/${id}`);
        setData(analysisResponse.data);
      } catch (err: any) {
        console.error(err);
        setError('Failed to generate AI Medication Analysis. Please verify the server is running.');
      } finally {
        setLoading(false);
      }
    };

    fetchAnalysis();
  }, [id]);

  const tabs: { id: keyof AnalysisReport; label: string }[] = [
    { id: 'purpose', label: 'Purpose' },
    { id: 'how_it_works', label: 'Mechanism' },
    { id: 'side_effects', label: 'Side Effects' },
    { id: 'warnings', label: 'Precautions' },
    { id: 'food_interactions', label: 'Food Timing' },
    { id: 'drug_interactions', label: 'Interactions' },
    { id: 'lifestyle_tips', label: 'Lifestyle' },
    { id: 'ai_summary', label: 'Summary' },
  ];

  if (loading) {
    return (
      <DashboardLayout>
        <div className="max-w-3xl space-y-4 animate-pulse">
          <div className="h-7 w-56 bg-[#F5F5F5] rounded" />
          <div className="h-64 bg-[#F8F9FB] border border-[#EAEAEA] rounded-lg" />
        </div>
      </DashboardLayout>
    );
  }

  if (error || !data) {
    return (
      <DashboardLayout>
        <div className="p-4 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error || 'Analysis unavailable.'}</span>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-3xl space-y-6">
        <div className="pb-5 border-b border-[#EAEAEA]">
          <button
            type="button"
            onClick={() => navigate(`/medicines/${id}`)}
            className="inline-flex items-center gap-1.5 text-xs text-[#737373] hover:text-[#171717] mb-3 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to {medicine?.name || 'Medicine'}</span>
          </button>
          <h1 className="text-xl font-semibold text-[#171717] tracking-tight">
            {medicine?.name} — Clinical Analysis
          </h1>
          {medicine && (
            <p className="text-sm text-[#737373] mt-0.5">
              {medicine.strength} · {medicine.dosage}
            </p>
          )}
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-[#EAEAEA] pb-3">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#0F766E] text-white'
                  : 'bg-[#F8F9FB] text-[#737373] hover:text-[#171717] hover:bg-[#F5F5F5]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Report Content */}
        <div className="bg-white border border-[#EAEAEA] rounded-lg p-6">
          <h2 className="text-sm font-medium text-[#171717] mb-3">
            {tabs.find((t) => t.id === activeTab)?.label}
          </h2>
          <p className="text-sm text-[#525252] leading-relaxed whitespace-pre-line">
            {data.report[activeTab] || 'No information available for this section.'}
          </p>
        </div>

        {/* Sources */}
        {data.sources && data.sources.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-xs font-medium text-[#737373] uppercase tracking-wider">
              Reference Sources
            </h3>
            <div className="bg-[#F8F9FB] border border-[#EAEAEA] rounded-lg divide-y divide-[#EAEAEA]">
              {data.sources.map((src, idx) => (
                <div key={idx} className="p-3.5 text-xs">
                  <p className="font-medium text-[#171717]">
                    {src.source} {src.heading ? `· ${src.heading}` : ''}
                  </p>
                  <p className="text-[#737373] mt-1 line-clamp-2">{src.content}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AIMedicationAnalysis;
