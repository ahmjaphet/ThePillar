import React, { useState, useEffect, useMemo } from 'react';
import { Search, ChevronDown, ChevronUp, BookOpen, Scroll, History, Library, FileText } from 'lucide-react'; // Icons
import { searchService, GlobalSearchResult } from '../src/services/searchService';

// We might still want to use the existing scripture search if available, 
// strictly speaking the user said "focus on dictionaries", but a global search usually has scripture.
// I'll leave a placeholder for scripture or try to pull it if easy.
// For now, I'll stick to the requested JSONs.

interface GlobalSearchProps {
    isDarkMode: boolean; // inherited from App
}

type FilterType = 'ALL' | 'SCRIPTURE' | 'LEXICON' | 'DICTIONARY' | 'HISTORY';

export const GlobalSearch: React.FC<GlobalSearchProps> = ({ isDarkMode }) => {
    const [query, setQuery] = useState('');
    const [activeFilter, setActiveFilter] = useState<FilterType>('ALL');
    const [results, setResults] = useState<GlobalSearchResult[]>([]);
    const [loading, setLoading] = useState(false);
    const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(async () => {
            setLoading(true);
            try {
                // If query is present, do full search
                if (query && query.length >= 3) {
                    // Load data on demand
                    await Promise.all([
                        searchService.ensureLexicon(),
                        searchService.ensureDictionaries(),
                        searchService.ensureHistory(),
                        searchService.ensureScripture()
                    ]);

                    let combined: GlobalSearchResult[] = [];

                    // Fetch based on filter
                    if (activeFilter === 'ALL' || activeFilter === 'SCRIPTURE') {
                        combined = [...combined, ...searchService.searchScriptureSync(query)];
                    }
                    if (activeFilter === 'ALL' || activeFilter === 'LEXICON') {
                        combined = [...combined, ...searchService.searchLexiconSync(query)];
                    }
                    if (activeFilter === 'ALL' || activeFilter === 'DICTIONARY') {
                        combined = [...combined, ...searchService.searchDictionariesSync(query)];
                    }
                    if (activeFilter === 'ALL' || activeFilter === 'HISTORY') {
                        combined = [...combined, ...searchService.searchHistorySync(query)];
                    }
                    setResults(combined);
                } else if (!query) {
                    // Browse Mode (Empty Query)
                    let combined: GlobalSearchResult[] = [];

                    if (activeFilter === 'LEXICON') {
                        combined = await searchService.browseLexicon();
                    } else if (activeFilter === 'DICTIONARY') {
                        combined = await searchService.browseDictionaries();
                    } else if (activeFilter === 'HISTORY') {
                        combined = await searchService.browseHistory();
                    } else if (activeFilter === 'ALL') {
                        // Optional: Browse a mix? For now, let's keep All empty or show top hits from history?
                        // User asked for "display the lexicons A to Z...". If ALL is selected, maybe show nothing or headings?
                        // Let's leave ALL empty for clarity, as browsing EVERYTHING is too much.
                        setResults([]);
                    } else {
                        setResults([]); // Scripture or other
                    }

                    if (combined.length > 0) setResults(combined);
                    else if (activeFilter !== 'ALL') setResults([]); // Clear if no browse results
                    else setResults([]); // Clear All
                } else {
                    // Query < 3 but not empty
                    setResults([]);
                }
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        }, 600); // 600ms debounce

        return () => clearTimeout(timer);
    }, [query, activeFilter]);

    const toggleExpand = (id: string) => {
        setExpandedItems(prev => ({ ...prev, [id]: !prev[id] }));
    };

    // Helper to highlight text
    const highlightText = (text: string, highlight: string) => {
        if (!highlight.trim() || !text) return text;
        const regex = new RegExp(`(${highlight.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
        const parts = text.split(regex);

        return parts.map((part, i) =>
            part.toLowerCase() === highlight.toLowerCase() ?
                <span
                    key={i}
                    className={`font-bold px-0.5 rounded ${isDarkMode ? 'bg-teal-500/40 text-teal-100' : 'bg-teal-200 text-teal-900 border border-teal-300'}`}
                >
                    {part}
                </span>
                : part
        );
    };

    // Helper to render formatted text (Markdown-ish: **bold**, - bullet) with highlighting
    const renderFormattedText = (content: string, highlight: string) => {
        if (!content) return null;

        return content.split('\n').map((line, lineIndex) => {
            // Handle bullet points
            let displayLine = line.trim();
            const isBullet = displayLine.startsWith('- ');
            if (isBullet) {
                displayLine = displayLine.substring(2);
            }
            if (!displayLine && !isBullet) return <br key={lineIndex} className="block content-[''] my-2" />;

            // Handle Bold markers **text**
            // Split by ** capture group
            const parts = displayLine.split(/\*\*(.*?)\*\*/g);

            const renderedLine = parts.map((part, partIndex) => {
                // Odd indices are the captured groups (bold text)
                const isBold = partIndex % 2 === 1;
                const highlighted = highlightText(part, highlight);

                if (isBold) {
                    return <strong key={partIndex} className={`${isDarkMode ? 'text-teal-400' : 'text-teal-700'} font-bold`}>{highlighted}</strong>;
                }
                return <span key={partIndex}>{highlighted}</span>;
            });

            return (
                <div key={lineIndex} className={`mb-1.5 last:mb-0 ${isBullet ? 'pl-4 relative' : ''}`}>
                    {isBullet && (
                        <span className={`absolute left-0 top-1.5 w-1.5 h-1.5 rounded-full ${isDarkMode ? 'bg-teal-500' : 'bg-teal-600'}`}></span>
                    )}
                    <span className="leading-relaxed">{renderedLine}</span>
                </div>
            );
        });
    };

    // UI Helpers
    const renderIcon = (type: string) => {
        switch (type) {
            case 'lexicon': return <Scroll size={18} className="text-teal-400" />;
            case 'dictionary': return <Library size={18} className="text-blue-400" />;
            case 'history': return <History size={18} className="text-amber-400" />;
            case 'scripture': return <BookOpen size={18} className="text-white" />;
            default: return <FileText size={18} />;
        }
    };

    return (
        <div className={`flex flex-col h-full w-full p-8 overflow-hidden font-sans transition-colors duration-500 ${isDarkMode ? 'bg-slate-900 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>

            <div className="max-w-4xl mx-auto w-full flex flex-col gap-6 h-full min-h-0">

                {/* Header / Search Input */}
                <div className="flex flex-col gap-4">
                    {/* Header removed as requested */}

                    <div className={`relative flex items-center w-full rounded-2xl shadow-xl transition-all ${isDarkMode ? 'bg-slate-800' : 'bg-white'}`}>
                        <Search className="ml-6 text-slate-400" size={24} />
                        <input
                            type="text"
                            placeholder="Search terms, definitions, history..."
                            className={`w-full p-6 bg-transparent text-xl outline-none placeholder:text-slate-500 font-medium`}
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                        />
                        {loading && (
                            <div className="mr-6 w-5 h-5 border-2 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
                        )}
                    </div>
                </div>

                {/* Filter Tabs */}
                <div className="flex flex-wrap gap-2 shrink-0">
                    {(['ALL', 'SCRIPTURE', 'LEXICON', 'DICTIONARY', 'HISTORY'] as FilterType[]).map(tab => (
                        <button
                            key={tab}
                            onClick={() => setActiveFilter(tab)}
                            className={`px-4 py-1.5 rounded-full text-sm font-bold tracking-wide transition-all duration-300
                      ${activeFilter === tab
                                    ? 'bg-teal-500 text-black shadow-lg shadow-teal-500/20'
                                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white'
                                }`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                {/* Results Area */}
                <div className="flex-1 overflow-y-auto pr-2 pb-20 space-y-4 custom-scrollbar mt-4 min-h-0">

                    {results.length === 0 && query.length >= 3 && !loading && (
                        <div className="flex flex-col items-center justify-center p-12 opacity-50">
                            <Search size={48} className="mb-4" />
                            <p className="text-lg">No results found for "{query}"</p>
                            <p className="text-sm">Try checking your spelling or using a different term.</p>
                        </div>
                    )}

                    {results.map((item) => {
                        const isExpanded = expandedItems[item.id];

                        return (
                            <div
                                key={item.id}
                                className={`rounded-xl border transition-all duration-300 overflow-hidden
                          ${isDarkMode ? 'bg-slate-800/50 border-slate-700/50 hover:border-teal-500/30' : 'bg-white border-slate-200 hover:shadow-md'}
                        `}
                            >
                                {/* Card Header */}
                                <div
                                    className="p-4 flex items-center justify-between cursor-pointer"
                                    onClick={() => toggleExpand(item.id)}
                                >
                                    <div className="flex items-center gap-4">
                                        <div className={`p-2 rounded-lg bg-black/20`}>
                                            {renderIcon(item.type)}
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-bold flex items-center gap-2">
                                                {highlightText(item.title, query)}
                                                {item.subtitle && <span className="text-xs font-normal opacity-60 px-2 py-0.5 rounded bg-slate-700/50">{highlightText(item.subtitle, query)}</span>}
                                            </h3>
                                            <p className="text-xs font-bold uppercase tracking-wider opacity-40 text-teal-500">
                                                {item.source}
                                            </p>
                                        </div>
                                    </div>
                                    <button className="p-2 opacity-50 hover:opacity-100 transition-opacity">
                                        {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                                    </button>
                                </div>

                                {/* Expandable Content */}
                                <div
                                    className={`transition-all duration-300 ease-in-out overflow-hidden ${isExpanded ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0'}`}
                                >
                                    <div className={`p-6 pt-0 text-sm leading-relaxed opacity-80 border-t ${isDarkMode ? 'border-slate-700/50' : 'border-slate-100'}`}>
                                        <div className="mt-4">
                                            {renderFormattedText(item.content, query)}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

            </div>
        </div>
    );
};

export default GlobalSearch;
