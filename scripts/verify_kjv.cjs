const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '../public/bible.sqlite'));

const stmt = db.prepare("SELECT text FROM verses WHERE version_id = 'KJV' AND book_id = 1 AND chapter = 1 AND verse = 1");
const row = stmt.get();

console.log("KJV Gen 1:1 Text:");
console.log(row ? row.text : "Not found");

// Check regex behavior
const text = row ? row.text : "";
const regex = /([^{}<]+)|(?:\{([GH]\d+)\})|(?:\<([GH]\d+)\>)/g;
let match;
console.log("\nRegex parsing:");
while ((match = regex.exec(text)) !== null) {
    const [full, t, brace, angle] = match; // t uses match[1]
    if (t && t.trim()) console.log("Text:", t.trim());
    if (brace || angle) console.log("Tag:", brace || angle);
}
