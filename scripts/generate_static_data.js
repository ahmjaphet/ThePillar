
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuration
const BIBLE_SRC_DIR = path.join(__dirname, '../bibles');
const DICT_SRC_DIR = path.join(__dirname, '../dictionaries');
const OUTPUT_DIR = path.join(__dirname, '../public');

// Ensure output directories exist
const ensureDir = (dir) => {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
};

const processBibles = () => {
    console.log('Processing Bibles...');
    if (!fs.existsSync(BIBLE_SRC_DIR)) {
        console.warn('Bible source directory not found:', BIBLE_SRC_DIR);
        return;
    }

    const files = fs.readdirSync(BIBLE_SRC_DIR).filter(f => f.endsWith('.json'));

    files.forEach(file => {
        const filePath = path.join(BIBLE_SRC_DIR, file);
        const version = path.basename(file, '.json');

        // Define version-specific output folder
        // Mapping friendly names if needed or using filename as ID
        // e.g. "kjv_strongs_morph" -> "kjv_strongs_morph"
        const versionDir = path.join(OUTPUT_DIR, 'bibles', version);
        ensureDir(versionDir);

        console.log(`  Reading ${version}...`);
        try {
            const content = fs.readFileSync(filePath, 'utf8');
            const data = JSON.parse(content);

            // Expected format: { books: [ { name: "Genesis", chapters: [ { verses: [...] } ] } ] }
            // OR flat list?
            // Let's inspect the actual structure based on typical formats.
            // Assuming the simple JSON format: { books: [...] } or array of objects.

            // Adjust logic based on actual file structure found in project analysis
            let books = [];
            if (Array.isArray(data)) {
                // Some formats might be just an array of books
                books = data;
            } else if (data.books) {
                books = data.books;
            } else if (data.metadata && data.content) {
                // Some formats might differ
                books = data.content;
            } else {
                // Try to guess or just warn
                // For "ThePillar", it seems most files might be flat books or similar
                // Let's handle the "kjv_strongs_morph.json" specifically if needed
                // It might be { "Genesis": { "1": { ... } } }
                // We will need to see one file to be sure, but let's write a robust parser

                // If top level keys are book names (Object based)
                const keys = Object.keys(data);
                if (keys.includes('Genesis')) {
                    books = keys.map(k => ({ name: k, chapters: data[k] }));
                } else {
                    console.warn(`    Unknown structure for ${version}, skipping.`);
                    return;
                }
            }

            books.forEach(book => {
                let bookName = book.name;
                // Handle Object based chapters if chapters is not array
                let chapters = book.chapters;

                // If chapters is an object { "1": [...], "2": [...] }
                if (!Array.isArray(chapters) && typeof chapters === 'object') {
                    // Convert to array-like handling or just iterate keys
                    Object.keys(chapters).forEach(chapNum => {
                        const verses = chapters[chapNum];
                        const safeBook = bookName.replace(/ /g, '_');
                        const outPath = path.join(versionDir, `${safeBook}_${chapNum}.json`);

                        // Create chunk object
                        const chunk = {
                            book: bookName,
                            chapter: parseInt(chapNum),
                            verses: verses
                        };

                        fs.writeFileSync(outPath, JSON.stringify(chunk));
                    });
                } else if (Array.isArray(chapters)) {
                    chapters.forEach((verses, idx) => {
                        const chapNum = idx + 1; // Assuming 0-indexed array implies chapter 1..N
                        // Use actual chapter number if available in object
                        // But typically array index + 1 is safe for "ordered" arrays

                        const safeBook = bookName.replace(/ /g, '_');
                        const outPath = path.join(versionDir, `${safeBook}_${chapNum}.json`);

                        const chunk = {
                            book: bookName,
                            chapter: chapNum,
                            verses: verses
                        };

                        fs.writeFileSync(outPath, JSON.stringify(chunk));
                    });
                }
            });

        } catch (err) {
            console.error(`    Error processing ${version}:`, err.message);
        }
    });
};

const processDictionaries = () => {
    console.log('Processing Dictionaries...');
    // Focus on Strong's for now
    const files = ['strongs_greek.json', 'strongs_hebrew.json'];

    files.forEach(fileName => {
        const filePath = path.join(DICT_SRC_DIR, fileName);
        if (!fs.existsSync(filePath)) return;

        console.log(`  Reading ${fileName}...`);
        try {
            const content = fs.readFileSync(filePath, 'utf8');
            const data = JSON.parse(content);
            const lang = fileName.includes('greek') ? 'greek' : 'hebrew';
            const dictOutDir = path.join(OUTPUT_DIR, 'dictionaries', lang);
            ensureDir(dictOutDir);

            // Chunk in groups of 100 for fast range lookup
            // e.g. G100-G199 -> "100-199.json"
            const chunks = {};

            Object.keys(data).forEach(key => {
                // key is like "G1", "G100", "H430"
                const match = key.match(/([GH])(\d+)/);
                if (!match) return;

                const num = parseInt(match[2]);
                const rangeStart = Math.floor(num / 100) * 100;
                const rangeEnd = rangeStart + 99;
                const rangeKey = `${rangeStart}-${rangeEnd}`;

                if (!chunks[rangeKey]) chunks[rangeKey] = {};
                chunks[rangeKey][key] = data[key];
            });

            // Write chunks
            Object.keys(chunks).forEach(range => {
                fs.writeFileSync(path.join(dictOutDir, `${range}.json`), JSON.stringify(chunks[range]));
            });
            console.log(`    Created ${Object.keys(chunks).length} chunks for ${lang}`);

        } catch (err) {
            console.error(`    Error processing ${fileName}:`, err.message);
        }
    });

    // Also copy other dictionaries directly if they are small enough?
    // User mentioned timeline, etc. For now, focus on Strongs as requested.
};

const processCrossReferences = () => {
    console.log('Processing Cross References...');
    const filePath = path.join(DICT_SRC_DIR, 'cross_references.json');
    if (!fs.existsSync(filePath)) return;

    try {
        const content = fs.readFileSync(filePath, 'utf8');
        const data = JSON.parse(content);
        const outDir = path.join(OUTPUT_DIR, 'dictionaries', 'xrefs');
        ensureDir(outDir);

        // Group by Book Abbreviation (first part of key)
        const bookChunks = {};

        Object.keys(data).forEach(key => {
            // Key format: Gen.1.1
            const parts = key.split('.');
            if (parts.length < 3) return;

            const bookAbbr = parts[0];
            if (!bookChunks[bookAbbr]) bookChunks[bookAbbr] = {};
            bookChunks[bookAbbr][key] = data[key];
        });

        Object.keys(bookChunks).forEach(abbr => {
            fs.writeFileSync(path.join(outDir, `${abbr}.json`), JSON.stringify(bookChunks[abbr]));
        });
        console.log(`    Created ${Object.keys(bookChunks).length} chunks for cross references`);

    } catch (err) {
        console.error(`    Error processing cross_references.json:`, err.message);
    }
};

processBibles();
processDictionaries();
processCrossReferences();
console.log('Static data generation complete.');
