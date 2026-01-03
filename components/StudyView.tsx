import React, { useState, useMemo, useEffect } from 'react';
import { ArrowLeft, Info, Zap, ChevronRight, Book, BookOpen, Search, X, Loader2, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';
import { getChapterDataAsync, parseReference } from '../src/utils/bible';
import { StudyMode } from '../types';

// Interfaces for the JSON data structures
interface DoctrinalPlan {
  id: number;
  doctrine: string;
  summary: string;
  discussion: string;
  key_points: {
    point: string;
    scriptures: string[];
  }[];
  sections: {
    heading: string;
    scriptures: string[];
  }[];
}

interface ChapterPlan {
  book_name: string;
  book_id: string;
  chapters: {
    chapter: number;
    summary: string;
    key_verses: string[];
    key_passage: string;
  }[];
}

interface TopicData {
  verse: string;
  score: string;
}

interface StudyViewProps {
  isDarkMode: boolean;
  onShowLexicon: () => void;
  onNavigateToVerse: (ref: string) => void;
  requestedMode?: StudyMode;
}

const StudyView: React.FC<StudyViewProps> = ({ isDarkMode, onShowLexicon, onNavigateToVerse, requestedMode }) => {
  const [studyMode, setStudyMode] = useState<StudyMode>(requestedMode || 'doctrinal');
  const [selectedDoctrine, setSelectedDoctrine] = useState<DoctrinalPlan | null>(null);
  const [selectedBook, setSelectedBook] = useState<ChapterPlan | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<{ name: string; verses: TopicData[] } | null>(null);

  // Data State
  const [doctrines, setDoctrines] = useState<DoctrinalPlan[]>([]);
  const [books, setBooks] = useState<ChapterPlan[]>([]);
  const [topics, setTopics] = useState<Record<string, TopicData[]>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (requestedMode) {
      setStudyMode(requestedMode);
    }
  }, [requestedMode]);

  const [expandedRefs, setExpandedRefs] = useState<Set<string>>(new Set());
  const [verseTexts, setVerseTexts] = useState<Record<string, string>>({});
  const [loadingRefs, setLoadingRefs] = useState<Set<string>>(new Set());

  const handleToggleVerse = async (ref: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const newSet = new Set(expandedRefs);
    if (newSet.has(ref)) {
      newSet.delete(ref);
    } else {
      newSet.add(ref);
      if (!verseTexts[ref]) {
        // Fetch text
        const parsed = parseReference(ref);
        if (parsed) {
          setLoadingRefs(prev => new Set(prev).add(ref));
          try {
            // Fetch NKJV and KJV
            const data = await getChapterDataAsync(parsed.book, parsed.chapter, ['NKJV', 'KJV']);
            const verseMatch = data.find(v => v.v === parsed.verse);

            let text = "Text unavailable.";
            if (verseMatch) {
              if (verseMatch.translations['NKJV']) {
                text = verseMatch.translations['NKJV'];
              } else if (verseMatch.translations['KJV']) {
                text = verseMatch.translations['KJV'];
              }
            }

            // Clean tags (strip XML/HTML)
            text = text.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

            setVerseTexts(prev => ({ ...prev, [ref]: text }));
          } catch (err) {
            console.error(err);
            setVerseTexts(prev => ({ ...prev, [ref]: "Error loading text." }));
          } finally {
            setLoadingRefs(prev => {
              const next = new Set(prev);
              next.delete(ref);
              return next;
            });
          }
        }
      }
    }
    setExpandedRefs(newSet);
  };

  const [searchQuery, setSearchQuery] = useState('');

  // Fetch Data on Mount
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [docRes, chapRes, topRes] = await Promise.all([
          fetch('/plans/doctrinal_study_plan.json'),
          fetch('/plans/chapter_study_plan.json'),
          fetch('/plans/topics.json')
        ]);

        if (!docRes.ok || !chapRes.ok || !topRes.ok) {
          throw new Error('Failed to load study plans. Please ensure they are in the public/plans folder.');
        }

        const docData = await docRes.json();
        const chapData = await chapRes.json();
        const topData = await topRes.json();

        setDoctrines(docData as DoctrinalPlan[]);
        setBooks(chapData as ChapterPlan[]);
        setTopics(topData as Record<string, TopicData[]>);

      } catch (err) {
        console.error("Failed to load study data:", err);
        setError("Could not load study plans. Ensure 'public/plans' contains the necessary JSON files.");
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);


  // Filter Logic
  const filteredResults = useMemo(() => {
    if (!searchQuery) return { doctrines: [], books: [], topics: [] };
    const q = searchQuery.toLowerCase();

    return {
      doctrines: doctrines.filter(d =>
        d.doctrine.toLowerCase().includes(q) ||
        d.summary.toLowerCase().includes(q)
      ),
      books: books.filter(b =>
        b.book_name.toLowerCase().includes(q)
      ),
      topics: Object.entries(topics)
        .filter(([key]) => key !== 'Topic' && key.toLowerCase().includes(q))
    };
  }, [searchQuery, doctrines, books, topics]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center animate-in fade-in">
        <Loader2 className={`w-10 h-10 animate-spin mb-4 ${isDarkMode ? 'text-teal-400' : 'text-[#008080]'}`} />
        <p className="opacity-50">Loading Study Plans...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center animate-in fade-in">
        <p className="text-red-500 mb-4">{error}</p>
        <button onClick={() => window.location.reload()} className="px-4 py-2 bg-slate-200 dark:bg-slate-800 rounded-lg">Retry</button>
      </div>
    );
  }

  // DOCTRINAL DETAIL VIEW
  if (selectedDoctrine) {
    return (
      <div className={`flex flex-col h-full animate-in slide-in-from-right-10 duration-500 overflow-y-auto px-8 pb-32 custom-scrollbar ${isDarkMode ? '' : 'bg-[#FFFFF0]'}`}>
        <header className="py-10 flex items-center gap-6">
          <button onClick={() => setSelectedDoctrine(null)} className="p-3 rounded-full bg-black/5 hover:bg-teal-500/20 text-teal-500 transition-all">
            <ArrowLeft size={24} />
          </button>
          <h2 className={`text-3xl md:text-4xl font-serif font-black tracking-tight ${isDarkMode ? 'text-teal-400' : 'text-[#008080]'}`}>
            {selectedDoctrine.doctrine}
          </h2>
        </header>

        <section className={`p-8 rounded-[2rem] border ${isDarkMode ? 'border-slate-800 bg-[#0F172A]' : 'border-slate-200 bg-[#F5F5DC] shadow-sm'} mb-12`}>
          <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 mb-6 flex items-center gap-2">
            <Info size={14} /> Discussion
          </h3>
          <p className={`font-serif text-lg md:text-xl leading-relaxed ${isDarkMode ? 'opacity-90' : 'text-slate-800'}`}>
            {selectedDoctrine.discussion}
          </p>
        </section>

        {selectedDoctrine.key_points && selectedDoctrine.key_points.length > 0 && (
          <section className="mb-12">
            <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 mb-6 flex items-center gap-2">
              <Zap size={14} /> Key Takeaways
            </h3>
            <div className={`p-8 rounded-[2rem] border ${isDarkMode ? 'border-slate-800 bg-[#0F172A]' : 'border-slate-200 bg-white shadow-sm'}`}>
              <ul className="space-y-6">
                {selectedDoctrine.key_points.map((item, i) => (
                  <li key={i} className="flex flex-col gap-3">
                    <div className="flex gap-4 items-start">
                      <span className={`mt-2 w-1.5 h-1.5 rounded-full flex-shrink-0 ${isDarkMode ? 'bg-teal-500' : 'bg-[#008080]'}`} />
                      <span className={`font-serif text-lg leading-relaxed ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>{item.point}</span>
                    </div>
                    {item.scriptures && item.scriptures.length > 0 && (
                      <div className="pl-6 flex flex-wrap gap-2">
                        {item.scriptures.map((ref, j) => (
                          <button key={j} onClick={() => onNavigateToVerse(ref)} className={`text-[10px] font-black uppercase px-2 py-1 rounded-lg border transition-all hover:scale-105 active:scale-95 flex items-center gap-1 ${isDarkMode ? 'bg-black/20 border-slate-700 text-teal-400 hover:bg-teal-500/10' : 'bg-slate-50 border-slate-200 text-[#008080] hover:bg-teal-50'}`}>
                            <Book size={10} /> {ref}
                          </button>
                        ))}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        <div className="space-y-6">
          <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 px-2">Scriptural Basis</h3>
          {selectedDoctrine.sections.map((section, idx) => (
            <div key={idx} className={`p-6 rounded-2xl border ${isDarkMode ? 'border-slate-800 bg-[#1E293B]/50' : 'border-slate-200 bg-white shadow-sm'}`}>
              <div className="flex justify-between items-center mb-4">
                <span className="px-3 py-1 rounded-lg bg-teal-500/10 text-teal-500 text-[10px] font-black uppercase">
                  {section.heading}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {section.scriptures.map((ref, i) => (
                  <button key={i} onClick={() => onNavigateToVerse(ref)} className={`font-serif font-bold text-md px-3 py-1.5 rounded-lg border transition-all hover:scale-105 active:scale-95 ${isDarkMode ? 'bg-black/20 border-slate-700 text-teal-400 hover:bg-teal-500/10' : 'bg-slate-50 border-slate-200 text-[#008080] hover:bg-teal-50'}`}>
                    {ref}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // CHAPTER PLAN DETAIL VIEW (Book Selected)
  if (selectedBook) {
    return (
      <div className={`flex flex-col h-full animate-in slide-in-from-right-10 duration-500 overflow-y-auto px-8 pb-32 custom-scrollbar ${isDarkMode ? '' : 'bg-[#FFFFF0]'}`}>
        <header className="py-10 flex items-center gap-6">
          <button onClick={() => setSelectedBook(null)} className="p-3 rounded-full bg-black/5 hover:bg-teal-500/20 text-teal-500 transition-all">
            <ArrowLeft size={24} />
          </button>
          <h2 className={`text-4xl font-serif font-black tracking-tight ${isDarkMode ? 'text-teal-400' : 'text-[#008080]'}`}>
            {selectedBook.book_name}
          </h2>
        </header>

        <div className="space-y-8">
          {selectedBook.chapters.map((chap) => (
            <div key={chap.chapter} className={`p-6 rounded-[2rem] border ${isDarkMode ? 'border-slate-800 bg-[#0F172A]' : 'border-slate-200 bg-white shadow-sm'}`}>
              <div className="flex items-center gap-4 mb-4">
                <div className="w-10 h-10 rounded-full bg-teal-500/10 text-teal-500 flex items-center justify-center font-black">
                  {chap.chapter}
                </div>
                <h3 className={`text-xl font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Chapter Summary</h3>
              </div>
              <div className={`font-serif text-lg leading-relaxed mb-6 ${isDarkMode ? 'opacity-80' : 'text-slate-700'}`}>
                {(() => {
                  const formatSummary = (text: string) => {
                    if (!text) return null;
                    // Helper to convert Roman to Int
                    const romanToInt = (s: string) => {
                      const map: Record<string, number> = { i: 1, v: 5, x: 10, l: 50, c: 100 };
                      let num = 0, pre = 0;
                      for (const char of s.toLowerCase().split('').reverse()) {
                        const curr = map[char] || 0;
                        if (curr >= pre) num += curr;
                        else num -= curr;
                        pre = curr;
                      }
                      return num || s; // Fallback
                    };

                    // Normalize references: "1 Tim. i. 4" -> "1 Tim. 1:4"
                    // Look for Roman Numeral followed by dot, space, and digit
                    text = text.replace(/\b([ivxlcIVXLC]+)\.\s+(\d+)/g, (match, roman, verse) => {
                      return `${romanToInt(roman)}:${verse}`;
                    });

                    // Split by Roman numerals (I. II.), Numbers (1. 2.), Parens ((1.))
                    // Use negative lookbehind to avoid splitting on verse refs "ver. 1, 2." or "Chapter 1."
                    const parts = text.split(/(?=\b[IVX]+\.\s)|(?=(?<!(?:Chapter|ver|v|vs|verse)\.?\s?)(?<!(?:,|:|-) ?)\b\d+\.\s)|(?=\(\d+\.\)\s)/g);

                    return parts.map((part, i) => {
                      const trimmed = part.trim();
                      if (!trimmed) return null;

                      let className = "mb-2";
                      let content = trimmed;

                      // Identify type
                      if (/^[IVX]+\.\s/.test(trimmed)) {
                        className += " ml-4 font-semibold mt-4 block";
                      } else if (/^\d+\.\s/.test(trimmed)) {
                        className += " ml-8 block";
                      } else if (/^\(\d+\.\)\s/.test(trimmed)) {
                        className += " ml-12 block italic";
                      } else {
                        // Introduction text
                        className += " block mb-4";
                      }

                      return <span key={i} className={className}>{content}</span>;
                    });
                  };
                  return formatSummary(chap.summary);
                })()}
              </div>

              {chap.key_verses && chap.key_verses.length > 0 && (
                <div className={`mt-4 p-4 rounded-xl ${isDarkMode ? 'bg-black/20' : 'bg-slate-50'}`}>
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-3">Key Verses</h4>
                  <div className="space-y-2">
                    {chap.key_verses.map((v, i) => (
                      <button key={i} onClick={() => onNavigateToVerse(v)} className={`block font-serif text-sm hover:underline text-left ${isDarkMode ? 'text-teal-400' : 'text-[#008080]'}`}>{v}</button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // TOPICAL DETAIL VIEW
  if (selectedTopic) {
    return (
      <div className={`flex flex-col h-full animate-in slide-in-from-right-10 duration-500 overflow-y-auto px-8 pb-32 custom-scrollbar ${isDarkMode ? '' : 'bg-[#FFFFF0]'}`}>
        <header className="py-10 flex items-center gap-6">
          <button onClick={() => setSelectedTopic(null)} className="p-3 rounded-full bg-black/5 hover:bg-teal-500/20 text-teal-500 transition-all">
            <ArrowLeft size={24} />
          </button>
          <div className="flex flex-col">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Topic</span>
            <h2 className={`text-3xl font-serif font-black tracking-tight capitalize ${isDarkMode ? 'text-teal-400' : 'text-[#008080]'}`}>
              {selectedTopic.name}
            </h2>
          </div>
        </header>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {selectedTopic.verses.map((item, i) => {
            const isExpanded = expandedRefs.has(item.verse);
            return (
              <div key={i} className={`rounded-xl border transition-all ${isDarkMode ? 'bg-[#0F172A] border-slate-800' : 'bg-white border-slate-100 shadow-sm'}`}>
                <div
                  onClick={(e) => handleToggleVerse(item.verse, e)}
                  className="p-4 cursor-pointer flex items-center justify-between group"
                >
                  <div className="flex-1">
                    <div className={`font-serif font-bold text-lg mb-2 flex items-center gap-2 ${isDarkMode ? 'text-slate-200 group-hover:text-teal-400' : 'text-slate-800 group-hover:text-[#008080]'}`}>
                      {item.verse}
                      {isExpanded ? <ChevronUp size={16} className="opacity-50" /> : <ChevronDown size={16} className="opacity-50" />}
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-800 h-1 rounded-full overflow-hidden max-w-[100px]">
                      <div className="bg-teal-500 h-full" style={{ width: `${Math.min(parseInt(item.score || '0') * 10, 100)}%` }}></div>
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <div className={`px-4 pb-4 animate-in slide-in-from-top-2 duration-200`}>
                    <div className={`p-4 rounded-lg text-sm font-serif leading-relaxed mb-3 ${isDarkMode ? 'bg-black/20 text-slate-300' : 'bg-slate-50 text-slate-700'}`}>
                      {loadingRefs.has(item.verse) ? (
                        <div className="flex items-center gap-2 opacity-50"><Loader2 size={14} className="animate-spin" /> Loading scripture...</div>
                      ) : (
                        verseTexts[item.verse] || "Text unavailable."
                      )}
                    </div>

                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className={`px-8 pb-32 max-w-7xl mx-auto space-y-4 mt-10 animate-in fade-in duration-700 h-full overflow-y-auto custom-scrollbar`}>
      <h2 className="text-xs font-black uppercase tracking-[0.3em] text-slate-500">Research Hub</h2>
      <h1 className={`text-4xl font-serif font-black mb-8 tracking-tight ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>Structured Learning</h1>

      {/* SEARCH BAR */}
      <div className="mb-8 relative">
        <Search className={`absolute left-4 top-3.5 w-5 h-5 ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`} />
        <input
          type="text"
          placeholder="Search doctrines, books, or topics..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className={`w-full pl-12 pr-4 py-3 rounded-2xl outline-none border transition-all ${isDarkMode ? 'bg-[#0F172A] border-slate-800 focus:border-teal-500 text-white placeholder:text-slate-600' : 'bg-white border-slate-200 focus:border-[#008080] text-slate-900 placeholder:text-slate-400 shadow-sm'}`}
        />
        {searchQuery && (
          <button onClick={() => setSearchQuery('')} className="absolute right-4 top-3.5 hover:text-red-500 text-slate-400 transition-colors">
            <X size={20} />
          </button>
        )}
      </div>

      {!searchQuery && (
        <div className="flex flex-wrap gap-2 p-1 rounded-2xl bg-black/5 border border-black/5 w-fit mb-10">
          {(['doctrinal', 'chapter', 'topical'] as const).map(mode => (
            <button key={mode} onClick={() => setStudyMode(mode)}
              className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${studyMode === mode ? 'bg-[#008080] text-white shadow-lg' : 'text-slate-500 hover:text-slate-700'}`}>
              {mode}
            </button>
          ))}
        </div>
      )}

      {/* SEARCH RESULTS VIEW */}
      {searchQuery ? (
        <div className="space-y-12">
          {/* Doctrines */}
          {(filteredResults.doctrines.length > 0 || (filteredResults.doctrines.length === 0 && filteredResults.books.length === 0 && filteredResults.topics.length === 0)) && (
            <section>
              <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-500 mb-4">Doctrines ({filteredResults.doctrines.length})</h3>
              {filteredResults.doctrines.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredResults.doctrines.map((doc) => (
                    <div key={doc.id} onClick={() => setSelectedDoctrine(doc)}
                      className={`p-6 rounded-[2rem] border transition-all cursor-pointer group shadow-lg ${isDarkMode ? 'bg-[#0F172A] border-slate-800 hover:border-teal-500/30' : 'bg-white border-slate-100 hover:border-[#008080]/30'}`}>
                      <div className="flex items-center gap-4 mb-4">
                        <div className="w-10 h-10 rounded-2xl bg-teal-500/10 text-teal-400 flex items-center justify-center">
                          <BookOpen size={20} />
                        </div>
                        <h3 className={`text-lg font-bold tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{doc.doctrine}</h3>
                      </div>
                      <p className="text-xs opacity-50 mb-4 line-clamp-2">{doc.summary}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm opacity-50 italic">No matching doctrines found.</p>
              )}
            </section>
          )}

          {/* Books */}
          {(filteredResults.books.length > 0 || searchQuery) && (
            <section>
              <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-500 mb-4">Books ({filteredResults.books.length})</h3>
              {filteredResults.books.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {filteredResults.books.map((book, i) => (
                    <div key={i} onClick={() => setSelectedBook(book)}
                      className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#0F172A] border-slate-800' : 'bg-white border-slate-100'} cursor-pointer hover:border-teal-500/30 flex items-center gap-3`}>
                      <Book size={16} className="text-teal-500" />
                      <h3 className={`font-bold text-sm ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{book.book_name}</h3>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm opacity-50 italic">No matching books found.</p>
              )}
            </section>
          )}

          {/* Topics */}
          {(filteredResults.topics.length > 0 || searchQuery) && (
            <section>
              <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-500 mb-4">Topics ({filteredResults.topics.length})</h3>
              {filteredResults.topics.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {filteredResults.topics.map(([topicName, verses], i) => (
                    <div key={i} onClick={() => setSelectedTopic({ name: topicName, verses })} className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#0F172A] border-slate-800' : 'bg-white border-slate-100'} flex items-center justify-between cursor-pointer hover:border-teal-500/30 transition-all`}>
                      <h4 className={`font-bold text-sm capitalize ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{topicName}</h4>
                      <span className="text-[10px] font-black bg-teal-500/10 text-teal-500 px-2 py-1 rounded-lg">{verses.length}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm opacity-50 italic">No matching topics found.</p>
              )}
            </section>
          )}

        </div>
      ) : (
        /* STANDARD VIEW (Existing Lists) */
        <>
          {/* DOCTRINAL LIST */}
          {studyMode === 'doctrinal' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {doctrines.map((doc) => (
                <div key={doc.id} onClick={() => setSelectedDoctrine(doc)}
                  className={`p-6 rounded-[2rem] border transition-all cursor-pointer group shadow-lg ${isDarkMode ? 'bg-[#0F172A] border-slate-800 hover:border-teal-500/30' : 'bg-white border-slate-100 hover:border-[#008080]/30'}`}>
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 rounded-2xl bg-teal-500/10 text-teal-400 flex items-center justify-center">
                      <BookOpen size={24} />
                    </div>
                    <h3 className={`text-xl font-bold tracking-tight line-clamp-2 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{doc.doctrine}</h3>
                  </div>
                  <p className="text-xs opacity-50 mb-6 leading-relaxed line-clamp-3">{doc.summary}</p>
                  <div className="flex items-center gap-2 text-[10px] font-black uppercase text-teal-500">
                    Read Doctrine <ChevronRight size={10} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* CHAPTER LIST (BOOKS) */}
          {studyMode === 'chapter' && (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {books.map((book, i) => (
                <div key={i} onClick={() => setSelectedBook(book)}
                  className={`p-6 rounded-2xl border ${isDarkMode ? 'bg-[#0F172A] border-slate-800' : 'bg-white border-slate-100'} group cursor-pointer hover:shadow-xl hover:border-teal-500/30 transition-all flex flex-col items-center text-center gap-3`}>
                  <div className="w-12 h-12 rounded-full bg-teal-500/10 text-teal-500 flex items-center justify-center">
                    <Book size={20} />
                  </div>
                  <h3 className={`text-lg font-serif font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{book.book_name}</h3>
                  <span className="text-[10px] font-black uppercase text-slate-500">{book.chapters?.length || 0} Chapters</span>
                </div>
              ))}
            </div>
          )}

          {/* TOPICAL LIST */}
          {studyMode === 'topical' && (
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {Object.entries(topics).filter(([key]) => key !== 'Topic').map(([topicName, verses], i) => (
                <div key={i} onClick={() => setSelectedTopic({ name: topicName, verses })} className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#0F172A] border-slate-800' : 'bg-white border-slate-100'} flex items-center justify-between group cursor-pointer hover:border-teal-500/30 transition-all`}>
                  <div>
                    <h4 className={`font-bold text-sm capitalize ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{topicName}</h4>
                  </div>
                  <span className="text-[10px] font-black bg-teal-500/10 text-teal-500 px-3 py-1 rounded-lg">{verses.length}</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default StudyView;