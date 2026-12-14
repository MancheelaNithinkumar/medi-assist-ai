import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  Pill,
  PlusCircle,
  LogOut,
  Bell,
  Sparkles,
  X
} from 'lucide-react';

interface SidebarProps {
  onCloseMobile?: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ onCloseMobile }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'My Medicines', path: '/medicines', icon: Pill },
    { name: 'Add Medicine', path: '/medicines/new', icon: PlusCircle },
    { name: 'Reminder Logs', path: '/reminders', icon: Bell },
    { name: 'AI Assistant', path: '/ai-assistant', icon: Sparkles },
  ];

  return (
    <aside className="w-60 bg-[#F8F9FB] border-r border-[#EAEAEA] flex flex-col h-screen sticky top-0 select-none">
      {/* Brand Header */}
      <div className="h-14 px-5 border-b border-[#EAEAEA] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-[#0F766E] flex items-center justify-center">
            <span className="text-white font-semibold text-xs tracking-tight">M</span>
          </div>
          <span className="font-semibold text-[15px] text-[#171717] tracking-tight">
            MediAssist
          </span>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="md:hidden p-1.5 rounded-md text-[#737373] hover:text-[#171717] hover:bg-[#EAEAEA]/60 transition-colors"
            aria-label="Close navigation menu"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto" aria-label="Main navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 rounded-md text-[13.5px] font-medium transition-colors ${
                  isActive
                    ? 'bg-white text-[#171717] shadow-[0_1px_2px_rgba(0,0,0,0.04)] border border-[#EAEAEA]'
                    : 'text-[#737373] hover:text-[#171717] hover:bg-[#F5F5F5] border border-transparent'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[#0F766E]' : 'text-[#737373]'
                    }`}
                  />
                  <span>{item.name}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* User Info & Sign Out */}
      <div className="p-3 border-t border-[#EAEAEA]">
        <div className="flex items-center gap-2.5 px-2 py-2 mb-1">
          <div className="w-7 h-7 rounded-full bg-[#EAEAEA] text-[#171717] flex items-center justify-center text-xs font-medium uppercase shrink-0">
            {user?.username?.charAt(0) || 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-medium text-[#171717] truncate">
              {user?.username}
            </p>
            <p className="text-[11px] text-[#737373] truncate">
              {user?.email}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-[13px] font-medium text-[#737373] hover:text-red-600 hover:bg-red-50 transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
