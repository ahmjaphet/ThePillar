import React, { useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import { searchDictionaries, searchStrongs, searchVerses, searchHistory } from '../src/utils/bible';

interface SearchViewProps {
  isDarkMode: boolean;
}

interface SearchItem {
  type: string;
  ref?: string;
  word?: string;
  name?: string;
  era?: string;
  text?: string;
  definition?: string;
  description?: string;
  strongsNumber?: string;
}

const SearchView: React.FC<SearchViewProps> = ({ isDarkMode }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [results, setResults] = useState<SearchItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (!searchQuery || searchQuery.length < 3) {
        setResults([]);
        return;
      }

      setLoading(true);
      const allResults: SearchItem[] = [];

      // 1. Search Scriptures
      if (activeFilter === 'all' || activeFilter === 'scripture') {
        const verses = searchVerses(searchQuery);
        verses.forEach(v => {
          allResults.push({
            type: 'scripture',
            ref: `${v.book_name} ${v.chapter}:${v.verse}`,
            text: v.text
          });
        });
      }

      // 2. Search Strongs (Lexicon)
      if (activeFilter === 'all' || activeFilter === 'lexicon') {
        const strongs = searchStrongs(searchQuery);
        strongs.forEach(s => {
          allResults.push({
            type: 'lexicon',
            word: s.lemma,
            strongsNumber: s.id,
            definition: s.definition
          });
        });
      }

      // 3. Search Dictionaries
      if (activeFilter === 'all' || activeFilter === 'dictionary') {
        const dicts = searchDictionaries(searchQuery);
        dicts.forEach(d => {
          allResults.push({
            type: 'dictionary',
            word: d.word,
            definition: d.definition,
            description: `From ${d.dictionary_id}`
          });
        });
      }

      // 4. Search History
      if (activeFilter === 'all' || activeFilter === 'history') {
        const history = searchHistory(searchQuery);
        history.forEach(h => {
          allResults.push({
            type: 'history',
            name: h.event_name,
            era: `AH ${h.event_year_ah} (${h.bce_year} BCE)`,
            description: h.description,
            ref: h.refs
          });
        });
      }

      setResults(allResults);
      setLoading(false);
    }, 500); // Debounce 500ms

    return () => clearTimeout(timer);
  }, [searchQuery, activeFilter]);

  // Helper to highlight text
  const HighlightMatch = ({ text, query }: { text?: string, query: string }) => {
    if (!text) return null;
    // Clean XML-like tags first
    const cleanText = text.replace(/<[^>]*>/g, '');

    if (!query || query.length < 2) return <>{cleanText}</>;

    const parts = cleanText.split(new RegExp(`(${query})`, 'gi'));
    return (
      <>
        {parts.map((part, i) =>
          part.toLowerCase() === query.toLowerCase() ? (
            <span key={i} className={`bg-teal-500/20 text-teal-600 font-bold px-0.5 rounded ${isDarkMode ? 'text-teal-400' : ''}`}>
              {part}
            </span>
          ) : (
            <span key={i}>{part}</span>
          )
        )}
      </>
    );
  };

  return (
    <div className="px-8 pb-32 max-w-5xl mx-auto space-y-10 mt-10 animate-in fade-in duration-700 h-full overflow-y-auto custom-scrollbar">
      <div className="relative group">
        <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-teal-500" size={24} />
        <input autoFocus type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search scriptures, Strong's, dictionaries, or history..."
          className={`w-full border rounded-[2.5rem] py-6 pl-16 pr-8 text-xl font-serif focus:outline-none transition-all shadow-2xl
            ${isDarkMode ? 'bg-slate-900 border-slate-800 text-white focus:border-teal-500/50' : 'bg-white border-slate-200 text-slate-900'}`} />
        {loading && <div className="absolute right-6 top-1/2 -translate-y-1/2 w-5 h-5 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />}
      </div>

      <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
        {['all', 'scripture', 'lexicon', 'dictionary', 'history'].map(f => (
          <button key={f} onClick={() => setActiveFilter(f)}
            className={`px-5 py-2 rounded-full text-[10px] font-black uppercase tracking-widest transition-all
              ${activeFilter === f ? 'bg-teal-500 text-slate-900 shadow-lg' : (isDarkMode ? 'bg-slate-800 text-slate-500' : 'bg-black/5 text-slate-500')} hover:text-teal-400`}>
            {f}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4">
        {results.length > 0 ? (
          results.map((res, i) => (
            <div key={i} className={`p-6 rounded-2xl border ${isDarkMode ? 'bg-[#0F172A] border-slate-800 hover:border-teal-500/30' : 'bg-white border-slate-200 hover:shadow-lg'} transition-all cursor-pointer group shadow-sm`}>
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 rounded-lg bg-teal-500/10 text-teal-500"><Search size={14} /></div>
                <span className="text-[10px] font-black uppercase text-teal-500 tracking-tighter">{res.type}</span>
                <h3 className={`font-bold text-lg flex items-center gap-2 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                  <HighlightMatch text={res.ref || res.word || res.name} query={searchQuery} />
                  {res.strongsNumber && <span className="text-xs opacity-50 ml-2">{res.strongsNumber}</span>}
                  {res.era && <span className="text-sm opacity-50 ml-2 font-mono">({res.era})</span>}
                </h3>
                {res.ref && res.type === 'history' && <span className="ml-auto text-xs opacity-50">{res.ref}</span>}
              </div>
              <p className={`text-sm opacity-50 italic line-clamp-3 ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                <HighlightMatch text={res.text || res.definition || res.description} query={searchQuery} />
              </p>
            </div>
          ))
        ) : (
          searchQuery.length >= 3 && !loading && (
            <div className="text-center opacity-50 italic">No results found.</div>
          )
        )}
      </div>
    </div>
  );
};

export default SearchView;