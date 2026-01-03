const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '../public/bible.sqlite'));

// Book ID 66 = Revelation
const stmt = db.prepare("SELECT text FROM verses WHERE version_id = 'KJV' AND book_id = 66 AND chapter = 22 AND verse = 21");
const row = stmt.get();

console.log("KJV Rev 22:21 Text:");
if (row) {
    console.log(row.text);
    if (row.text.includes("Grace") || row.text.includes("grace")) {
        console.log("SUCCESS: Found expected text.");
    } else {
        console.log("WARNING: Text seems incorrect.");
    }
} else {
    console.log("Not found");
}

const countStmt = db.prepare("SELECT count(*) as count FROM verses WHERE version_id = 'KJV'");
const count = countStmt.get();
console.log(`Total KJV Verses: ${count.count}`);
