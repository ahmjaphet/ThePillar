const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '../public/bible.sqlite'));

const rows = db.prepare("SELECT distinct dictionary_id FROM dictionaries").all();
console.log("Dictionary IDs:", rows.map(r => r.dictionary_id));
