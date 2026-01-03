
import Dexie, { Table } from 'dexie';
import { useState, useEffect } from 'react';

// ------------------------------------------------------------------
// Dexie Database Definition
// ------------------------------------------------------------------

export interface BibleChunk {
    id: string; // "VERSION_Book_Chapter" e.g., "NKJV_Genesis_1"
    version: string;
    book: string;
    chapter: number;
    data: any; // The verse content (nested or flat format)
    timestamp: number;
}

export class BibleCacheDatabase extends Dexie {
    chunks!: Table<BibleChunk>;

    constructor() {
        super('BibleJSONCache');
        // Define tables and indexes
        this.version(1).stores({
            chunks: 'id, [version+book+chapter]'
        });
    }
}

export const db = new BibleCacheDatabase();

// ------------------------------------------------------------------
// Fetching Logic
// ------------------------------------------------------------------

/**
 * Fetches a chapter chunk from cache or network.
 */
export const fetchChapterChunk = async (version: string, book: string, chapter: number) => {
    const chunkId = `${version}_${book}_${chapter}`;

    // 1. Check Cache
    const cached = await db.chunks.get(chunkId);
    if (cached) {
        return cached.data;
    }

    // 2. Fetch from Network (Public Folder)
    // Helper to generate variations
    const getVariations = (b: string): string[] => {
        const variations = [b]; // Try original first

        // 1 <-> I
        if (b.startsWith('1 ')) variations.push(b.replace('1 ', 'I '));
        if (b.startsWith('I ')) variations.push(b.replace('I ', '1 '));

        // 2 <-> II
        if (b.startsWith('2 ')) variations.push(b.replace('2 ', 'II '));
        if (b.startsWith('II ')) variations.push(b.replace('II ', '2 '));

        // 3 <-> III
        if (b.startsWith('3 ')) variations.push(b.replace('3 ', 'III '));
        if (b.startsWith('III ')) variations.push(b.replace('III ', '3 '));

        // Plurals and specific names
        if (b === 'Psalms') variations.push('Psalm');
        if (b === 'Psalm') variations.push('Psalms');

        if (b === 'Revelation') variations.push('Revelation of John');
        if (b === 'Revelation of John') variations.push('Revelation');

        return variations;
    };

    const bookVars = getVariations(book);
    const safeVersion = version.replace(/ /g, '_');

    let json = null;
    let successfulBookName = book;

    for (const b of bookVars) {
        try {
            const url = `/bibles/${safeVersion}/${b.replace(/ /g, ' ')}_${chapter}.json`; // NOTE: The actual file system might have spaces or underscores? 
            // Looking at file list: "1 Chronicles_1.json". So space is kept in the filename part before underscore?
            // "1 Chronicles_1.json" -> book="1 Chronicles".
            // "Revelation of John_1.json" -> book="Revelation of John".
            // "Bible App" usage might verify this.

            // Wait, standard URL encoding? "1%20Chronicles".
            // `fetch` handles simple spaces usually, but let's be safe.
            // If the server serves "1 Chronicles_1.json", asking for "1%20Chronicles_1.json" is correct.

            const res = await fetch(url);
            if (res.ok) {
                json = await res.json();
                successfulBookName = b;
                break; // Found it!
            }
        } catch (e) {
            // Ignore and try next variation
        }
    }

    if (!json) {
        // As a last resort, try just the filename if it was passed weirdly? 
        // Or return null.
        return null;
    }

    // 3. Cache it (using the ORIGINAL requested ID to ensure hits next time, 
    // or arguably we should cache under the successful one but the requester asks for specific ID)
    // Caching under the requested ID is safer for the App's consistency.
    await db.chunks.put({
        id: chunkId,
        version,
        book,
        chapter,
        data: json,
        timestamp: Date.now()
    });

    return json;
};

// ------------------------------------------------------------------
// React Hook
// ------------------------------------------------------------------

export const useBibleChunk = (version: string, book: string, chapter: number) => {
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let isMounted = true;

        if (!version || !book || !chapter) {
            setData(null);
            return;
        }

        const load = async () => {
            setLoading(true);
            setError(null);

            try {
                const result = await fetchChapterChunk(version, book, chapter);
                if (isMounted) {
                    if (result) {
                        setData(result);
                    } else {
                        setError("Content not found");
                    }
                }
            } catch (err: any) {
                if (isMounted) {
                    console.error("Chunk Load Error", err);
                    setError(err.message || "Failed to load chapter");
                    setData(null);
                }
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        load();

        return () => { isMounted = false; };
    }, [version, book, chapter]);

    return { data, loading, error };
};
