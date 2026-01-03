import React, { useState } from 'react';
import {
  ChevronDown,
  List,
  AlignLeft,
  Type,
  Search,
  ExternalLink,
  BookOpen,
  Languages,
  Zap,
  Highlighter,
  FileText,
  Bookmark,
  X,
  ChevronLeft,
  ChevronRight,
  ArrowLeft
} from 'lucide-react';
import { STRONGS_DICTIONARY, BIBLE_BOOKS } from '../constants';
import { ReaderMode, StrongsData, ChapterVerse } from '../types';
import { AVAILABLE_VERSIONS, parseReference, loadMorphology, getStrongDefinition, loadStrongsDictionary } from '../src/utils/bible';
import { User as FirebaseUser } from 'firebase/auth';
import { userDataService, UserHighlight, UserBookmark, UserNote } from '../src/services/userDataService';
import { VERSE_COUNTS } from '../src/data/verseCounts';

interface ReaderProps {
  isDarkMode: boolean;
  fontSize: number;
  readerMode: ReaderMode;
  setReaderMode: (mode: ReaderMode) => void;
  selectedVerse: number | null;
  setSelectedVerse: (v: number | null) => void;
  onShowLexicon: (data: StrongsData) => void;
  chapterData: ChapterVerse[];
  onRequestVersion: (version: string) => void;
  currentBook: string;
  currentChapter: number;
  onChangeLocation: (book: string, chapter: number, verse?: number) => void;
  primaryVersion: string;
  onGlobalVersionChange: (version: string) => void;
  setFontSize: (size: number) => void;
  onNavigateToSearch: () => void;
  user: FirebaseUser | null;
}

type TabType = 'versions' | 'xrefs' | 'strongs' | 'highlight' | 'notes' | 'bookmark';

const Reader: React.FC<ReaderProps> = ({
  isDarkMode,
  fontSize,
  readerMode,
  setReaderMode,
  selectedVerse,
  setSelectedVerse,
  onShowLexicon,
  chapterData,
  onRequestVersion,
  currentBook,
  currentChapter,
  onChangeLocation,
  primaryVersion,
  onGlobalVersionChange,
  setFontSize,
  onNavigateToSearch,
  user
}) => {
  const [verseTranslations, setVerseTranslations] = useState<{ [key: number]: string }>({});
  const [isNavOpen, setIsNavOpen] = useState(false);
  const [isVersionMenuOpen, setIsVersionMenuOpen] = useState(false);
  const [navSelection, setNavSelection] = useState<{ book: string | null; chapter: number | null }>({ book: null, chapter: null });
  const [originalText, setOriginalText] = useState<{ words: any[], lang: 'hebrew' | 'greek' } | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const [showStrongs, setShowStrongs] = useState(true);
  const [isFontMenuOpen, setIsFontMenuOpen] = useState(false);

  const [activeTab, setActiveTab] = useState<TabType>('versions');
  const [highlights, setHighlights] = useState<Record<number, string>>({});
  const [bookmarks, setBookmarks] = useState<Record<number, boolean>>({});
  const [notes, setNotes] = useState<Record<number, string>>({});




  // Sync initial translations or default to NKJV when data loads
  // Sync initial translations or default to NKJV when data loads
  React.useEffect(() => {
    setVerseTranslations({});
  }, [currentBook, currentChapter, primaryVersion]);

  // Scroll to selected verse if provided
  React.useEffect(() => {
    if (selectedVerse) {
      const el = document.getElementById(`verse-${selectedVerse}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [selectedVerse, chapterData]);

  // Load Morphology Data when book/chapter changes
  React.useEffect(() => {
    const fetchOriginal = async () => {
      // Chunk-based morphology loading happens within loadMorphology now, no big DB hit
      const data = await loadMorphology(currentBook, currentChapter);
      if (data) {
        loadStrongsDictionary();
        setOriginalText({ ...data, lang: data.lang as 'hebrew' | 'greek' });
      } else {
        setOriginalText(null);
      }
    };
    fetchOriginal();
  }, [currentBook, currentChapter]);

  // Subscribe to User Data
  React.useEffect(() => {
    if (!user) {
      setHighlights({});
      setBookmarks({});
      setNotes({});
      return;
    }

    const unsubH = userDataService.subscribeHighlights(user.uid, (data) => {
      const mapped: Record<number, string> = {};
      data.forEach(h => {
        if (h.book === currentBook && h.chapter === currentChapter) {
          mapped[h.verse] = h.color;
        }
      });
      setHighlights(mapped);
    });

    const unsubB = userDataService.subscribeBookmarks(user.uid, (data) => {
      const mapped: Record<number, boolean> = {};
      data.forEach(b => {
        if (b.book === currentBook && b.chapter === currentChapter) {
          mapped[b.verse] = true;
        }
      });
      setBookmarks(mapped);
    });

    const unsubN = userDataService.subscribeNotes(user.uid, (data) => {
      const mapped: Record<number, string> = {};
      data.forEach(n => {
        if (n.book === currentBook && n.chapter === currentChapter) {
          mapped[n.verse] = n.content;
        }
      });
      setNotes(mapped);
    });

    return () => {
      unsubH();
      unsubB();
      unsubN();
    };
  }, [user, currentBook, currentChapter]);

  const switchVerseTranslation = (vNum: number, trans: string) => {
    setVerseTranslations(prev => ({ ...prev, [vNum]: trans }));
    onRequestVersion(trans);
  };

  const handleVerseClick = (v: number) => {
    if (selectedVerse === v) {
      setSelectedVerse(null);
    } else {
      setSelectedVerse(v);
      setActiveTab('versions');
    }
  };

  const handleWordClick = async (e: React.MouseEvent, strongs?: string, lemma?: string) => {
    e.stopPropagation();

    if (strongs) {
      if (STRONGS_DICTIONARY[strongs as keyof typeof STRONGS_DICTIONARY]) {
        onShowLexicon(STRONGS_DICTIONARY[strongs as keyof typeof STRONGS_DICTIONARY]);
        return;
      }
      try {
        const def = await getStrongDefinition(strongs);
        if (def) {
          onShowLexicon(def);
        } else {
          onShowLexicon({
            word: 'Unknown',
            transliteration: '',
            pronunciation: '',
            strongsNumber: strongs,
            definition: 'Definition not found.',
            origin: '',
            usage: '',
            crossReferences: []
          });
        }
      } catch (err) {
        console.error("Failed to load strongs definition", err);
      }
      return;
    }

    if (lemma && originalText) {
      const def = await getStrongDefinition(lemma);
      if (def) {
        onShowLexicon(def);
      }
    }
  };

  const toggleHighlight = async (v: number, color: string) => {
    const newColor = highlights[v] === color ? '' : color;
    setHighlights(prev => ({ ...prev, [v]: newColor }));

    if (user) {
      await userDataService.saveHighlight(user.uid, currentBook, currentChapter, v, newColor);
    }
  };

  const toggleBookmark = async (v: number) => {
    const newState = !bookmarks[v];
    setBookmarks(prev => ({ ...prev, [v]: newState }));

    if (user) {
      await userDataService.toggleBookmark(user.uid, currentBook, currentChapter, v, newState);
    }
  };

  const saveNote = async (v: number, content: string) => {
    if (user) {
      await userDataService.saveNote(user.uid, currentBook, currentChapter, v, content);
    }
  };

  const handlePrevChapter = () => {
    if (currentChapter > 1) {
      onChangeLocation(currentBook, currentChapter - 1);
    } else {
      // Go to previous book
      const bookIdx = BIBLE_BOOKS.findIndex(b => b.name === currentBook);
      if (bookIdx > 0) {
        const prevBook = BIBLE_BOOKS[bookIdx - 1];
        onChangeLocation(prevBook.name, prevBook.chapters);
      }
    }
  };

  const handleNextChapter = () => {
    const bookData = BIBLE_BOOKS.find(b => b.name === currentBook);
    if (bookData && currentChapter < bookData.chapters) {
      onChangeLocation(currentBook, currentChapter + 1);
    } else {
      // Go to next book
      const bookIdx = BIBLE_BOOKS.findIndex(b => b.name === currentBook);
      if (bookIdx < BIBLE_BOOKS.length - 1) {
        const nextBook = BIBLE_BOOKS[bookIdx + 1];
        onChangeLocation(nextBook.name, 1);
      }
    }
  };

  return (
    <div className={`flex flex-col h-full animate-in fade-in slide-in-from-bottom-2 duration-500 ${isDarkMode ? 'bg-[#020617]' : 'bg-[#FCFCF7]'}`}>
      <header className={`sticky top-0 z-40 px-6 py-4 border-b flex items-center justify-between backdrop-blur-xl ${isDarkMode ? 'bg-[#020617]/80 border-slate-800' : 'bg-white/80 border-slate-200'}`}>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <button onClick={handlePrevChapter} className={`p-2 rounded-xl transition-colors ${isDarkMode ? 'hover:bg-slate-800 text-slate-400 hover:text-white' : 'hover:bg-slate-100 text-slate-500 hover:text-slate-900'}`}>
              <ChevronLeft size={20} />
            </button>

            <button
              onClick={() => { setNavSelection({ book: currentBook, chapter: null }); setIsNavOpen(true); }}
              className={`flex items-center gap-3 px-4 py-2 rounded-2xl transition-colors ${isDarkMode ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}
            >
              <span className={`font-serif text-xl font-bold ${isDarkMode ? 'text-teal-400' : 'text-[#008080]'}`}>
                {currentBook} {currentChapter}
              </span>
              <ChevronDown size={18} className="text-teal-500" />
            </button>

            <button onClick={handleNextChapter} className={`p-2 rounded-xl transition-colors ${isDarkMode ? 'hover:bg-slate-800 text-slate-400 hover:text-white' : 'hover:bg-slate-100 text-slate-500 hover:text-slate-900'}`}>
              <ChevronRight size={20} />
            </button>
          </div>
          <div className={`h-8 w-[1px] ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`} />

          <div className={`h-8 w-[1px] ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`} />

          {/* Global Version Selector */}
          <div className="relative">
            <button
              onClick={() => setIsVersionMenuOpen(!isVersionMenuOpen)}
              className="px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-amber-500 border border-amber-500/20 bg-amber-500/5 hover:bg-amber-500/10 transition-colors flex items-center gap-2"
            >
              {primaryVersion} <ChevronDown size={12} />
            </button>

            {isVersionMenuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setIsVersionMenuOpen(false)} />
                <div className={`absolute top-full right-0 mt-2 w-32 rounded-xl shadow-xl border overflow-hidden z-20 animate-in fade-in zoom-in-95 duration-200
                   ${isDarkMode ? 'bg-[#0F172A] border-slate-700' : 'bg-white border-slate-200'}`}>
                  {AVAILABLE_VERSIONS.map(v => (
                    <button
                      key={v}
                      onClick={() => {
                        onGlobalVersionChange(v);
                        setIsVersionMenuOpen(false);
                      }}
                      className={`w-full text-left px-4 py-3 text-xs font-bold hover:bg-teal-500/10 transition-colors
                            ${primaryVersion === v ? 'text-teal-500' : (isDarkMode ? 'text-slate-400' : 'text-slate-600')}
                         `}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">



          <div className={`hidden md:flex items-center gap-1 rounded-2xl p-1 bg-slate-900`}>
            <button onClick={() => setReaderMode('verse')} className={`p-2.5 rounded-xl transition-all ${readerMode === 'verse' ? 'bg-slate-800 text-teal-400' : 'text-slate-500'}`}><List size={20} /></button>
            <button onClick={() => setReaderMode('paragraph')} className={`p-2.5 rounded-xl transition-all ${readerMode === 'paragraph' ? 'bg-slate-800 text-teal-400' : 'text-slate-500'}`}><AlignLeft size={20} /></button>
          </div>

          {/* Font Size Menu */}
          <div className="relative">
            <button
              onClick={() => setIsFontMenuOpen(!isFontMenuOpen)}
              className={`p-3 rounded-xl transition-all ${isFontMenuOpen ? 'text-teal-500 bg-teal-500/10' : 'text-slate-500 hover:text-teal-500'}`}
            >
              <Type size={20} />
            </button>
            {isFontMenuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setIsFontMenuOpen(false)} />
                <div className={`absolute top-full right-0 mt-2 w-48 rounded-xl shadow-xl border p-4 z-20 animate-in fade-in zoom-in-95 duration-200
                       ${isDarkMode ? 'bg-[#0F172A] border-slate-700' : 'bg-white border-slate-200'}`}>
                  <h4 className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-3">Text Size</h4>
                  <div className="flex items-center gap-3">
                    <button onClick={() => setFontSize(Math.max(12, fontSize - 2))} className={`p-2 rounded-lg border ${isDarkMode ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-200 hover:bg-slate-50'}`}>A-</button>
                    <div className="flex-1 text-center font-bold">{fontSize}px</div>
                    <button onClick={() => setFontSize(Math.min(32, fontSize + 2))} className={`p-2 rounded-lg border ${isDarkMode ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-200 hover:bg-slate-50'}`}>A+</button>
                  </div>
                </div>
              </>
            )}
          </div>

          <button onClick={onNavigateToSearch} className="p-3 text-slate-500 hover:text-teal-500 transition-all"><Search size={20} /></button>
        </div>
      </header >

      <div className="flex-1 overflow-y-auto px-6 md:px-0 pt-16 pb-48 selection:bg-teal-500/20 custom-scrollbar">
        <div className="max-w-3xl mx-auto relative">
          <div className="flex flex-col items-center mb-14 text-center">
            {/* Updated Header for Visibility */}
            <h1 className={`text-5xl md:text-7xl font-serif font-black transition-colors duration-700 mb-2
              ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
              {currentBook}
            </h1>
            <h2 className={`text-2xl font-serif font-bold tracking-tight ${isDarkMode ? 'text-teal-500' : 'text-teal-700'}`}>Chapter {currentChapter}</h2>
            <div className="w-12 h-1 bg-amber-500 rounded-full mt-6 shadow-[0_0_10px_rgba(245,158,11,0.3)]" />
          </div>

          <article className={`${readerMode === 'verse' ? 'space-y-2' : 'leading-[2.2] text-justify font-serif'}`} style={{ fontSize: `${fontSize}px` }}>
            {chapterData.map((verse) => {
              const currentTrans = verseTranslations[verse.v] || primaryVersion;
              const text = verse.translations[currentTrans];
              const isSelected = selectedVerse === verse.v;
              const isKJV = currentTrans === 'KJV';
              const highlightColor = highlights[verse.v];
              const hasBookmark = bookmarks[verse.v];

              const renderContent = () => {
                if (verse.kjvRichText && showStrongs && currentTrans === 'KJV') {
                  return (
                    <>
                      {verse.kjvRichText.map((wordObj, idx) => (
                        <span key={idx}
                          onClick={(e) => wordObj.strongs ? handleWordClick(e, wordObj.strongs) : undefined}
                          className={`
                            ${wordObj.strongs ? `cursor-pointer decoration-dotted decoration-teal-500/50 hover:text-teal-500 hover:underline` : ''} 
                            ${wordObj.isAdded ? 'italic opacity-80' : ''} 
                            transition-colors
                          `}
                          style={wordObj.isDivineName ? { fontVariant: 'small-caps', letterSpacing: '0.05em' } : undefined}
                        >
                          {wordObj.text}
                        </span>
                      ))}
                    </>
                  );
                }
                if (!text) {
                  return (
                    <span className="animate-pulse inline-block w-full">
                      <span className={`inline-block h-4 w-3/4 rounded ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`}></span>
                    </span>
                  );
                }
                return <span className="animate-in fade-in duration-500">{text}</span>;
              };

              // Extract unique Strong's words for the list view
              const keyWords = verse.kjvRichText
                ? Array.from(new Set(verse.kjvRichText.filter(w => w.strongs).map(w => w.strongs!)))
                  .map(sId => STRONGS_DICTIONARY[sId as keyof typeof STRONGS_DICTIONARY])
                  .filter(Boolean)
                : [];

              return (
                <div key={verse.v} onClick={() => handleVerseClick(verse.v)}
                  className={`transition-all duration-300 relative rounded-2xl border cursor-pointer ${readerMode === 'verse' ? 'p-4' : 'inline p-1'} 
                    ${isSelected
                      ? (isDarkMode ? 'bg-teal-500/5 border-teal-500/20 shadow-xl' : 'bg-teal-50 border-teal-100 shadow-md')
                      : (isDarkMode ? 'border-transparent hover:bg-slate-900/40' : 'border-transparent hover:bg-slate-50')
                    }
                    ${highlightColor ? `bg-${highlightColor}-500/10` : ''} 
                  `}
                  id={`verse-${verse.v}`}
                >
                  <div className="flex items-start">
                    <sup className={`mt-2 mr-4 font-sans text-xs font-black tracking-widest flex flex-col items-center gap-1 ${isSelected ? 'text-teal-500' : 'text-amber-500/40'}`}>
                      {verse.v}
                      {hasBookmark && <Bookmark size={10} className="fill-current text-red-500" />}
                    </sup>
                    <div className="flex-1">
                      <span className={`font-serif leading-relaxed ${isDarkMode ? 'text-slate-200' : 'text-slate-800'} ${isSelected ? 'font-medium' : ''} ${highlightColor ? `bg-${highlightColor}-500/20 px-1 rounded` : ''}`}>
                        {renderContent()}
                      </span>

                      {/* Original Text Display */}
                      {showOriginal && originalText && (
                        <div className={`mt-3 pt-3 border-t ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                          <div dir={originalText.lang === 'hebrew' ? 'rtl' : 'ltr'} className={`font-serif text-lg leading-loose ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                            {originalText.words
                              .filter((w: any) => {
                                // Filter for this verse. 
                                // 'w' format: BBCCVV?? Or similar.
                                // Assuming simplistic match: "010101" -> Verse 1.
                                // Last 2 chars?
                                const vStr = verse.v.toString().padStart(2, '0');
                                return typeof w.w === 'string' && w.w.endsWith(vStr);
                              })
                              .map((w: any, idx: number) => (
                                <span key={idx}
                                  className="cursor-pointer hover:text-teal-500 hover:bg-teal-500/10 rounded px-0.5 transition-colors"
                                  onClick={(e) => handleWordClick(e, undefined, w.l)}
                                  title={w.l}
                                >
                                  {w.t}{' '}
                                </span>
                              ))}
                          </div>
                        </div>
                      )}

                      {/* Detailed Interaction Panel */}
                      {isSelected && readerMode === 'verse' && (
                        <div onClick={(e) => e.stopPropagation()} className={`mt-8 rounded-xl border overflow-hidden animate-in fade-in slide-in-from-top-2 duration-300 ${isDarkMode ? 'bg-[#0F172A] border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>

                          {/* Action Bar */}
                          <div className={`flex items-center gap-1 p-2 overflow-x-auto border-b scrollbar-hide ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                            {[
                              { id: 'versions', icon: <Languages size={14} />, label: 'Versions' },
                              { id: 'xrefs', icon: <BookOpen size={14} />, label: 'Cross Refs' },
                              { id: 'highlight', icon: <Highlighter size={14} />, label: 'Highlight' },
                              { id: 'notes', icon: <FileText size={14} />, label: 'Notes' },
                              { id: 'bookmark', icon: <Bookmark size={14} />, label: 'Bookmark' },
                            ].map((tab) => (
                              <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id as TabType)}
                                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wide whitespace-nowrap transition-all
                                   ${activeTab === tab.id
                                    ? 'bg-teal-500 text-slate-900 shadow-md'
                                    : (isDarkMode ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-200' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900')}`}
                              >
                                {tab.icon} {tab.label}
                              </button>
                            ))}
                          </div>

                          {/* Tab Content */}
                          <div className="p-6">
                            {/* Versions Tab */}
                            {activeTab === 'versions' && (
                              <div className="space-y-4">
                                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] opacity-50 mb-4">Select Translation</h4>
                                <div className="grid grid-cols-2 gap-3">
                                  {AVAILABLE_VERSIONS.map(trans => (
                                    <button key={trans} onClick={() => switchVerseTranslation(verse.v, trans)}
                                      className={`flex items-center justify-between p-3 rounded-xl border transition-all text-left group
                                         ${currentTrans === trans
                                          ? (isDarkMode ? 'bg-teal-500/10 border-teal-500/50 text-teal-400' : 'bg-teal-50 border-teal-200 text-teal-700')
                                          : (isDarkMode ? 'bg-slate-800/30 border-slate-800 text-slate-400 hover:border-slate-600' : 'bg-white border-slate-100 text-slate-600 hover:border-slate-300')}`}>
                                      <span className="font-black text-xs">{trans}</span>
                                      {currentTrans === trans && <div className="w-2 h-2 rounded-full bg-teal-500" />}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Cross References Tab */}
                            {activeTab === 'xrefs' && (
                              <div className="space-y-4">
                                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] opacity-50 mb-4 flex items-center gap-2"><BookOpen size={12} /> Related Scriptures</h4>
                                {verse.crossReferences && verse.crossReferences.length > 0 ? (
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {verse.crossReferences.map((ref, idx) => (
                                      <button
                                        key={idx}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          const target = parseReference(ref);
                                          if (target) {
                                            onChangeLocation(target.book, target.chapter, target.verse);
                                          }
                                        }}
                                        className={`flex items-center justify-between p-3 rounded-xl border transition-all text-left
                                         ${isDarkMode ? 'bg-slate-900/50 border-slate-800 text-slate-400 hover:text-teal-400 hover:border-teal-500/30' : 'bg-slate-50 border-slate-100 text-slate-600 hover:bg-white hover:shadow-sm'}`}
                                      >
                                        <span className="font-bold text-xs">{ref}</span>
                                        <ExternalLink size={12} className="opacity-50" />
                                      </button>
                                    ))}
                                  </div>
                                ) : (
                                  <p className="text-xs italic opacity-50">No cross references available for this verse.</p>
                                )}
                              </div>
                            )}

                            {/* Strong's Lexicon Tab */}
                            {activeTab === 'strongs' && (
                              <div className="space-y-4">
                                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] opacity-50 mb-4 flex items-center gap-2"><Zap size={12} /> Key Words in Verse</h4>
                                {keyWords.length > 0 ? (
                                  <div className="space-y-3">
                                    {keyWords.map((data, idx) => (
                                      <div key={idx} className={`p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-4 group
                                          ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-50 border-slate-100'}`}>
                                        <div>
                                          <div className="flex items-center gap-2 mb-1">
                                            <span className={`font-serif font-bold text-lg ${isDarkMode ? 'text-teal-400' : 'text-[#008080]'}`}>{data.word}</span>
                                            <span className="text-[10px] font-mono opacity-50">{data.strongsNumber}</span>
                                          </div>
                                          <p className="text-xs opacity-70 line-clamp-1">{data.definition}</p>
                                        </div>
                                        <button
                                          onClick={(e) => { e.stopPropagation(); onShowLexicon(data); }}
                                          className="px-4 py-2 rounded-lg bg-teal-500 text-slate-900 text-[10px] font-black uppercase tracking-wide hover:scale-105 transition-transform shrink-0"
                                        >
                                          View Definition
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <div className="text-center py-8 opacity-50">
                                    <p className="text-xs">Switch to <strong>KJV</strong> to see Strong's definitions.</p>
                                    {currentTrans !== 'KJV' && (
                                      <button onClick={() => switchVerseTranslation(verse.v, 'KJV')} className="mt-2 text-teal-500 text-xs font-bold underline">Switch to KJV</button>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Highlight Tab */}
                            {activeTab === 'highlight' && (
                              <div className="space-y-4">
                                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] opacity-50 mb-4">Mark Verse</h4>
                                <div className="flex gap-4 justify-center">
                                  {['yellow', 'green', 'blue', 'pink', 'purple'].map(color => (
                                    <button
                                      key={color}
                                      onClick={() => toggleHighlight(verse.v, color)}
                                      className={`w-10 h-10 rounded-full border-2 transition-transform hover:scale-110 flex items-center justify-center
                                        ${isDarkMode ? 'border-slate-700' : 'border-white shadow-sm'}
                                        bg-${color}-500`}
                                    >
                                      {highlightColor === color && <X size={16} className="text-white mix-blend-multiply" />}
                                    </button>
                                  ))}
                                  <button onClick={() => toggleHighlight(verse.v, '')} className="w-10 h-10 rounded-full border-2 border-dashed border-slate-500 flex items-center justify-center opacity-50 hover:opacity-100">
                                    <X size={16} />
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* Notes Tab */}
                            {activeTab === 'notes' && (
                              <div className="space-y-4">
                                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] opacity-50 mb-4">Personal Study Notes</h4>
                                <textarea
                                  className={`w-full p-4 rounded-xl text-sm font-serif leading-relaxed resize-none h-32 focus:outline-none focus:ring-2 ring-teal-500/50 transition-all
                                     ${isDarkMode ? 'bg-black/20 text-slate-200 placeholder:text-slate-700' : 'bg-slate-50 text-slate-800 placeholder:text-slate-400'}`}
                                  placeholder="Record your revelation..."
                                  value={notes[verse.v] || ''}
                                  onChange={(e) => setNotes(prev => ({ ...prev, [verse.v]: e.target.value }))}
                                />
                                <div className="flex justify-end">
                                  <button
                                    onClick={() => saveNote(verse.v, notes[verse.v] || '')}
                                    className="text-[10px] font-bold uppercase text-teal-500 hover:text-teal-400"
                                  >
                                    Save Note
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* Bookmark Tab */}
                            {activeTab === 'bookmark' && (
                              <div className="flex flex-col items-center justify-center py-6 gap-4">
                                <div className={`p-6 rounded-full transition-all ${hasBookmark ? 'bg-red-500/10 text-red-500' : 'bg-slate-500/10 text-slate-500'}`}>
                                  <Bookmark size={32} className={hasBookmark ? 'fill-current' : ''} />
                                </div>
                                <button
                                  onClick={() => toggleBookmark(verse.v)}
                                  className={`px-8 py-3 rounded-full text-xs font-bold uppercase tracking-widest transition-all
                                      ${hasBookmark ? 'bg-red-500 text-white shadow-lg shadow-red-500/20' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}
                                >
                                  {hasBookmark ? 'Bookmarked' : 'Add Bookmark'}
                                </button>
                              </div>
                            )}

                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </article>
          {/* Navigation Modal */}
          {isNavOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200" onClick={() => setIsNavOpen(false)}>
              <div
                className={`w-full max-w-2xl max-h-[80vh] overflow-hidden rounded-3xl shadow-2xl flex flex-col animate-in zoom-in-95 duration-200
              ${isDarkMode ? 'bg-[#0F172A] border border-slate-700' : 'bg-white'}`}
                onClick={e => e.stopPropagation()}
              >
                <div className={`p-6 border-b flex justify-between items-center ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
                  <h3 className={`text-xl font-serif font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                    {navSelection.chapter
                      ? `Select Verse in ${navSelection.book} ${navSelection.chapter}`
                      : navSelection.book
                        ? `Select Chapter in ${navSelection.book}`
                        : 'Select Book'}
                  </h3>
                  {navSelection.book && (
                    <button
                      onClick={() => {
                        if (navSelection.chapter) setNavSelection(prev => ({ ...prev, chapter: null }));
                        else setNavSelection({ book: null, chapter: null });
                      }}
                      className="flex items-center gap-1 text-xs font-bold uppercase tracking-widest text-teal-500 hover:underline"
                    >
                      <ArrowLeft size={12} /> {navSelection.chapter ? 'Back to Chapters' : 'Back to Books'}
                    </button>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                  {!navSelection.book ? (
                    <div className="space-y-6">
                      <div>
                        <h4 className={`text-sm font-bold uppercase tracking-widest mb-3 opacity-50 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Old Testament</h4>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                          {BIBLE_BOOKS.slice(0, 39).map((b) => (
                            <button
                              key={b.name}
                              onClick={() => setNavSelection({ book: b.name })}
                              className={`p-4 rounded-xl text-center transition-all
                            ${currentBook === b.name
                                  ? 'bg-teal-500 text-white shadow-lg shadow-teal-500/30'
                                  : (isDarkMode ? 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200' : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900')
                                }`}
                            >
                              <span className="font-bold text-sm block truncate">{b.name}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <h4 className={`text-sm font-bold uppercase tracking-widest mb-3 opacity-50 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>New Testament</h4>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                          {BIBLE_BOOKS.slice(39).map((b) => (
                            <button
                              key={b.name}
                              onClick={() => setNavSelection({ book: b.name })}
                              className={`p-4 rounded-xl text-center transition-all
                            ${currentBook === b.name
                                  ? 'bg-teal-500 text-white shadow-lg shadow-teal-500/30'
                                  : (isDarkMode ? 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200' : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900')
                                }`}
                            >
                              <span className="font-bold text-sm block truncate">{b.name}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : !navSelection.chapter ? (
                    // CHAPTER SELECTION
                    <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-3">
                      {Array.from({ length: BIBLE_BOOKS.find(b => b.name === navSelection.book)?.chapters || 0 }, (_, i) => i + 1).map((chap) => (
                        <button
                          key={chap}
                          onClick={() => setNavSelection(prev => ({ ...prev, chapter: chap }))}
                          className={`aspect-square rounded-xl flex items-center justify-center transition-all font-mono text-lg
                          ${currentBook === navSelection.book && currentChapter === chap
                              ? 'bg-teal-500 text-white shadow-lg shadow-teal-500/30 font-bold'
                              : (isDarkMode ? 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200' : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900')
                            }`}
                        >
                          {chap}
                        </button>
                      ))}
                    </div>
                  ) : (
                    // VERSE SELECTION
                    <div className="space-y-4">
                      <button
                        onClick={() => {
                          onChangeLocation(navSelection.book!, navSelection.chapter!);
                          setIsNavOpen(false);
                        }}
                        className={`w-full p-4 rounded-xl flex items-center justify-center gap-2 font-bold uppercase tracking-widest transition-all
                           ${isDarkMode ? 'bg-teal-500/20 text-teal-400 hover:bg-teal-500/30' : 'bg-teal-50 text-teal-700 hover:bg-teal-100'}`}
                      >
                        Read Full Chapter <ChevronRight size={16} />
                      </button>

                      <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2">
                        {Array.from({ length: (VERSE_COUNTS[navSelection.book!]?.[navSelection.chapter! - 1] || 50) }, (_, i) => i + 1).map((v) => (
                          <button
                            key={v}
                            onClick={() => {
                              onChangeLocation(navSelection.book!, navSelection.chapter!, v);
                              setIsNavOpen(false);
                            }}
                            className={`aspect-square rounded-lg flex items-center justify-center transition-all font-mono text-sm
                                  ${(isDarkMode ? 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200' : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900')}`}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div >
  );
};

export default Reader;