import React, { useMemo } from 'react';
import { Quote, ChevronRight, Zap, Clock } from 'lucide-react';
import { QUICK_TOOLS, RECENT_STUDIES } from '../constants';
import { StudyMode } from '../types';
import { User as FirebaseUser } from 'firebase/auth';

interface DashboardProps {
  isDarkMode: boolean;
  user: FirebaseUser | null;
  onNavigateToBible: () => void;
  onNavigateToVerse: (ref: string) => void;
  onNavigateToStudy: (mode: StudyMode) => void;
  onNavigateToSearch: () => void;
}

import { VERSES_POOL } from '../src/data/verses';

const Dashboard: React.FC<DashboardProps> = ({ isDarkMode, user, onNavigateToBible, onNavigateToVerse, onNavigateToStudy, onNavigateToSearch }) => {

  // Pick a verse based on the day of the year so it's consistent for the day
  const dailyVerse = useMemo(() => {
    const dayOfYear = Math.floor((new Date().getTime() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 1000 / 60 / 60 / 24);
    return VERSES_POOL[dayOfYear % VERSES_POOL.length];
  }, []);

  const handleToolClick = (label: string) => {
    switch (label) {
      case 'Lexicon':
      case 'Dictionary':
        onNavigateToSearch();
        break;
      case 'Doctrinal':
        onNavigateToStudy('doctrinal');
        break;
      case 'Notes':
        // Placeholder or navigate to profile
        break;
    }
  };

  const handleStudyClick = (study: typeof RECENT_STUDIES[0]) => {
    if (study.category === 'Doctrine') {
      onNavigateToStudy('doctrinal');
    } else if (study.category === 'Chapter Study') {
      onNavigateToStudy('chapter');
    } else if (study.category === 'Topical Study') {
      onNavigateToStudy('topical');
    }
  };

  return (
    <div className="px-6 md:px-12 pb-32 max-w-7xl mx-auto space-y-12 mt-10 animate-in fade-in duration-1000 h-full overflow-y-auto custom-scrollbar">
      <section className={`relative overflow-hidden rounded-[2.5rem] border p-8 md:p-12 transition-all group shadow-2xl ${isDarkMode ? 'bg-[#0F172A] border-slate-800' : 'bg-[#F5F5DC] border-[#E5E5E5]'}`}>
        <div className={`absolute top-0 right-0 p-12 opacity-[0.05] transition-all duration-1000 group-hover:rotate-0 ${isDarkMode ? 'text-teal-400 rotate-12' : 'text-[#008080]'}`}><Quote size={280} /></div>
        <div className="relative z-10 space-y-8">
          <div className="flex items-center gap-3">
            <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em] ${isDarkMode ? 'bg-teal-500/10 text-teal-400 border border-teal-500/20' : 'bg-[#D4AF37]/10 text-[#D4AF37] border border-[#D4AF37]/20'}`}>Verse of the Day</span>
            <span className={`text-[10px] font-bold uppercase tracking-widest ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span>
          </div>
          <blockquote className={`font-serif text-3xl md:text-5xl leading-[1.2] tracking-tight max-w-4xl ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>"{dailyVerse.text}"</blockquote>
          <div className={`flex flex-col md:flex-row md:items-center justify-between gap-6 pt-8 border-t ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
            <div className="flex items-center gap-4">
              <h3 className={`text-2xl font-serif font-bold ${isDarkMode ? 'text-teal-400' : 'text-[#008080]'}`}>{dailyVerse.reference}</h3>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${isDarkMode ? 'bg-slate-800 text-slate-400' : 'bg-white/50 text-slate-500'}`}>{dailyVerse.version}</span>
            </div>
            <button className={`flex items-center gap-2 px-6 py-3 rounded-full bg-teal-500 text-slate-900 text-sm font-bold shadow-lg shadow-teal-500/20 hover:scale-105 transition-transform`} onClick={() => onNavigateToVerse(dailyVerse.reference)}>Open Reader <ChevronRight size={18} /></button>
          </div>
        </div>
      </section>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        {QUICK_TOOLS.map((t, i) => (
          <button key={i} onClick={() => handleToolClick(t.label)} className={`p-6 rounded-[2rem] border ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'} flex flex-col items-center justify-center gap-3 transition-transform hover:-translate-y-1 shadow-sm`}>
            <div className={`p-4 rounded-2xl ${t.color}`}>{t.icon}</div>
            <span className="text-[10px] font-black uppercase tracking-widest opacity-60">{t.label}</span>
          </button>
        ))}
      </div>

      {user && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-12 space-y-10">
            <h2 className={`text-xs font-black uppercase tracking-[0.3em] ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>Active Foundations</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pb-20">
              {RECENT_STUDIES.map((study, idx) => (
                <div key={idx} onClick={() => handleStudyClick(study)} className={`p-8 rounded-3xl border transition-all cursor-pointer group shadow-lg ${isDarkMode ? 'bg-[#0F172A] border-slate-800 hover:border-teal-500/30' : 'bg-white border-slate-100 hover:border-[#008080]/30'}`}>
                  <div className="flex justify-between items-start mb-6">
                    <div className={`w-12 h-12 rounded-2xl bg-teal-500/10 text-teal-400 flex items-center justify-center transition-all ${isDarkMode ? 'bg-teal-500/10 text-teal-400' : 'bg-teal-50 text-[#008080]'}`}><Zap size={24} /></div>
                    <span className={`text-[10px] font-bold opacity-30 italic text-slate-400`}><Clock size={10} /> {study.lastSeen}</span>
                  </div>
                  <h3 className={`text-xl font-bold mb-1 ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>{study.title}</h3>
                  <p className="text-[10px] font-black uppercase tracking-widest text-amber-500 mb-6">{study.category}</p>
                  <div className={`h-1.5 w-full bg-slate-800 rounded-full overflow-hidden`}><div className="h-full bg-teal-500 transition-all duration-1000" style={{ width: `${study.progress}%` }}></div></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;