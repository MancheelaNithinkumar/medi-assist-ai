import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import DashboardLayout from '../components/common/DashboardLayout';
import { 
  ArrowLeft, 
  Sparkles, 
  BookOpen, 
  FileText,
  AlertTriangle,
  TrendingUp,
  Settings,
  AlertCircle,
  Activity,
  Heart,
  UtensilsCrossed,
  Info
} from 'lucide-react';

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
  
  const [activeTab, setActiveTab] = useState<string>('purpose');

  useEffect(() => {
    const fetchAnalysis = async () => {
      try {
        // Fetch medicine details first
        const medResponse = await api.get(`/medicines/${id}`);
        setMedicine(medResponse.data);
        
        // Fetch AI medication analysis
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

  const tabs = [
    { id: 'purpose', label: 'Purpose', icon: Info },
    { id: 'how_it_works', label: 'Mechanism', icon: Activity },
    { id: 'side_effects', label: 'Side Effects', icon: AlertTriangle },
    { id: 'warnings', label: 'Precautions', icon: AlertCircle },
    { id: 'food_interactions', label: 'Food Timing', icon: UtensilsCrossed },
    { id: 'drug_interactions', label: 'Interactions', icon: Settings },
    { id: 'lifestyle_tips', label: 'Lifestyle Tips', icon: TrendingUp },
  ];

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[50vh]">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-teal-500 to-emerald-400 flex items-center justify-center animate-spin mb-4 shadow-lg shadow-teal-500/20">
            <Heart className="w-6 h-6 text-slate-950 stroke-[2.5]" />
          </div>
          <p className="text-slate-400 font-medium">Analyzing medication profiles & vector indices...</p>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !data || !medicine) {
    return (
      <DashboardLayout>
        <div className="p-6 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 flex flex-col items-center justify-center text-center max-w-xl mx-auto mt-12">
          <AlertCircle className="w-12 h-12 mb-3" />
          <h3 className="font-bold text-lg">Analysis Error</h3>
          <p className="text-sm mt-1 mb-4">{error}</p>
          <button 
            onClick={() => navigate(`/medicines/${id}`)}
            className="px-5 py-2 bg-slate-900 border border-slate-800 text-slate-200 font-bold rounded-xl text-sm"
          >
            Back to Medication details
          </button>
        </div>
      </DashboardLayout>
    );
  }

  const { report, sources } = data;

  const getTabContent = () => {
    switch (activeTab) {
      case 'purpose': return report.purpose;
      case 'how_it_works': return report.how_it_works;
      case 'side_effects': return report.side_effects;
      case 'warnings': return report.warnings;
      case 'food_interactions': return report.food_interactions;
      case 'drug_interactions': return report.drug_interactions;
      case 'lifestyle_tips': return report.lifestyle_tips;
      default: return '';
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-5xl">
        {/* Navigation & Header */}
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate(`/medicines/${id}`)}
            className="p-2 bg-slate-900 border border-slate-800 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-all cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-100">{medicine.name} Analysis</h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-teal-500/10 text-teal-400 text-xs font-semibold border border-teal-500/20">
                <Sparkles className="w-3.5 h-3.5 fill-teal-400/20" />
                <span>AI Generated</span>
              </span>
            </div>
            {medicine.generic_name && (
              <p className="text-slate-400 text-sm mt-1 italic">Generic compound: {medicine.generic_name}</p>
            )}
          </div>
        </div>

        {/* Medication summary overview card */}
        <div className="bg-gradient-to-br from-teal-900/20 to-slate-900/50 border border-teal-500/10 rounded-3xl p-6 shadow-xl relative overflow-hidden">
          <div className="absolute -top-12 -right-12 w-40 h-40 bg-teal-500/5 rounded-full blur-2xl"></div>
          <div className="relative z-10 space-y-3">
            <h4 className="text-xs font-bold text-teal-400 uppercase tracking-widest">Medication Summary</h4>
            <p className="text-slate-200 text-sm leading-relaxed max-w-3xl">
              "{report.ai_summary}"
            </p>
          </div>
        </div>

        {/* Tabular Analysis Report Layout */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-start">
          
          {/* Tabs Selector List */}
          <div className="md:col-span-1 glass-panel rounded-3xl p-3 shadow-xl space-y-1">
            <span className="block text-[9px] uppercase font-bold text-slate-500 tracking-wider px-3 mb-2.5">Analysis Sections</span>
            {tabs.map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer
                    ${activeTab === tab.id 
                      ? 'bg-gradient-to-r from-teal-500/15 to-emerald-500/5 text-teal-400 border-l-2 border-teal-500' 
                      : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                    }
                  `}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Details Content Box */}
          <div className="md:col-span-3 glass-panel rounded-3xl p-6 sm:p-8 shadow-xl min-h-[280px] flex flex-col justify-between">
            <div className="space-y-4">
              <h3 className="text-base font-bold text-slate-200 border-b border-slate-850 pb-3 flex items-center gap-2">
                {React.createElement(tabs.find(t => t.id === activeTab)?.icon || Info, { className: "w-5 h-5 text-teal-400" })}
                <span>{tabs.find(t => t.id === activeTab)?.label} Details</span>
              </h3>
              
              <p className="text-slate-300 text-sm leading-relaxed font-normal whitespace-pre-line">
                {getTabContent()}
              </p>
            </div>

            <div className="text-[10px] text-slate-500 border-t border-slate-850 pt-4 mt-6">
              *Information is retrieved dynamically from reference guidelines and clinical databases. Review precautions with your physician.
            </div>
          </div>

        </div>

        {/* RETRIEVED RAG SOURCES COMPONENT */}
        <div className="glass-panel rounded-3xl p-6 shadow-xl space-y-4">
          <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2.5">
            <BookOpen className="w-4.5 h-4.5 text-teal-400" />
            <span>Retrieved Reference Sources ({sources.length})</span>
          </h3>

          {sources.length === 0 ? (
            <div className="p-4 rounded-2xl border border-dashed border-slate-850 text-center text-slate-500 text-xs">
              No specific RAG sources retrieved. Using base clinical database templates. Ingest reference PDFs to enable vector sourcing.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sources.map((src, idx) => (
                <div key={idx} className="bg-slate-900/60 border border-slate-850 p-4 rounded-2xl space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
                    <FileText className="w-4 h-4 text-slate-500 flex-shrink-0" />
                    <span className="truncate">{src.source}</span>
                    <span className="text-[9px] px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-800 flex-shrink-0">
                      {src.heading || `Page ${src.page}`}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 italic leading-relaxed line-clamp-3">
                    "{src.content}"
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </DashboardLayout>
  );
};

export default AIMedicationAnalysis;
