const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '../public/bible.sqlite'));

// Check Greek Strongs
const g1 = db.prepare("SELECT * FROM strongs WHERE id = 'G1'").get();
if (g1) {
    console.log('PASS: Found Greek G1:', g1.lemma);
} else {
    console.error('FAIL: Greek G1 missing');
}

// Check Easton's (or other dictionaries)
const easton = db.prepare("SELECT * FROM dictionaries WHERE dictionary_id = 'EastonsBibleDictionary' LIMIT 1").get();
if (easton) {
    console.log('PASS: Found Easton entry:', easton.word);
} else {
    console.error('FAIL: Easton dictionary missing');
}

// Check Smith's
const smith = db.prepare("SELECT * FROM dictionaries WHERE dictionary_id = 'SmithBibleDictionary' LIMIT 1").get();
if (smith) {
    console.log('PASS: Found Smith entry:', smith.word);
} else {
    console.error('FAIL: Smith dictionary missing');
}
