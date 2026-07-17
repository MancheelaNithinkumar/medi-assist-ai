import React from 'react';
import Sidebar from './Sidebar';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100">
      {/* Sidebar - hidden on mobile, but for our implementation we provide a clean desktop responsive layout */}
      <div className="hidden md:block">
        <Sidebar />
      </div>
      
      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile Header */}
        <header className="md:hidden flex items-center justify-between p-4 bg-slate-900 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-teal-500 to-emerald-400 flex items-center justify-center">
              <span className="font-extrabold text-slate-950 text-sm">M</span>
            </div>
            <h1 className="font-bold text-base bg-gradient-to-r from-teal-400 to-emerald-300 bg-clip-text text-transparent">
              MediAssist AI
            </h1>
          </div>
          
          {/* Simple Mobile Navigation links */}
          <div className="flex items-center gap-4 text-xs font-semibold text-slate-400">
            <a href="/" className="hover:text-teal-400">Dashboard</a>
            <a href="/medicines" className="hover:text-teal-400">Meds</a>
            <a href="/medicines/new" className="hover:text-teal-400">+ Add</a>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
