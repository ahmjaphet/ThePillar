import { ChapterVerse, StrongsData, RichTextWord } from '../../types';
import { getChunkFromCache, saveChunkToCache } from './chunkStorage';

// In-Memory Caches
const dictionaryCache: Record<string, any> = {};
const xrefCache: Record<string, any> = {};
const monolithCache: Record<string, any> = {};

// Helper to parse KJV XML/OSIS tags
const parseKJVXML = (text: string): RichTextWord[] => {
    let cleanText = text.replace(/<note[\s\S]*?<\/note>/g, '');
    const regex = /(<w\s+[^>]*>.*?<\/w>)|(<transChange\s+[^>]*>.*?<\/transChange>)|(<[^>]+>)/g;
    const parts = cleanText.split(regex);
    const res: RichTextWord[] = [];

    for (const part of parts) {
        if (!part) continue;
        if (part.startsWith('<w')) {
            const lemmaMatch = part.match(/lemma="([^"]*)"/);
            const contentMatch = part.match(/>(.*?)<\/w>/);

            if (contentMatch) {
                let wordText = contentMatch[1];
                let strongsId: string | undefined = undefined;
                let isDivineName = false;

                if (wordText.includes('<divineName>')) {
                    isDivineName = true;
                }
                wordText = wordText.replace(/<[^>]+>/g, '');

                if (lemmaMatch) {
                    const strongsRaw = lemmaMatch[1].match(/strong:([GH]\d+)/g);
                    if (strongsRaw) {
                        const normalizedIds = strongsRaw.map(s => {
                            const id = s.replace('strong:', '');
                            return id.replace(/([GH])0+(\d+)/, '$1$2').replace(/([GH])(\d+)/, '$1$2');
                        });
                        let validIds = normalizedIds;
                        if (normalizedIds.length > 1) {
                            validIds = normalizedIds.filter(id => id !== 'H853' && id !== 'G3588');
                            if (validIds.length === 0) validIds = normalizedIds;
                        }
                        strongsId = validIds[0];
                    }
                }

                // Capture Morphology
                let morphCode: string | undefined = undefined;
                const morphMatch = part.match(/morph="([^"]*)"/);
                if (morphMatch) {
                    // removing "strongMorph:" prefix if exists
                    morphCode = morphMatch[1].replace('strongMorph:', '');
                }

                res.push({ text: wordText, strongs: strongsId, morph: morphCode, isDivineName });
            }
        }
        else if (part.startsWith('<transChange')) {
            const contentMatch = part.match(/>(.*?)<\/transChange>/);
            if (contentMatch) {
                res.push({ text: contentMatch[1], isAdded: true });
            }
        }
        else if (part.startsWith('<')) {
            continue;
        }
        else {
            res.push({ text: part });
        }
    }
    return res;
};

const BOOK_ABBREVIATIONS: Record<string, string> = {
    'Genesis': 'Gen', 'Exodus': 'Exod', 'Leviticus': 'Lev', 'Numbers': 'Num', 'Deuteronomy': 'Deut',
    'Joshua': 'Josh', 'Judges': 'Judg', 'Ruth': 'Ruth', '1 Samuel': '1Sam', '2 Samuel': '2Sam',
    '1 Kings': '1Kgs', '2 Kings': '2Kgs', '1 Chronicles': '1Chr', '2 Chronicles': '2Chr', 'Ezra': 'Ezra',
    'Nehemiah': 'Neh', 'Esther': 'Esth', 'Job': 'Job', 'Psalms': 'Ps', 'Proverbs': 'Prov',
    'Ecclesiastes': 'Eccl', 'Song of Solomon': 'Song', 'Isaiah': 'Isa', 'Jeremiah': 'Jer',
    'Lamentations': 'Lam', 'Ezekiel': 'Ezek', 'Daniel': 'Dan', 'Hosea': 'Hos', 'Joel': 'Joel',
    'Amos': 'Amos', 'Obadiah': 'Obad', 'Jonah': 'Jonah', 'Micah': 'Mic', 'Nahum': 'Nah',
    'Habakkuk': 'Hab', 'Zephaniah': 'Zeph', 'Haggai': 'Hag', 'Zechariah': 'Zech', 'Malachi': 'Mal',
    'Matthew': 'Matt', 'Mark': 'Mark', 'Luke': 'Luke', 'John': 'John', 'Acts': 'Acts',
    'Romans': 'Rom', '1 Corinthians': '1Cor', '2 Corinthians': '2Cor', 'Galatians': 'Gal',
    'Ephesians': 'Eph', 'Philippians': 'Phil', 'Colossians': 'Col', '1 Thessalonians': '1Thess',
    '2 Thessalonians': '2Thess', '1 Timothy': '1Tim', '2 Timothy': '2Tim', 'Titus': 'Titus',
    'Philemon': 'Phlm', 'Hebrews': 'Heb', 'James': 'Jas', '1 Peter': '1Pet', '2 Peter': '2Pet',
    '1 John': '1John', '2 John': '2John', '3 John': '3John', 'Jude': 'Jude', 'Revelation': 'Rev'
};

const ABBREVIATION_TO_BOOK: Record<string, string> = Object.entries(BOOK_ABBREVIATIONS).reduce((acc, [full, abbr]) => {
    acc[abbr] = full;
    return acc;
}, {} as Record<string, string>);

export const parseReference = (ref: string): { book: string, chapter: number, verse: number } | null => {
    if (ref.includes(':')) {
        const lastSpace = ref.lastIndexOf(' ');
        const bookStr = ref.substring(0, lastSpace);
        const cv = ref.substring(lastSpace + 1);
        const [c, v] = cv.split(':');
        return {
            book: bookStr,
            chapter: parseInt(c),
            verse: parseInt(v)
        };
    }
    const parts = ref.split('.');
    if (parts.length >= 3) {
        const abbr = parts[0];
        const book = ABBREVIATION_TO_BOOK[abbr];
        if (book) {
            return {
                book,
                chapter: parseInt(parts[1]),
                verse: parseInt(parts[2])
            };
        }
    }
    return null;
};

// --- DATA ACCESS ---

async function fetchInternal(url: string): Promise<any> {
    try {
        const res = await fetch(url);
        if (res.ok) return await res.json();
    } catch (e) {
        console.warn(`Fetch failed for ${url}`);
    }
    return null;
}

export const preloadKJV = async () => {
    if (monolithCache['kjv_strongs_morph']) return;
    console.log("Preloading KJV Monolith...");
    const data = await fetchInternal('/bibles/kjv_strongs_morph.json');
    if (data) {
        monolithCache['kjv_strongs_morph'] = data;
        console.log("KJV Monolith Preloaded.");
    }
};

// Fallback logic for extraction from Monolith (Full JSON)
function extractFromMonolith(data: any, bookName: string, chapterNum: number): any[] {
    // Determine structure
    let bookData: any = null;
    let flatVerses: any[] | null = null;

    // Helper to match book name
    const matchesBook = (bName: string) => {
        if (!bName) return false;
        if (bName === bookName) return true;
        if (bookName === 'Revelation' && bName === 'Revelation of John') return true;
        if (bookName === 'Psalms' && bName === 'Psalm') return true;
        if (bookName === 'Psalm' && bName === 'Psalms') return true;
        if (bookName === 'Song of Solomon' && bName === 'Song of Songs') return true;
        if (bookName === 'Song of Songs' && bName === 'Song of Solomon') return true;
        // Roman Numerals
        if (bookName.startsWith('1 ') && bName.startsWith('I ')) return bookName.replace('1 ', 'I ') === bName;
        if (bookName.startsWith('2 ') && bName.startsWith('II ')) return bookName.replace('2 ', 'II ') === bName;
        if (bookName.startsWith('3 ') && bName.startsWith('III ')) return bookName.replace('3 ', 'III ') === bName;
        return false;
    };



    // Type 1: Object with book names as keys { "Genesis": { "1": [...] } }
    if (data[bookName] && !Array.isArray(data[bookName]) && data[bookName].chapters) {
        bookData = data[bookName];
    }
    // Type 2: Array of books [ { name: "Genesis", chapters: [...] } ]
    else if (Array.isArray(data)) {
        // Check if it's a flat list of verses or list of books
        if (data.length > 0) {
            if (data[0].book && data[0].chapter && (data[0].verse || data[0].text)) {
                // Type 5: Flat Array of Verses [ { book: "Genesis", chapter: 1, ... } ]
                flatVerses = data.filter((v: any) => (matchesBook(v.book)) && Number(v.chapter) === Number(chapterNum));
            } else {
                bookData = data.find((b: any) => matchesBook(b.name));
            }
        }
    }
    // Type 3: { books: [...] }
    else if (data.books && Array.isArray(data.books)) {
        bookData = data.books.find((b: any) => matchesBook(b.name));
    }
    // Type 4: { content: [...] } (some older formats)
    else if (data.content && Array.isArray(data.content)) {
        bookData = data.content.find((b: any) => matchesBook(b.name));
    }

    // Handle Flat Verses Type 5 directly
    if (flatVerses) {
        return flatVerses.map((v: any) => ({
            text: v.text || v.content || v,
            verse: v.verse || v.number || v.v,
        }));
    }

    if (!bookData) return [];

    let chapters = bookData.chapters;
    let verses: any[] = [];

    // Chapters can be Array or Object
    if (Array.isArray(chapters)) {
        // Assuming 1-indexed by position: chapters[0] is Ch1
        // Or checking .number property
        const ch = chapters[chapterNum - 1]; // unsafe if not ordered
        if (ch) verses = ch.verses || ch; // some formats have verses direct
        // If chapters array contains objects with 'number' property
        if (!verses.length && chapters.length > 0 && chapters[0].number) {
            const chObj = chapters.find((c: any) => c.number === chapterNum);
            if (chObj) verses = chObj.verses || [];
        } else if (!verses.length && chapters.length >= chapterNum) {
            // fallback to index
            verses = chapters[chapterNum - 1] || [];
            if (Array.isArray(verses) && 'verses' in verses && verses.verses) {
                verses = (verses as any).verses; // nested?
            }
        }
    } else if (typeof chapters === 'object') {
        verses = chapters[chapterNum] || chapters[chapterNum.toString()] || [];
    }

    // Ensure verses is array
    if (!Array.isArray(verses)) return [];

    // Normalize output: { text: "...", verse: N, number: N }
    return verses.map((v: any) => {
        const verseNum = v.verse || v.number || v.v;
        return {
            text: v.text || v.content || v,
            verse: verseNum,
            number: verseNum, // Ensure both properties exist for compatibility
        };
    });
}


export const getChapterDataAsync = async (
    bookName: string,
    chapterNum: number,
    versions: string[]
): Promise<ChapterVerse[]> => {

    const getVersionFolder = (v: string) => {
        if (v === 'KJV') return 'kjv_strongs_morph';
        if (v === 'NASB') return 'NASB_Strong';
        return v;
    };

    const safeBook = bookName.replace(/ /g, '_');
    const bookAbbr = BOOK_ABBREVIATIONS[bookName];

    // --- Cross References ---
    const fetchXRefs = async () => {
        if (!bookAbbr) return null;
        if (xrefCache[bookAbbr]) return xrefCache[bookAbbr];

        // 1. Try Chunk
        // 2. Try Monolith (cross_references.json)
        if (monolithCache['xrefs']) {
            // Extract from monolith cache? No, XRef monolith is weird structure.
            // Structure: { "Gen.1.1": [...] }
            return monolithCache['xrefs']; // Return whole object, usage looks up by key
        }

        try {
            // Only fetch Monolith (chunks do not exist)
            if (!monolithCache['xrefs']) {
                console.log("Fetching XRef Monolith...");
                const mono = await fetchInternal(`/cross_references.json`);
                if (mono) {
                    monolithCache['xrefs'] = mono;
                    return mono;
                }
            }
        } catch (e) {
            console.error("XRef fetch error", e);
        }
        return null;
    };

    const xrefPromise = fetchXRefs();


    // --- Bibles ---
    const versionPromises = versions.map(async (v) => {
        const folder = getVersionFolder(v);
        const chunkKey = `${folder}_${safeBook}_${chapterNum}`;
        const cached = await getChunkFromCache(chunkKey);
        if (cached) {
            console.log(`✓ Loaded ${v} from cache`);
            return { version: v, data: cached };
        }

        // FORCE KJV MONOLITH IF AVAILABLE
        // This ensures we avoid any chunk naming mismatch for KJV (e.g. 1 John vs I John)
        if (v === 'KJV' && monolithCache[folder]) {
            console.log("Using preloaded KJV Monolith...");
        } else {
            // 1. Try static chunk
            let data = await fetchInternal(`/bibles/${folder}/${safeBook}_${chapterNum}.json`);
            if (data && data.verses) {
                console.log(`✓ Loaded ${v} from chunk file`);
                await saveChunkToCache(chunkKey, data);
                return { version: v, data };
            }
        }


        // 2. Fallback: Monolith in public/bibles/[folder].json
        // NOTE: Folder name might differ from filename.
        // KJV -> folder "kjv_strongs_morph", file "kjv_strongs_morph.json"

        const monolithKey = folder;
        if (!monolithCache[monolithKey]) {
            console.log(`Fetching Monolith for ${v} from /bibles/${folder}.json...`);
            // Try fetching the .json file
            const mono = await fetchInternal(`/bibles/${folder}.json`);
            if (mono) {
                console.log(`✓ Loaded ${v} monolith (${Object.keys(mono).join(', ')})`);
                monolithCache[monolithKey] = mono;
            } else {
                console.error(`✗ Failed to load ${v} monolith from /bibles/${folder}.json`);
            }
        }

        if (monolithCache[monolithKey]) {
            // Extract chapter
            console.log(`Extracting ${bookName} ${chapterNum} from ${v} monolith...`);
            const verses = extractFromMonolith(monolithCache[monolithKey], bookName, chapterNum);
            console.log(`✓ Extracted ${verses.length} verses for ${v}`);
            if (verses.length > 0) {
                const chunk = { book: bookName, chapter: chapterNum, verses };
                return { version: v, data: chunk };
            } else {
                console.error(`✗ No verses extracted for ${v} - ${bookName} ${chapterNum}`);
            }
        }

        console.error(`✗ Failed to load ${v}`);
        return { version: v, data: null };
    });

    const [results, xrefs] = await Promise.all([
        Promise.all(versionPromises),
        xrefPromise
    ]);

    console.log(`\n=== Merging Results for ${bookName} ${chapterNum} ===`);
    results.forEach(({ version, data }) => {
        if (data && data.verses) {
            console.log(`  ${version}: ${data.verses.length} verses`);
        } else {
            console.log(`  ${version}: NO DATA`);
        }
    });

    // Merge logic
    const verseMap: Record<number, ChapterVerse> = {};

    results.forEach(({ version, data }) => {
        if (!data || !data.verses) {
            console.warn(`Skipping ${version} - no data or verses`);
            return;
        }

        data.verses.forEach((vObj: any) => {
            const vNum = vObj.verse || vObj.number;
            if (!vNum) {
                console.warn(`Skipping verse in ${version} - no verse number`, vObj);
                return;
            }

            if (!verseMap[vNum]) {
                // XRef lookup
                const xrefKey = `${bookAbbr}.${chapterNum}.${vNum}`;

                verseMap[vNum] = {
                    v: parseInt(vNum),
                    translations: {},
                    crossReferences: xrefs ? (xrefs[xrefKey] || []) : [],
                };
            }

            verseMap[vNum].translations[version] = vObj.text;

            if (version === 'KJV') {
                verseMap[vNum].kjvRichText = parseKJVXML(vObj.text);
            }
        });
    });

    const finalData = Object.values(verseMap).sort((a, b) => a.v - b.v);
    console.log(`\n✓ Final merged data: ${finalData.length} verses`);
    if (finalData.length > 0) {
        console.log(`  Available translations: ${Object.keys(finalData[0].translations).join(', ')}`);
    }
    console.log('===================================\n');

    return finalData;
};


export const getStrongDefinition = async (id: string): Promise<StrongsData | null> => {
    if (!id) return null;
    const typeChar = id.charAt(0).toUpperCase();
    const num = parseInt(id.substring(1));
    if (isNaN(num)) return null;
    const lang = typeChar === 'G' ? 'greek' : 'hebrew';

    // 1. Chunk loading removed - directly load monolith


    // 2. Fallback: Monolith
    const dictFile = lang === 'greek' ? 'strongs_greek.json' : 'strongs_hebrew.json';
    if (!monolithCache[dictFile]) {
        console.log(`Fetching dictionary monolith: ${dictFile}`);
        const mono = await fetchInternal(`/dictionaries/${dictFile}`);
        if (mono) monolithCache[dictFile] = mono;
    }

    if (monolithCache[dictFile]) {
        if (monolithCache[dictFile][id]) {
            return mapStrongs(id, monolithCache[dictFile][id]);
        }
    }

    return null;
};

function mapStrongs(id: string, entry: any): StrongsData {
    return {
        word: entry.lemma,
        transliteration: entry.translit || entry.xlit,
        pronunciation: entry.pronunciation || entry.pron,
        strongsNumber: id,
        definition: entry.strongs_def,
        origin: entry.derivation,
        usage: entry.kjv_def,
        crossReferences: entry.occurrences || []
    };
}


export const loadMorphology = async (book: string, chapter: number) => {
    // Re-use getChapterDataAsync for KJV and extract words
    // This leverages the Monolith fallback inside getChapterDataAsync auto-magically
    const kjvData = await getChapterDataAsync(book, chapter, ['KJV']);
    if (kjvData && kjvData.length > 0) {
        const allWords: any[] = [];
        let wordCounter = 1;
        kjvData.forEach(v => {
            if (v.kjvRichText) {
                v.kjvRichText.forEach(word => {
                    if (word.strongs) {
                        allWords.push({
                            w: wordCounter++,
                            m: word.morph || "N/A",
                            t: word.text,
                            l: word.strongs
                        });
                    } else if (word.text && word.text.trim()) {
                        wordCounter++;
                    }
                });
            }
        });
        const isNT = ['Matthew', 'Mark', 'Luke', 'John', 'Acts', 'Romans', '1 Corinthians', '2 Corinthians', 'Galatians', 'Ephesians', 'Philippians', 'Colossians', '1 Thessalonians', '2 Thessalonians', '1 Timothy', '2 Timothy', 'Titus', 'Philemon', 'Hebrews', 'James', '1 Peter', '2 Peter', '1 John', '2 John', '3 John', 'Jude', 'Revelation'].includes(book);
        return { words: allWords, lang: isNT ? 'greek' : 'hebrew' };
    }
    return null;
};

// Utils
export const AVAILABLE_VERSIONS = [
    'NKJV', 'KJV', 'NLT', 'MSG', 'AMP', 'NASB_Strong', 'YLT', 'GNB', 'ERV-EN', 'NLV'
];
export const loadBible = async () => true;
export const initStartSearch = async () => { };
export const loadCrossReferences = async () => { };
export const loadStrongsDictionary = async () => { };
