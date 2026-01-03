import React from 'react';
import { Type, Smartphone, Languages, Bell, Database, ChevronDown, Sparkles } from 'lucide-react';

interface SettingsViewProps {
   isDarkMode: boolean;
   fontSize: number;
   setFontSize: (size: number) => void;
   onToggleTheme: () => void;
   onEnableNotifications: () => void;
   isNotificationsEnabled: boolean;
   apiKey?: string;
   onSetApiKey?: (key: string) => void;
   aiModel?: string;
   onSetAiModel?: (model: string) => void;
}

const SettingsView: React.FC<SettingsViewProps> = ({ isDarkMode, fontSize, setFontSize, onToggleTheme, onEnableNotifications, isNotificationsEnabled, apiKey, onSetApiKey, aiModel, onSetAiModel }) => {
   return (
      <div className="px-8 pb-32 max-w-4xl mx-auto space-y-12 mt-10 animate-in fade-in duration-700 h-full overflow-y-auto custom-scrollbar">
         <section className="space-y-6">
            <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 flex items-center gap-2 px-2">
               <Type size={14} /> Reading Environment
            </h3>
            <div className={`p-8 rounded-[3rem] border space-y-8 shadow-xl ${isDarkMode ? 'bg-[#0F172A] border-slate-800' : 'bg-[#F5F5DC] border-slate-200'}`}>
               <div className="flex items-center justify-between">
                  <div>
                     <p className={`font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Font Scaling</p>
                     <p className="text-xs opacity-50 font-medium">Adjust the primary scripture text size.</p>
                  </div>
                  <div className={`flex items-center gap-4 rounded-2xl p-1 ${isDarkMode ? 'bg-black/20' : 'bg-black/5'}`}>
                     <button onClick={() => setFontSize(fontSize - 1)} className="p-3 hover:text-teal-500 transition-colors"><ChevronDown size={22} /></button>
                     <span className={`text-lg font-black w-10 text-center ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{fontSize}</span>
                     <button onClick={() => setFontSize(fontSize + 1)} className="p-3 hover:text-teal-500 transition-colors rotate-180"><ChevronDown size={22} /></button>
                  </div>
               </div>
               <div className={`h-[1px] w-full ${isDarkMode ? 'bg-white/5' : 'bg-black/5'}`} />
               <div className="flex items-center justify-between">
                  <div>
                     <p className={`font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Midnight Mode</p>
                     <p className="text-xs opacity-50 font-medium">Switch between high-contrast light and deep focus dark themes.</p>
                  </div>
                  <button onClick={onToggleTheme} className={`w-14 h-7 rounded-full transition-all relative ${isDarkMode ? 'bg-teal-500' : 'bg-slate-300'}`}>
                     <div className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow-md transition-all ${isDarkMode ? 'left-8' : 'left-1'}`} />
                  </button>
               </div>
            </div>
         </section>

         <section className="space-y-6">
            <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 flex items-center gap-2 px-2">
               <Sparkles size={14} /> AI Configuration
            </h3>
            <div className={`p-8 rounded-[3rem] border space-y-4 ${isDarkMode ? 'bg-[#0F172A] border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
               <div>
                  <p className={`font-bold mb-2 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Gemini API Key</p>
                  <input
                     type="password"
                     placeholder="Enter your Gemini API Key..."
                     value={apiKey || ''}
                     onChange={(e) => onSetApiKey && onSetApiKey(e.target.value)}
                     className={`w-full p-4 rounded-xl border outline-none font-mono text-xs mb-4 ${isDarkMode ? 'bg-black/20 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                  />

                  <p className={`font-bold mb-2 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Model Name</p>
                  <input
                     type="text"
                     placeholder="e.g. gemini-2.5-flash"
                     value={aiModel || 'gemini-2.5-flash'}
                     onChange={(e) => onSetAiModel && onSetAiModel(e.target.value)}
                     className={`w-full p-4 rounded-xl border outline-none font-mono text-xs ${isDarkMode ? 'bg-black/20 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                  />
                  <p className="text-[10px] mt-2 opacity-50">Default: gemini-2.5-flash. If you experience 404 errors, try 'gemini-pro'.</p>
               </div>
            </div>
         </section>

         <section className="space-y-6">
            <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 flex items-center gap-2 px-2">
               <Smartphone size={14} /> App Preferences
            </h3>
            <div className={`p-8 rounded-[3rem] border space-y-4 ${isDarkMode ? 'bg-[#0F172A] border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
               {[
                  { label: 'Primary Translation', value: 'NKJV', icon: <Languages size={18} />, action: () => { } },
                  {
                     label: 'Push Notifications',
                     value: isNotificationsEnabled ? 'Enabled' : 'Enable',
                     icon: <Bell size={18} />,
                     action: isNotificationsEnabled ? () => { } : onEnableNotifications,
                     statusColor: isNotificationsEnabled ? 'text-teal-500 bg-teal-500/10' : 'text-slate-500 bg-slate-500/10'
                  },
                  { label: 'Offline Database', value: 'Enabled', icon: <Database size={18} />, action: () => { } }
               ].map(setting => (
                  <button key={setting.label} onClick={setting.action} disabled={setting.value === 'Enabled' && setting.label === 'Push Notifications'} className={`w-full flex items-center justify-between p-4 rounded-2xl hover:bg-black/5 transition-all text-left disabled:opacity-70 disabled:cursor-default`}>
                     <div className="flex items-center gap-4">
                        <div className="text-teal-500">{setting.icon}</div>
                        <span className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>{setting.label}</span>
                     </div>
                     <span className={`text-[10px] font-black px-3 py-1 rounded-lg ${'statusColor' in setting ? setting.statusColor : 'bg-teal-500/10 text-teal-500'}`}>{setting.value}</span>
                  </button>
               ))}
            </div>
         </section>
      </div>
   );
};

export default SettingsView;