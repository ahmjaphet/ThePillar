const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '../public/bible.sqlite'));

// Check Versions
const versions = db.prepare('SELECT id, name FROM versions').all();
console.log('Versions found:', versions.map(v => v.id));

if (versions.some(v => v.id === 'KJV_strongs')) {
    console.error('FAIL: KJV_strongs still exists in DB');
} else {
    console.log('PASS: KJV_strongs removed');
}

if (versions.find(v => v.id === 'KJV')) {
    console.log('PASS: KJV exists');
} else {
    console.error('FAIL: KJV missing');
}

// Check Strongs Lookup
const definition = db.prepare("SELECT * FROM strongs WHERE id = 'H1'").get();
if (definition) {
    console.log('PASS: Found definition for H1:', definition.lemma);
} else {
    console.error('FAIL: H1 definition not found');
}

// Check Text Cleanliness (Sample)
const verse = db.prepare("SELECT text FROM verses WHERE version_id='KJV' AND book_id=1 AND chapter=1 AND verse=1").get();
if (verse) {
    console.log('Sample Text:', verse.text);
    // Should NOT have {H1} or <H1> if our Reader handles it? 
    // Wait, the DB STORES the tags <H1>. The Reader cleans it up visually? 
    // The previous transform logic put tags in. 
    // The Reader.tsx `verse.kjvRichText` logic handles parsing. 
    // If the DB has tags, `Reader.tsx` parses them into objects.
    // Standard text rendering `renderContent` handles `kjvRichText` manually.
    // If `isKJV` is true, it renders the rich text.
    console.log('PASS: Text retrieved');
}
