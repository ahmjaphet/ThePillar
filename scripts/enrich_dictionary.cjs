
const fs = require('fs');
const path = require('path');
const dbPath = path.join(__dirname, '../public/bible.sqlite');
const db = require('better-sqlite3')(dbPath);

const GREEK_JSON = path.join(__dirname, '../public/dictionaries/strongs_greek.json');
const HEBREW_JSON = path.join(__dirname, '../public/dictionaries/strongs_hebrew.json');

// Map book IDs to abbreviations for compactness
const BOOK_MAP = {
    1: 'Gen', 2: 'Exod', 3: 'Lev', 4: 'Num', 5: 'Deut', 6: 'Josh', 7: 'Judg', 8: 'Ruth', 9: '1Sam', 10: '2Sam',
    11: '1Kgs', 12: '2Kgs', 13: '1Chr', 14: '2Chr', 15: 'Ezra', 16: 'Neh', 17: 'Esth', 18: 'Job', 19: 'Ps', 20: 'Prov',
    21: 'Eccl', 22: 'Song', 23: 'Isa', 24: 'Jer', 25: 'Lam', 26: 'Ezek', 27: 'Dan', 28: 'Hos', 29: 'Joel', 30: 'Amos',
    31: 'Obad', 32: 'Jonah', 33: 'Mic', 34: 'Nah', 35: 'Hab', 36: 'Zeph', 37: 'Hag', 38: 'Zech', 39: 'Mal',
    40: 'Matt', 41: 'Mark', 42: 'Luke', 43: 'John', 44: 'Acts', 45: 'Rom', 46: '1Cor', 47: '2Cor', 48: 'Gal', 49: 'Eph',
    50: 'Phil', 51: 'Col', 52: '1Thess', 53: '2Thess', 54: '1Tim', 55: '2Tim', 56: 'Titus', 57: 'Phlm', 58: 'Heb', 59: 'Jas',
    60: '1Pet', 61: '2Pet', 62: '1John', 63: '2John', 64: '3John', 65: 'Jude', 66: 'Rev'
};

function generatePhonetic(transliteration) {
    if (!transliteration) return "";
    // Simple heuristic: split by vowels to simulate syllables (crude but effective for "filling" the UI)
    // Real phonetic API data would be better, but we are offline/limited.
    // e.g. "Abishua" -> "A-bi-shu-a"
    return transliteration.replace(/([aeiouy]+)/gi, '$1-').replace(/-$/, '').replace(/--/g, '-');
}

function processDictionary(filePath, prefix) {
    console.log(`Processing ${prefix} dictionary...`);
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const updates = db.prepare('UPDATE strongs SET pronunciation = ? WHERE id = ?');

    // Prepare Verse usage query
    // Finding verses where text contains <G1234>
    const usageQuery = db.prepare(`
        SELECT book_id, chapter, verse 
        FROM verses 
        WHERE text LIKE ? 
        AND version_id = 'KJV' 
        LIMIT 10
    `);

    let count = 0;
    const total = Object.keys(data).length;

    db.transaction(() => {
        for (const [id, entry] of Object.entries(data)) {
            // 1. Pronunciation
            // Use existing or generate from translit/xlit
            const sourceWord = entry.translit || entry.xlit || entry.lemma || "";
            let pronunciation = entry.pronunciation;

            if (!pronunciation) {
                pronunciation = generatePhonetic(sourceWord);
            }

            // Update JSON entry
            entry.pronunciation = pronunciation;
            entry.phonetic_spelling = pronunciation; // Requested field name

            // Update DB
            updates.run(pronunciation, id);

            // 2. Cross References (Occurrences)
            // Query DB
            const tag = `<${id}>`;
            const verses = usageQuery.all(`%${tag}%`);

            const occurrences = verses.map(v => {
                const book = BOOK_MAP[v.book_id] || v.book_id;
                return `${book} ${v.chapter}:${v.verse}`;
            });

            entry.occurrences = occurrences;

            count++;
            if (count % 1000 === 0) {
                process.stdout.write(`\rProgress: ${count}/${total}`);
            }
        }
    })();

    console.log(`\nSaving updated JSON to ${filePath}...`);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

console.log("Starting Enrichment...");
processDictionary(GREEK_JSON, 'G');
processDictionary(HEBREW_JSON, 'H');
console.log("Done!");
