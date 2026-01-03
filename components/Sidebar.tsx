import React from 'react';
import {
  Sparkles,
  Home,
  BookOpen,
  GraduationCap,
  Search,
  User,
  Settings as SettingsIcon,
  Sun,
  Moon,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react';
import { TabId } from '../types';

interface NavBtnProps {
  id: TabId;
  icon: React.ReactNode;
  label: string;
  activeTab: TabId;
  onSelect: (id: TabId) => void;
  isSidebarOpen: boolean;
}

const NavBtn: React.FC<NavBtnProps> = ({ id, icon, label, activeTab, onSelect, isSidebarOpen }) => {
  const isActive = activeTab === id;
  return (
    <button onClick={() => onSelect(id)} className={`w-full flex items-center gap-4 p-4 rounded-2xl transition-all duration-200 group relative ${isActive ? 'bg-teal-500/10 text-teal-400 border border-teal-500/20 shadow-inner' : 'text-slate-500 hover:text-slate-200 hover:bg-slate-800/40'}`}>
      {icon}
      {isSidebarOpen && <span className="text-sm font-bold tracking-tight whitespace-nowrap overflow-hidden animate-in fade-in duration-300">{label}</span>}
    </button>
  );
};

interface SidebarProps {
  activeTab: TabId;
  onSelect: (id: TabId) => void;
  isDarkMode: boolean;
  isSidebarOpen: boolean;
  onToggleTheme: () => void;
  onToggleSidebar: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab, onSelect, isDarkMode, isSidebarOpen, onToggleTheme, onToggleSidebar }) => {
  return (
    <aside className={`hidden md:flex flex-col h-screen sticky top-0 border-r transition-all duration-500 ease-in-out z-50 ${isSidebarOpen ? 'w-72' : 'w-28'} 
      ${isDarkMode ? 'bg-[#020617] border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>

      <div className={`flex items-center p-8 ${isSidebarOpen ? 'justify-between' : 'justify-center flex-col gap-6'}`}>
        <div className="flex items-center gap-4">
          <div className={`w-10 h-10 rounded-xl overflow-hidden shadow-lg shrink-0`}>
            <img src="/logo.png" alt="Logo" className="w-full h-full object-cover" />
          </div>
          {isSidebarOpen && (
            <div className="animate-in fade-in slide-in-from-left-2 duration-300 overflow-hidden whitespace-nowrap">
              <h1 className={`text-xl font-serif font-bold tracking-tight ${isDarkMode ? 'text-slate-100' : 'text-[#006D6D]'}`}>The Pillar</h1>
              <p className={`text-[10px] uppercase tracking-widest font-bold ${isDarkMode ? 'opacity-40' : 'text-slate-400'}`}>Engage the Word</p>
            </div>
          )}
        </div>

        <button
          onClick={onToggleSidebar}
          className={`p-2 rounded-lg transition-colors ${isDarkMode ? 'text-slate-500 hover:text-slate-200 hover:bg-slate-800' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'}`}
        >
          {isSidebarOpen ? <PanelLeftClose size={20} /> : <PanelLeftOpen size={20} />}
        </button>
      </div>

      <nav className="flex-1 px-4 space-y-1.5 mt-2">
        <NavBtn id="home" icon={<Home size={22} />} label="Dashboard" activeTab={activeTab} onSelect={onSelect} isSidebarOpen={isSidebarOpen} />
        <NavBtn id="bible" icon={<BookOpen size={22} />} label="Scriptures" activeTab={activeTab} onSelect={onSelect} isSidebarOpen={isSidebarOpen} />
        <NavBtn id="study" icon={<GraduationCap size={22} />} label="Study Plans" activeTab={activeTab} onSelect={onSelect} isSidebarOpen={isSidebarOpen} />
        <NavBtn id="ai" icon={<Sparkles size={22} />} label="AI Assistant" activeTab={activeTab} onSelect={onSelect} isSidebarOpen={isSidebarOpen} />
        <NavBtn id="search" icon={<Search size={22} />} label="Global Search" activeTab={activeTab} onSelect={onSelect} isSidebarOpen={isSidebarOpen} />
        <NavBtn id="profile" icon={<User size={22} />} label="My Profile" activeTab={activeTab} onSelect={onSelect} isSidebarOpen={isSidebarOpen} />
        <NavBtn id="settings" icon={<SettingsIcon size={22} />} label="Settings" activeTab={activeTab} onSelect={onSelect} isSidebarOpen={isSidebarOpen} />
      </nav>

      <div className="p-6">
        <button onClick={onToggleTheme} className={`w-full flex items-center gap-4 p-4 rounded-2xl hover:bg-slate-800/40 transition-all ${isDarkMode ? 'text-slate-300' : 'text-slate-600'} ${!isSidebarOpen && 'justify-center'}`}>
          {isDarkMode ? <Sun size={20} className="text-amber-400 shrink-0" /> : <Moon size={20} className="text-slate-500 shrink-0" />}
          {isSidebarOpen && <span className="text-sm font-semibold whitespace-nowrap animate-in fade-in">{isDarkMode ? 'Light Focus' : 'Midnight'}</span>}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;