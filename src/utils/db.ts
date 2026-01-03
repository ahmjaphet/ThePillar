import initSqlJs, { Database, SqlJsStatic } from 'sql.js';

let db: Database | null = null;
let SQL: SqlJsStatic | null = null;
let initPromise: Promise<Database | null> | null = null;


export const initDB = async (): Promise<Database | null> => {
    if (db) return db;
    if (initPromise) return initPromise;

    initPromise = (async () => {
        try {
            if (!SQL) {
                SQL = await initSqlJs({
                    // Point to the public folder where we copied the file
                    locateFile: file => `/${file}`
                });
            }

            // Try to load from IndexedDB first
            const DB_NAME = 'BibleAppDB';
            const STORE_NAME = 'files';
            const KEY = 'bible.sqlite';
            const VERSION_KEY = 'bible_version';
            const CURRENT_VERSION = '1.0'; // Increment this to force re-download

            let cachedData: Uint8Array | null = null;

            try {
                // Determine if we have it cached
                const idb = await new Promise<IDBDatabase>((resolve, reject) => {
                    const req = indexedDB.open(DB_NAME, 1);
                    req.onupgradeneeded = (e) => {
                        const db = (e.target as IDBOpenDBRequest).result;
                        if (!db.objectStoreNames.contains(STORE_NAME)) {
                            db.createObjectStore(STORE_NAME);
                        }
                    };
                    req.onsuccess = () => resolve(req.result);
                    req.onerror = () => reject(req.error);
                });

                const tx = idb.transaction(STORE_NAME, 'readonly');
                const store = tx.objectStore(STORE_NAME);

                // key1: bible.sqlite, key2: version
                const fileReq = store.get(KEY);
                const verReq = store.get(VERSION_KEY);

                await new Promise<void>((resolve) => {
                    tx.oncomplete = () => resolve();
                    tx.onerror = () => resolve(); // proceed even if error
                });

                if (fileReq.result && verReq.result === CURRENT_VERSION) {
                    console.log("Loading DB from IndexedDB cache...");
                    cachedData = fileReq.result as Uint8Array;
                }

                idb.close();
            } catch (e) {
                console.warn("IndexedDB access failed, falling back to network", e);
            }

            if (cachedData) {
                db = new SQL.Database(cachedData);
            } else {
                console.log("Fetching DB from network...");
                const response = await fetch('/bible.sqlite');
                if (!response.ok) throw new Error(`Failed to fetch database: ${response.statusText}`);

                const buf = await response.arrayBuffer();
                const u8 = new Uint8Array(buf);

                db = new SQL.Database(u8);

                // Cache it
                try {
                    const idb = await new Promise<IDBDatabase>((resolve, reject) => {
                        const req = indexedDB.open(DB_NAME, 1);
                        req.onsuccess = () => resolve(req.result);
                        req.onerror = () => reject(req.error);
                    });

                    const tx = idb.transaction(STORE_NAME, 'readwrite');
                    const store = tx.objectStore(STORE_NAME);
                    store.put(u8, KEY);
                    store.put(CURRENT_VERSION, VERSION_KEY);
                    console.log("Database cached to IndexedDB");
                    idb.close();
                } catch (e) {
                    console.warn("Failed to cache DB to IndexedDB", e);
                }
            }

            console.log("Database initialized successfully");
            return db;
        } catch (err) {
            console.error("Failed to initialize DB:", err);
            // Reset promise so we can try again
            initPromise = null;
            return null;
        }
    })();

    return initPromise;
};

export const getDB = () => db;

export interface VerseResult {
    book_id: number;
    chapter: number;
    verse_number: number;
    text: string;
    version_id: string; // abbreviation from translations table
}

export interface StrongsResult {
    id: string;
    lemma: string;
    transliteration: string;
    pronunciation: string;
    definition: string;
    usage: string;
    origin: string;
    type: string;
    crossReferences?: string[];
}

export interface MorphResult {
    book_id: number;
    chapter: number;
    verse: number;
    word_index: number;
    text: string;
    lemma: string;
    morph_code: string;
}

export interface HistoryResult {
    event_id: string;
    event_name: string;
    event_description: string;
    event_year_ah: string;
    bce_year: string;
    refs: string;
}

export const getBooks = () => {
    if (!db) return [];
    try {
        const res = db.exec("SELECT * FROM books ORDER BY id");
        if (res.length > 0) {
            const cols = res[0].columns;
            return res[0].values.map(row => {
                const r: any = {};
                cols.forEach((c, i) => r[c] = row[i]);
                return r;
            });
        }
        return [];
    } catch (e) {
        console.error("Error getting books", e);
        return [];
    }
};

export const getTranslations = () => {
    if (!db) return [];
    try {
        const res = db.exec("SELECT * FROM translations");
        if (res.length > 0) {
            const cols = res[0].columns;
            return res[0].values.map(row => {
                const r: any = {};
                cols.forEach((c, i) => r[c] = row[i]);
                return r;
            });
        }
        return [];
    } catch (e) {
        console.error("Error getting translations", e);
        return [];
    }
};

export const queryVerses = (bookId: number, chapter: number, versions?: string[]): VerseResult[] => {
    if (!db) return [];

    let query = `
        SELECT v.book_id, v.chapter, v.verse_number, v.text, t.abbreviation as version_id 
        FROM verses v
        JOIN translations t ON v.translation_id = t.id
        WHERE v.book_id = $bookId AND v.chapter = $chapter
    `;
    const params: any = { $bookId: bookId, $chapter: chapter };

    if (versions && versions.length > 0) {
        const placeholders = versions.map((_, i) => `$v${i}`).join(',');
        query += ` AND t.abbreviation IN (${placeholders})`;
        versions.forEach((v, i) => params[`$v${i}`] = v);
    } else {
        // Default to KJV if empty is redundant if handled by caller, but good practice
        // query += ` AND t.abbreviation = 'KJV'`; 
    }

    query += ` ORDER BY v.verse_number, t.id`;

    try {
        const stmt = db.prepare(query);
        stmt.bind(params);
        const results: VerseResult[] = [];
        while (stmt.step()) {
            results.push(stmt.getAsObject() as any);
        }
        stmt.free();
        return results;
    } catch (e) {
        console.error("Query Error", e);
        return [];
    }
};

export const searchVerses = (query: string): (VerseResult & { book_name?: string })[] => {
    if (!db || !query || query.length < 3) return [];
    try {
        const stmt = db.prepare(`
            SELECT v.book_id, v.chapter, v.verse_number, v.text, t.abbreviation as version_id, b.name as book_name
            FROM verses v
            JOIN books b ON v.book_id = b.id
            JOIN translations t ON v.translation_id = t.id
            WHERE v.text LIKE $q AND t.abbreviation = 'KJV'
            LIMIT 20
        `);
        stmt.bind({ $q: `%${query}%` });
        const results: any[] = [];
        while (stmt.step()) {
            results.push(stmt.getAsObject());
        }
        stmt.free();
        return results;
    } catch (e) {
        console.error("Verse Search Error", e);
        return [];
    }
};

export const getStrongsDefinition = (id: string): StrongsResult | null => {
    if (!db) return null;
    try {
        const stmt = db.prepare(`
            SELECT 
                id,
                definition,
                usage,
                transliteration,
                pronunciation,
                lemma,
                origin
            FROM strongs WHERE id = $id
        `);
        stmt.bind({ $id: id });
        let res: StrongsResult | null = null;
        if (stmt.step()) {
            res = stmt.getAsObject() as any;
        }
        stmt.free();

        if (res) {
            const rawId = id; // e.g. H7225 or G1

            // Calculate padded ID
            // Hebrew is usually 5 digits (H07225), Greek 4 (G1063)? Or variable.
            // We'll try standard paddings.
            let paddedId = rawId;
            const type = rawId.charAt(0);
            const num = rawId.substring(1);
            if (type === 'H') {
                paddedId = 'H' + num.padStart(5, '0');
            } else if (type === 'G') {
                paddedId = 'G' + num.padStart(4, '0');
            }

            const verseStmt = db.prepare(`
                SELECT v.book_id, v.chapter, v.verse_number, b.name as book_name
                FROM verses v
                JOIN books b ON v.book_id = b.id
                JOIN translations t ON v.translation_id = t.id
                WHERE (
                    v.text LIKE $tag1 OR 
                    v.text LIKE $tag2 OR 
                    v.text LIKE $tag3 OR 
                    v.text LIKE $tag4
                ) 
                AND t.abbreviation = 'KJV'
                LIMIT 20
            `);

            // Match boundaries: strong:ID" or strong:ID<space>
            verseStmt.bind({
                $tag1: `%strong:${rawId}"%`,
                $tag2: `%strong:${rawId} %`,
                $tag3: `%strong:${paddedId}"%`,
                $tag4: `%strong:${paddedId} %`
            });

            const refs: string[] = [];
            while (verseStmt.step()) {
                const row = verseStmt.getAsObject();
                // @ts-ignore
                refs.push(`${row.book_name} ${row.chapter}:${row.verse_number}`);
            }
            verseStmt.free();

            (res as any).crossReferences = refs;
        }

        return res;
    } catch (e) {
        console.error("Strongs Query Error", e);
        return null;
    }
};

export const getMorphology = (bookId: number, chapter: number): MorphResult[] => {
    if (!db) return [];
    try {
        const stmt = db.prepare("SELECT * FROM morphology WHERE book_id = $bookId AND chapter = $chapter ORDER BY verse, word_index");
        stmt.bind({ $bookId: bookId, $chapter: chapter });
        const results: MorphResult[] = [];
        while (stmt.step()) {
            results.push(stmt.getAsObject() as any);
        }
        stmt.free();
        return results;
    } catch (e) {
        console.error("Morph Query Error", e);
        return [];
    }
};

export const searchDictionaries = (query: string): { dictionary_id: string, word: string, definition: string }[] => {
    if (!db || !query || query.length < 2) return [];
    try {
        const stmt = db.prepare(`
            SELECT * FROM dictionaries 
            WHERE (word LIKE $q OR definition LIKE $q)
            AND dictionary_id IN ('SmithBibleDictionary', 'EastonsBibleDictionary', 'NavesTopicalDictionary')
            ORDER BY 
              CASE 
                WHEN word LIKE $qStart THEN 1
                WHEN word LIKE $q THEN 2
                ELSE 3
              END ASC,
              length(word) ASC
            LIMIT 50
        `);

        stmt.bind({
            $q: `%${query}%`,
            $qStart: `${query}%`
        });

        const results: any[] = [];
        while (stmt.step()) {
            results.push(stmt.getAsObject());
        }
        stmt.free();
        return results;
    } catch (e) {
        console.error("Dict Search Error", e);
        return [];
    }
};

export const searchHistory = (query: string): HistoryResult[] => {
    if (!db || !query || query.length < 2) return [];
    try {
        const stmt = db.prepare(`
            SELECT * FROM history 
            WHERE event_name LIKE $q OR event_description LIKE $q
            ORDER BY 
              CASE 
                WHEN event_name LIKE $qStart THEN 1
                WHEN event_name LIKE $q THEN 2
                ELSE 3
              END ASC
            LIMIT 50
        `);
        stmt.bind({
            $q: `%${query}%`,
            $qStart: `${query}%`
        });

        const results: any[] = [];
        while (stmt.step()) {
            results.push(stmt.getAsObject());
        }
        stmt.free();
        return results;
    } catch (e) {
        console.error("History Search Error", e);
        return [];
    }
};

export const searchStrongs = (query: string): StrongsResult[] => {
    if (!db || !query || query.length < 2) return [];
    try {
        const stmt = db.prepare(`
            SELECT * FROM strongs 
            WHERE id LIKE $q OR lemma LIKE $q OR definition LIKE $q
            LIMIT 20
        `);
        stmt.bind({ $q: `%${query}%` });
        const results: StrongsResult[] = [];
        while (stmt.step()) {
            results.push(stmt.getAsObject() as any);
        }
        stmt.free();
        return results;
    } catch (e) {
        console.error("Strongs Search Error", e);
        return [];
    }
};

export const getCrossReferences = (verseKey: string): string[] => {
    if (!db) return [];
    try {
        const stmt = db.prepare("SELECT referenced_keys FROM cross_references WHERE verse_key = $key");
        stmt.bind({ $key: verseKey });
        if (stmt.step()) {
            const row = stmt.getAsObject();
            return JSON.parse(row.referenced_keys as string);
        }
        return [];
    } catch (e) {
        console.error("Xref Query Error", e);
        return [];
    }
};

export const getReadingPlan = (name: string): any | null => {
    if (!db) return null;
    try {
        const stmt = db.prepare("SELECT data FROM reading_plans WHERE name LIKE $n");
        stmt.bind({ $n: `%${name}%` });
        if (stmt.step()) {
            const row = stmt.getAsObject();
            return JSON.parse(row.data as string);
        }
        return null;
    } catch (e) {
        console.error("Plan Query Error", e);
        return null;
    }
};

export const getDictionaryEntries = (limit: number = 50, offset: number = 0): { dictionary_id: string, word: string, definition: string }[] => {
    if (!db) return [];
    try {
        const stmt = db.prepare("SELECT * FROM dictionaries ORDER BY word LIMIT $limit OFFSET $offset");
        stmt.bind({ $limit: limit, $offset: offset });
        const results: any[] = [];
        while (stmt.step()) {
            results.push(stmt.getAsObject());
        }
        stmt.free();
        return results;
    } catch (e) {
        console.error("Browse Dict Error", e);
        return [];
    }
};

export const getHistoryEntries = (limit: number = 50): HistoryResult[] => {
    if (!db) return [];
    try {
        const stmt = db.prepare("SELECT * FROM history ORDER BY event_year_ah LIMIT $limit");
        stmt.bind({ $limit: limit });
        const results: any[] = [];
        while (stmt.step()) {
            results.push(stmt.getAsObject());
        }
        stmt.free();
        return results;
    } catch (e) {
        console.error("Browse History Error", e);
        return [];
    }
};

export const getStrongsEntries = (limit: number = 50, offset: number = 0): StrongsResult[] => {
    if (!db) return [];
    try {
        const stmt = db.prepare("SELECT * FROM strongs ORDER BY id LIMIT $limit OFFSET $offset");
        stmt.bind({ $limit: limit, $offset: offset });
        const results: StrongsResult[] = [];
        while (stmt.step()) {
            results.push(stmt.getAsObject() as any);
        }
        stmt.free();
        return results;
    } catch (e) {
        console.error("Browse Strongs Error", e);
        return [];
    }
};
