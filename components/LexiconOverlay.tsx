import React from 'react';
import { X, Book, ExternalLink } from 'lucide-react';
import { StrongsData } from '../types';

interface LexiconOverlayProps {
  isDarkMode: boolean;
  onClose: () => void;
  data: StrongsData;
  onNavigate: (ref: string) => void;
}

const LexiconOverlay: React.FC<LexiconOverlayProps> = ({ isDarkMode, onClose, data, onNavigate }) => {
  return (
    <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center p-0 md:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className={`w-full max-w-2xl rounded-t-[2rem] md:rounded-[2rem] p-6 md:p-8 shadow-2xl animate-in slide-in-from-bottom-10 duration-500 
        ${isDarkMode ? 'bg-[#0F172A] border-t md:border border-slate-800' : 'bg-white border-t md:border border-slate-200'}`}>

        <div className="flex justify-between items-start mb-6">
          <div>
            <div className="flex items-center gap-2 mb-4 opacity-80">
              {data.strongsNumber && (
                <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-500 text-[10px] font-black uppercase tracking-widest">
                  {data.strongsNumber}
                </span>
              )}
            </div>

            <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 items-baseline">
              <span className={`text-xs font-black uppercase tracking-widest ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                {data.strongsNumber?.startsWith('H') ? 'Hebrew' : 'Greek'}:
              </span>
              <span
                lang={data.strongsNumber?.startsWith('H') ? 'he' : 'grc'}
                className={`text-3xl font-bold font-serif leading-none ${isDarkMode ? 'text-teal-400' : 'text-[#008080]'}`}
                style={{ fontFamily: data.strongsNumber?.startsWith('H') ? '"Times New Roman", Times, serif' : 'inherit' }}
              >
                {data.word || (data.strongsNumber ? '---' : '')}
              </span>

              <span className={`text-xs font-black uppercase tracking-widest ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                Transliteration:
              </span>
              <span className={`text-lg font-medium italic ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                {data.transliteration || 'N/A'}
              </span>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-black/5 text-slate-400">
            <X size={24} />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-6">
            <section>
              <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-teal-500 mb-2">Description</h4>
              <p className={`text-sm leading-relaxed ${isDarkMode ? 'opacity-80' : 'text-slate-700'}`}>
                <span className="italic opacity-70 block mb-2">{data.origin}</span>
                {data.definition}
              </p>
            </section>
            <section>
              <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-teal-500 mb-2">KJV Usage</h4>
              <p className={`text-sm leading-relaxed ${isDarkMode ? 'opacity-80' : 'text-slate-700'}`}>{data.usage}</p>
            </section>
          </div>
          <div className="space-y-6">
            {data.crossReferences && data.crossReferences.length > 0 && (
              <section className={`p-4 rounded-2xl ${isDarkMode ? 'bg-slate-900/50' : 'bg-[#F5F5DC]'}`}>
                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-500 mb-3 flex items-center gap-2"><Book size={12} /> Cross References</h4>
                <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar">
                  {data.crossReferences.map((ref, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        onNavigate(ref);
                        onClose();
                      }}
                      className="w-full flex items-center justify-between text-xs font-bold p-2 rounded-lg hover:bg-teal-500/10 hover:text-teal-500 transition-all text-left"
                    >
                      {ref} <ExternalLink size={12} />
                    </button>
                  ))}
                </div>
              </section>
            )}
            <section>
              <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 mb-2">Pronunciation</h4>
              <div className={`px-4 py-2 rounded-xl text-xs font-mono ${isDarkMode ? 'bg-black/20 text-slate-400' : 'bg-slate-100 text-slate-600'}`}>
                {data.pronunciation}
              </div>
            </section>

            {/* Origin merged into Description */}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LexiconOverlay;