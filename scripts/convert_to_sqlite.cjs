const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '../public/bible.sqlite');
// Delete existing DB if it exists to start fresh
if (fs.existsSync(DB_PATH)) {
    fs.unlinkSync(DB_PATH);
}

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

// 1. Create Tables
db.exec(`
    CREATE TABLE IF NOT EXISTS books (
        id INTEGER PRIMARY KEY,
        name TEXT UNIQUE,
        testament TEXT
    );

    CREATE TABLE IF NOT EXISTS versions (
        id TEXT PRIMARY KEY,
        name TEXT
    );

    CREATE TABLE IF NOT EXISTS verses (
        version_id TEXT,
        book_id INTEGER,
        chapter INTEGER,
        verse INTEGER,
        text TEXT,
        PRIMARY KEY (version_id, book_id, chapter, verse),
        FOREIGN KEY(version_id) REFERENCES versions(id),
        FOREIGN KEY(book_id) REFERENCES books(id)
    );

    CREATE TABLE IF NOT EXISTS strongs (
        id TEXT PRIMARY KEY,
        lemma TEXT,
        transliteration TEXT,
        pronunciation TEXT,
        definition TEXT,
        usage TEXT,
        origin TEXT,
        type TEXT -- 'greek' or 'hebrew'
    );

    CREATE TABLE IF NOT EXISTS dictionaries (
        dictionary_id TEXT,
        word TEXT,
        definition TEXT,
        PRIMARY KEY (dictionary_id, word)
    );

    CREATE TABLE IF NOT EXISTS cross_references (
        verse_key TEXT PRIMARY KEY,
        referenced_keys TEXT -- JSON array
    );

    CREATE TABLE IF NOT EXISTS morphology (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        book_id INTEGER,
        chapter INTEGER,
        verse INTEGER,
        word_index INTEGER,
        text TEXT,
        lemma TEXT,
        morph_code TEXT,
        original_code TEXT,
        FOREIGN KEY(book_id) REFERENCES books(id)
    );

    CREATE INDEX IF NOT EXISTS idx_verses_loc ON verses(book_id, chapter);
    CREATE INDEX IF NOT EXISTS idx_morph_loc ON morphology(book_id, chapter, verse);
`);

const BIBLES_DIR = path.join(__dirname, '../bibles');
const DICT_DIR = path.join(__dirname, '../dictionaries');
const MORPH_DIR = path.join(__dirname, '../morphology');

// Canonical Books Map (Name -> ID)
const BOOK_MAP = {};
const CANONICAL_BOOKS = [
    { id: 1, name: 'Genesis', testament: 'OT' },
    { id: 2, name: 'Exodus', testament: 'OT' },
    { id: 3, name: 'Leviticus', testament: 'OT' },
    { id: 4, name: 'Numbers', testament: 'OT' },
    { id: 5, name: 'Deuteronomy', testament: 'OT' },
    { id: 6, name: 'Joshua', testament: 'OT' },
    { id: 7, name: 'Judges', testament: 'OT' },
    { id: 8, name: 'Ruth', testament: 'OT' },
    { id: 9, name: '1 Samuel', testament: 'OT' },
    { id: 10, name: '2 Samuel', testament: 'OT' },
    { id: 11, name: '1 Kings', testament: 'OT' },
    { id: 12, name: '2 Kings', testament: 'OT' },
    { id: 13, name: '1 Chronicles', testament: 'OT' },
    { id: 14, name: '2 Chronicles', testament: 'OT' },
    { id: 15, name: 'Ezra', testament: 'OT' },
    { id: 16, name: 'Nehemiah', testament: 'OT' },
    { id: 17, name: 'Esther', testament: 'OT' },
    { id: 18, name: 'Job', testament: 'OT' },
    { id: 19, name: 'Psalms', testament: 'OT' },
    { id: 20, name: 'Proverbs', testament: 'OT' },
    { id: 21, name: 'Ecclesiastes', testament: 'OT' },
    { id: 22, name: 'Song of Solomon', testament: 'OT' },
    { id: 23, name: 'Isaiah', testament: 'OT' },
    { id: 24, name: 'Jeremiah', testament: 'OT' },
    { id: 25, name: 'Lamentations', testament: 'OT' },
    { id: 26, name: 'Ezekiel', testament: 'OT' },
    { id: 27, name: 'Daniel', testament: 'OT' },
    { id: 28, name: 'Hosea', testament: 'OT' },
    { id: 29, name: 'Joel', testament: 'OT' },
    { id: 30, name: 'Amos', testament: 'OT' },
    { id: 31, name: 'Obadiah', testament: 'OT' },
    { id: 32, name: 'Jonah', testament: 'OT' },
    { id: 33, name: 'Micah', testament: 'OT' },
    { id: 34, name: 'Nahum', testament: 'OT' },
    { id: 35, name: 'Habakkuk', testament: 'OT' },
    { id: 36, name: 'Zephaniah', testament: 'OT' },
    { id: 37, name: 'Haggai', testament: 'OT' },
    { id: 38, name: 'Zechariah', testament: 'OT' },
    { id: 39, name: 'Malachi', testament: 'OT' },
    { id: 40, name: 'Matthew', testament: 'NT' },
    { id: 41, name: 'Mark', testament: 'NT' },
    { id: 42, name: 'Luke', testament: 'NT' },
    { id: 43, name: 'John', testament: 'NT' },
    { id: 44, name: 'Acts', testament: 'NT' },
    { id: 45, name: 'Romans', testament: 'NT' },
    { id: 46, name: '1 Corinthians', testament: 'NT' },
    { id: 47, name: '2 Corinthians', testament: 'NT' },
    { id: 48, name: 'Galatians', testament: 'NT' },
    { id: 49, name: 'Ephesians', testament: 'NT' },
    { id: 50, name: 'Philippians', testament: 'NT' },
    { id: 51, name: 'Colossians', testament: 'NT' },
    { id: 52, name: '1 Thessalonians', testament: 'NT' },
    { id: 53, name: '2 Thessalonians', testament: 'NT' },
    { id: 54, name: '1 Timothy', testament: 'NT' },
    { id: 55, name: '2 Timothy', testament: 'NT' },
    { id: 56, name: 'Titus', testament: 'NT' },
    { id: 57, name: 'Philemon', testament: 'NT' },
    { id: 58, name: 'Hebrews', testament: 'NT' },
    { id: 59, name: 'James', testament: 'NT' },
    { id: 60, name: '1 Peter', testament: 'NT' },
    { id: 61, name: '2 Peter', testament: 'NT' },
    { id: 62, name: '1 John', testament: 'NT' },
    { id: 63, name: '2 John', testament: 'NT' },
    { id: 64, name: '3 John', testament: 'NT' },
    { id: 65, name: 'Jude', testament: 'NT' },
    { id: 66, name: 'Revelation', testament: 'NT' }
];

const insertBook = db.prepare('INSERT OR IGNORE INTO books (id, name, testament) VALUES (@id, @name, @testament)');
const insertBookTrx = db.transaction((books) => {
    for (const b of books) {
        insertBook.run(b);
        BOOK_MAP[b.name] = b.id;
    }
});
insertBookTrx(CANONICAL_BOOKS);
console.log('Books seeded.');

// 2. Process Bibles
const insertVersion = db.prepare('INSERT OR REPLACE INTO versions (id, name) VALUES (?, ?)');
const insertVerse = db.prepare('INSERT INTO verses (version_id, book_id, chapter, verse, text) VALUES (@version_id, @book_id, @chapter, @verse, @text)');

const processBibles = () => {
    const files = fs.readdirSync(BIBLES_DIR).filter(f => f.endsWith('.json') && f !== 'cross_references.json');

    for (const file of files) {
        console.log(`Processing ${file}...`);
        const content = fs.readFileSync(path.join(BIBLES_DIR, file), 'utf-8');
        const data = JSON.parse(content);

        // Infer version ID from filename (e.g. "KJV.json" -> "KJV")
        const versionId = path.parse(file).name;
        const versionName = data.metadata?.name || versionId;

        insertVersion.run(versionId, versionName);

        const verseBuffer = [];

        // Function to transform XML-like tags to simple text + strongs
        const transformText = (text) => {
            if (!text || !text.includes('<')) return text;

            // Remove simple inline tags we don't need
            let t = text.replace(/<note[^>]*>.*?<\/note>/g, '')
                .replace(/<milestone[^>]*\/>/g, '')
                .replace(/<chapter[^>]*\/>/g, '');

            // Handle added words - strip tags but keep text
            t = t.replace(/<transChange[^>]*>(.*?)<\/transChange>/g, '$1');

            // Handle Strongs: <w lemma="strong:H0123">Word</w> -> Word <H123>
            t = t.replace(/<w[^>]*lemma="([^"]+)"[^>]*>(.*?)<\/w>/g, (match, lemmaAttr, content) => {
                const strongs = [];
                const parts = lemmaAttr.split(' ');
                parts.forEach(p => {
                    if (p.startsWith('strong:')) {
                        let num = p.replace('strong:', '');
                        // Remove leading zeros for consistency: H07225 -> H7225
                        if (num.length > 2 && /[GH]0+/.test(num)) {
                            const code = num.charAt(0);
                            const number = parseInt(num.slice(1), 10);
                            num = code + number;
                        }
                        strongs.push(num);
                    }
                });

                const tags = strongs.map(s => `<${s}>`).join('');
                return `${content} ${tags}`; // Space before tag ensures separation
            });

            // Cleanup
            return t.replace(/\s+/g, ' ').trim();
        };

        if (Array.isArray(data)) {
            // New Format (KJV Strongs)
            console.log(`Detected flat array structure for ${file}`);
            for (const v of data) {
                // Normalize Book Names (Roman to Arabic, etc)
                let bookName = v.book;
                const nameMap = {
                    'I Samuel': '1 Samuel', 'II Samuel': '2 Samuel',
                    'I Kings': '1 Kings', 'II Kings': '2 Kings',
                    'I Chronicles': '1 Chronicles', 'II Chronicles': '2 Chronicles',
                    'I Corinthians': '1 Corinthians', 'II Corinthians': '2 Corinthians',
                    'I Thessalonians': '1 Thessalonians', 'II Thessalonians': '2 Thessalonians',
                    'I Timothy': '1 Timothy', 'II Timothy': '2 Timothy',
                    'I Peter': '1 Peter', 'II Peter': '2 Peter',
                    'I John': '1 John', 'II John': '2 John', 'III John': '3 John',
                    'Revelation of John': 'Revelation'
                };
                if (nameMap[bookName]) bookName = nameMap[bookName];

                const bookId = BOOK_MAP[bookName];
                if (!bookId) {
                    // console.warn(`Skipping unknown book: ${v.book}`);
                    continue;
                }

                const transformedText = transformText(v.text);

                verseBuffer.push({
                    version_id: versionId,
                    book_id: bookId,
                    chapter: v.chapter,
                    verse: v.verse,
                    text: transformedText
                });
            }

        } else if (data.books) {
            // Standard Format
            for (const book of data.books) {
                const bookId = BOOK_MAP[book.name];
                if (!bookId) continue;

                for (const chap of book.chapters) {
                    for (const v of chap.verses) {
                        const transformedText = transformText(v.text);

                        verseBuffer.push({
                            version_id: versionId,
                            book_id: bookId,
                            chapter: chap.number,
                            verse: v.number,
                            text: transformedText
                        });
                    }
                }
            }
        } else {
            console.warn(`Skipping ${file}: Unknown structure.`);
            continue;
        }

        const insertMany = db.transaction((verses) => {
            for (const v of verses) insertVerse.run(v);
        });
        insertMany(verseBuffer);
        console.log(`Inserted ${verseBuffer.length} verses for ${versionId}`);
    }
};

// 3. Process Dictionaries
const insertStrongs = db.prepare(`
    INSERT OR REPLACE INTO strongs (id, lemma, transliteration, pronunciation, definition, usage, origin, type)
    VALUES (@id, @lemma, @transliteration, @pronunciation, @definition, @usage, @origin, @type)
`);

const insertDict = db.prepare('INSERT OR REPLACE INTO dictionaries (dictionary_id, word, definition) VALUES (@dictionary_id, @word, @definition)');

const processDictionaries = () => {
    if (!fs.existsSync(DICT_DIR)) {
        console.warn("Dictionaries directory not found. Skipping.");
        return;
    }
    const files = fs.readdirSync(DICT_DIR).filter(f => f.endsWith('.json'));

    // Create history table here just in case
    db.exec(`
      CREATE TABLE IF NOT EXISTS history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        event_year_ah TEXT,
        bce_year TEXT,
        event_name TEXT,
        description TEXT,
        refs TEXT
      );
    `);

    const insertHistory = db.prepare(`
      INSERT INTO history (event_year_ah, bce_year, event_name, description, refs) 
      VALUES (@event_year_ah, @bce_year, @event_name, @description, @refs)
    `);

    for (const file of files) {
        console.log(`Processing Dictionary ${file}...`);

        // Special Case: Historical Events Timeline
        if (file === 'Historical Events Timeline.json') {
            const content = fs.readFileSync(path.join(DICT_DIR, file), 'utf-8');
            const data = JSON.parse(content);

            db.transaction(() => {
                for (const item of data) {
                    insertHistory.run({
                        event_year_ah: item.event_year_ah || '',
                        bce_year: item.bce_year || '',
                        event_name: item.event_name || '',
                        description: item.event_description || '',
                        refs: item.event_reference_id || ''
                    });
                }
            })();
            console.log(`Inserted ${data.length} historical events.`);
            continue;
        }

        const content = fs.readFileSync(path.join(DICT_DIR, file), 'utf-8');
        const data = JSON.parse(content);
        const fileName = path.parse(file).name;

        if (fileName.startsWith('strongs_')) {
            const type = fileName.includes('greek') ? 'greek' : 'hebrew';
            const entries = [];

            for (const [key, val] of Object.entries(data)) {
                entries.push({
                    id: key,
                    lemma: val.lemma,
                    transliteration: val.translit,
                    pronunciation: '',
                    definition: val.strongs_def || val.definition,
                    usage: val.kjv_def,
                    origin: val.derivation,
                    type: type
                });
            }

            const insertMany = db.transaction((items) => {
                for (const i of items) insertStrongs.run(i);
            });
            insertMany(entries);
            console.log(`Inserted ${entries.length} Strong's entries for ${type}`);

        } else {
            // General Dictionaries (Smith, Easton, Nave's)
            // Check for array format
            const entries = [];

            if (Array.isArray(data)) {
                for (const item of data) {
                    let word = '';
                    let def = '';

                    if (item.term && item.definitions) {
                        // Smith / Easton style
                        word = item.term;
                        def = Array.isArray(item.definitions) ? item.definitions.join('\n') : item.definitions;
                    } else if (item.subject && (item.entry || item.section)) {
                        // Nave's style
                        // Filter out "25; 1CH..." type subjects if possible, or just ingest all
                        // For Nave's, the subject is the word.
                        if (/^[0-9; ]+$/.test(item.subject)) {
                            // Skip garbage subjects or append to previous if we had state (skipping for now to avoid "Word: 25")
                            continue;
                        }
                        word = item.subject;
                        def = `${item.section || ''} ${item.entry || ''}`.trim();
                    } else {
                        // Fallback
                        word = item.term || item.word || item.subject || 'Unknown';
                        def = JSON.stringify(item);
                    }

                    if (word && word !== 'Unknown') {
                        entries.push({
                            dictionary_id: fileName,
                            word: word,
                            definition: def
                        });
                    }
                }
            } else {
                // Legacy Object format
                for (const [key, val] of Object.entries(data)) {
                    let def = '';
                    if (typeof val === 'string') def = val;
                    else if (val.definition) def = val.definition;
                    else def = JSON.stringify(val);

                    entries.push({
                        dictionary_id: fileName,
                        word: key,
                        definition: def
                    });
                }
            }

            const insertMany = db.transaction((items) => {
                for (const i of items) insertDict.run(i);
            });
            insertMany(entries);
            console.log(`Inserted ${entries.length} entries for ${fileName}`);
        }
    }
};

// 4. Cross References
const processCrossRefs = () => {
    const xrefPath = path.join(BIBLES_DIR, 'cross_references.json');
    if (fs.existsSync(xrefPath)) {
        console.log('Processing Cross References...');
        const data = JSON.parse(fs.readFileSync(xrefPath, 'utf-8'));

        const insertXref = db.prepare('INSERT OR REPLACE INTO cross_references (verse_key, referenced_keys) VALUES (?, ?)');
        const insertMany = db.transaction((items) => {
            for (const [k, v] of Object.entries(items)) {
                if (k === 'From Verse' || k === 'To Verse') continue;
                insertXref.run(k, JSON.stringify(v));
            }
        });
        insertMany(data);
        console.log('Cross references inserted.');
    }
};

// 5. Morphology
const processMorphology = () => {
    console.log('Processing Morphology...');
    const langs = ['greek', 'hebrew'];

    // Hardcoded map for some filenames to Book ID if needed, but we can try to map by name
    const REVERSE_ABBR = {
        'Gen': 1, 'Exod': 2, 'Lev': 3, 'Num': 4, 'Deut': 5, 'Josh': 6, 'Judg': 7, 'Ruth': 8,
        '1Sam': 9, '2Sam': 10, '1Kings': 11, '2Kings': 12, '1Chr': 13, '2Chr': 14,
        'Ezra': 15, 'Neh': 16, 'Esth': 17, 'Job': 18, 'Ps': 19, 'Prov': 20, 'Eccl': 21,
        'Song': 22, 'Isa': 23, 'Jer': 24, 'Lam': 25, 'Ezek': 26, 'Dan': 27, 'Hos': 28,
        'Joel': 29, 'Amos': 30, 'Obad': 31, 'Jonah': 32, 'Mic': 33, 'Nah': 34, 'Hab': 35,
        'Zeph': 36, 'Hag': 37, 'Zech': 38, 'Mal': 39
    };

    const mapFilenameToBookId = (name) => {
        const base = name.replace('.json', '');

        if (/^\d+-/.test(base)) {
            const abbr = base.split('-')[1];
            if (abbr === 'Mt') return 40;
            if (abbr === 'Mk') return 41;
            if (abbr === 'Lk') return 42;
            if (abbr === 'Jn') return 43;
            if (abbr === 'Ac') return 44;
            if (abbr === 'Ro') return 45;
            if (abbr === '1Co') return 46;
            if (abbr === '2Co') return 47;
            if (abbr === 'Ga') return 48;
            if (abbr === 'Eph') return 49;
            if (abbr === 'Php') return 50;
            if (abbr === 'Col') return 51;
            if (abbr === '1Th') return 52;
            if (abbr === '2Th') return 53;
            if (abbr === '1Ti') return 54;
            if (abbr === '2Ti') return 55;
            if (abbr === 'Tit') return 56;
            if (abbr === 'Phm') return 57;
            if (abbr === 'Heb') return 58;
            if (abbr === 'Jas') return 59;
            if (abbr === '1Pe') return 60;
            if (abbr === '2Pe') return 61;
            if (abbr === '1Jn') return 62;
            if (abbr === '2Jn') return 63;
            if (abbr === '3Jn') return 64;
            if (abbr === 'Jud') return 65;
            if (abbr === 'Re') return 66;
        }
        return REVERSE_ABBR[base] || BOOK_MAP[base];
    };

    const insertMorph = db.prepare('INSERT INTO morphology (book_id, chapter, verse, word_index, text, lemma, morph_code, original_code) VALUES (@book_id, @chapter, @verse, @word_index, @text, @lemma, @morph_code, @original_code)');

    for (const lang of langs) {
        const langDir = path.join(MORPH_DIR, lang);
        if (!fs.existsSync(langDir)) continue;

        const files = fs.readdirSync(langDir).filter(f => f.endsWith('.json'));

        for (const file of files) {

            const base = file.replace('.json', '');
            let bookId = mapFilenameToBookId(base);

            if (!bookId) {
                console.warn(`Could not map morphology file ${file} to a book ID.`);
                continue;
            }

            const content = fs.readFileSync(path.join(langDir, file), 'utf-8');
            const data = JSON.parse(content);
            const batch = [];

            if (lang === 'hebrew') {
                // Structure: [Chapters][Verses][Words] -> [text, strongs, morph]
                data.forEach((chapterData, chIndex) => {
                    const chapterNum = chIndex + 1;
                    if (!Array.isArray(chapterData)) return;

                    chapterData.forEach((verseData, vIndex) => {
                        const verseNum = vIndex + 1;
                        if (!Array.isArray(verseData)) return;

                        verseData.forEach((wordData, wIndex) => {
                            // wordData is [text, strongs, morph]
                            if (!Array.isArray(wordData) || wordData.length < 3) return;

                            batch.push({
                                book_id: bookId,
                                chapter: chapterNum,
                                verse: verseNum,
                                word_index: wIndex,
                                text: wordData[0],
                                lemma: wordData[1], // Strongs info here
                                morph_code: wordData[2],
                                original_code: null
                            });
                        });
                    });
                });
            } else {
                // Greek
                data.forEach((w, index) => {
                    let wStr = w.w;
                    let ch = 0;
                    let v = 0;

                    if (typeof wStr === 'string' && wStr.length >= 6) {
                        try {
                            ch = parseInt(wStr.substring(0, 2), 10);
                            v = parseInt(wStr.substring(2, 4), 10);
                        } catch (e) { }
                    }

                    batch.push({
                        book_id: bookId,
                        chapter: ch,
                        verse: v,
                        word_index: index,
                        text: w.t,
                        lemma: w.l,
                        morph_code: w.m,
                        original_code: w.w
                    });
                });
            }

            const insertMany = db.transaction((items) => {
                for (const i of items) insertMorph.run(i);
            });
            insertMany(batch);
            console.log(`Inserted morphology for ${base} (${batch.length} words, lang: ${lang})`);
        }
    }
};

try {
    processBibles();
    processDictionaries();
    processCrossRefs();
    processMorphology();
    console.log('Database conversion complete!');
} catch (err) {
    console.error('Error during conversion:', err);
} finally {
    db.close();
}
