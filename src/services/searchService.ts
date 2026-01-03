import { StrongsData } from '../../types';
// Import directly from db to access all features including browse
import {
    initDB,
    searchVerses,
    searchHistory,
    searchStrongs,
    getHistoryEntries,
    getStrongsEntries,
    VerseResult,
    StrongsResult,
    HistoryResult
} from '../utils/db';

export interface GlobalSearchResult {
    id: string; // Unique ID
    type: 'lexicon' | 'dictionary' | 'history' | 'scripture';
    title: string;
    subtitle?: string; // e.g. "H1234" or "Smith's Dictionary"
    content: string; // The full definition/description
    source?: string; // Specific file source e.g., "Smith's"
    metadata?: any;
}

interface DictionaryEntry {
    term: string;
    definitions: string[];
}

class SearchService {
    private static instance: SearchService;

    private loading: boolean = false;
    private eastonsData: DictionaryEntry[] = [];
    private eastonsLoaded: boolean = false;

    private historyData: any[] = [];
    private historyLoaded: boolean = false;

    private constructor() { }

    public static getInstance(): SearchService {
        if (!SearchService.instance) {
            SearchService.instance = new SearchService();
        }
        return SearchService.instance;
    }

    public async ensureDB() {
        if (!this.loading) {
            this.loading = true;
            await initDB();
            this.loading = false;
        } else {
            await initDB();
        }
    }

    public async ensureScripture() { await this.ensureDB(); }
    public async ensureLexicon() { await this.ensureDB(); }

    public async ensureDictionaries() {
        if (this.eastonsLoaded) return;
        try {
            const res = await fetch('/dictionaries/EastonsBibleDictionary.json');
            if (res.ok) {
                this.eastonsData = await res.json();
                this.eastonsLoaded = true;
            } else {
                console.error("Failed to load Easton's Dictionary");
            }
        } catch (e) {
            console.error("Error loading dictionary:", e);
        }
    }

    public async ensureHistory() {
        if (this.historyLoaded) return;
        try {
            const res = await fetch('/dictionaries/Historical Events Timeline.json');
            if (res.ok) {
                this.historyData = await res.json();
                this.historyLoaded = true;
            } else {
                console.error("Failed to load Historical Timeline");
            }
        } catch (e) {
            console.error("Error loading history:", e);
        }
    }

    // --- Search Functions (Async - Auto Init) ---

    public async searchAll(query: string): Promise<GlobalSearchResult[]> {
        await Promise.all([
            this.ensureDB(),
            this.ensureDictionaries(),
            this.ensureHistory()
        ]);

        return [
            ...this.searchScriptureSync(query),
            ...this.searchLexiconSync(query),
            ...this.searchDictionariesSync(query),
            ...this.searchHistorySync(query)
        ];
    }

    public async searchScripture(query: string): Promise<GlobalSearchResult[]> {
        await this.ensureDB();
        return this.searchScriptureSync(query);
    }

    public async searchLexicon(query: string): Promise<GlobalSearchResult[]> {
        await this.ensureDB();
        return this.searchLexiconSync(query);
    }

    public async searchDictionaries(query: string): Promise<GlobalSearchResult[]> {
        await this.ensureDictionaries();
        return this.searchDictionariesSync(query);
    }

    public async searchHistory(query: string): Promise<GlobalSearchResult[]> {
        await this.ensureHistory();
        return this.searchHistorySync(query);
    }

    // --- Search Functions (Sync - Assumes DB Ready) ---

    public searchScriptureSync(query: string): GlobalSearchResult[] {
        const verses = searchVerses(query);
        return verses.map(v => ({
            id: `${v.book_name} ${v.chapter}:${v.verse_number}`,
            type: 'scripture',
            title: `${v.book_name} ${v.chapter}:${v.verse_number}`,
            subtitle: v.version_id,
            content: v.text.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(),
            source: 'Bible'
        }));
    }

    public searchLexiconSync(query: string): GlobalSearchResult[] {
        const results = searchStrongs(query);
        return results.map(entry => ({
            id: entry.id,
            type: 'lexicon',
            title: `${entry.id} - ${entry.lemma}`,
            subtitle: entry.transliteration || "",
            content: `**Definition:** ${entry.definition || ''}\n\n**Usage:** ${entry.usage || ''}`,
            source: entry.type === 'hebrew' || entry.id.startsWith('H') ? "Hebrew Lexicon" : "Greek Lexicon"
        }));
    }

    public searchDictionariesSync(query: string): GlobalSearchResult[] {
        if (!query || query.length < 2) return [];
        const q = query.toLowerCase();

        // Filter in-memory JSON
        const matches = this.eastonsData.filter(d =>
            d.term.toLowerCase().includes(q)
        );

        // Sort: exact match -> starts with -> contains
        matches.sort((a, b) => {
            const aTerm = a.term.toLowerCase();
            const bTerm = b.term.toLowerCase();
            const aStarts = aTerm.startsWith(q);
            const bStarts = bTerm.startsWith(q);

            if (aStarts && !bStarts) return -1;
            if (!aStarts && bStarts) return 1;
            return aTerm.length - bTerm.length;
        });

        const limited = matches.slice(0, 50);

        return limited.map(item => ({
            id: `Easton-${item.term}`,
            type: 'dictionary',
            title: item.term,
            subtitle: "Easton's Bible Dictionary",
            content: item.definitions.join('\n\n'),
            source: "Easton's Bible Dictionary"
        }));
    }

    public searchHistorySync(query: string): GlobalSearchResult[] {
        // Note: keeping sync for now as data is loaded.
        if (!query || query.length < 2) return [];
        const q = query.toLowerCase();

        // The JSON keys might have BOM, so accessing by loose matching or known structure
        const matches = this.historyData.filter(d =>
            (d.event_name && d.event_name.toLowerCase().includes(q)) ||
            (d.event_description && d.event_description.toLowerCase().includes(q))
        );

        const limited = matches.slice(0, 50);

        return limited.map(h => ({
            id: h["\ufeffevent_id"] || h.event_id || `hist-${Math.random()}`,
            type: 'history',
            title: h.event_name,
            subtitle: h.event_year_ah ? `${h.event_year_ah} AH (${h.bce_year} BCE)` : (h.bce_year ? `${h.bce_year} BCE` : ""),
            content: h.event_description,
            source: "Historical Timeline"
        }));
    }

    // --- Browse Functions ---

    public async browseLexicon(limit: number = 50, offset: number = 0): Promise<GlobalSearchResult[]> {
        await this.ensureDB();
        const results = getStrongsEntries(limit, offset);
        return results.map(entry => ({
            id: entry.id,
            type: 'lexicon',
            title: `${entry.id} - ${entry.lemma}`,
            subtitle: entry.transliteration || "",
            content: `**Definition:** ${entry.definition || ''}\n\n**Usage:** ${entry.usage || ''}`,
            source: entry.type === 'hebrew' || entry.id.startsWith('H') ? "Hebrew Lexicon" : "Greek Lexicon"
        }));
    }

    public async browseDictionaries(limit: number = 50, offset: number = 0): Promise<GlobalSearchResult[]> {
        await this.ensureDictionaries();
        const results = this.eastonsData.slice(offset, offset + limit);
        return results.map(item => ({
            id: `Easton-${item.term}`,
            type: 'dictionary',
            title: item.term,
            subtitle: "Easton's Bible Dictionary",
            content: item.definitions.join('\n\n'),
            source: "Easton's Bible Dictionary"
        }));
    }

    public async browseHistory(limit: number = 50): Promise<GlobalSearchResult[]> {
        await this.ensureHistory();
        const results = this.historyData.slice(0, limit);
        return results.map(h => ({
            id: h["\ufeffevent_id"] || h.event_id || `hist-${Math.random()}`,
            type: 'history',
            title: h.event_name,
            subtitle: h.event_year_ah ? `${h.event_year_ah} AH (${h.bce_year} BCE)` : (h.bce_year ? `${h.bce_year} BCE` : ""),
            content: h.event_description,
            source: "Historical Timeline"
        }));
    }
}

export const searchService = SearchService.getInstance();
