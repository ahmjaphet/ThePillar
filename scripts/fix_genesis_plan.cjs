
const fs = require('fs');
const path = require('path');

const PLAN_PATH = path.join(__dirname, '../public/plans/chapter_study_plan.json');
const KJV_PATH = path.join(__dirname, '../public/bibles/kjv_strongs_morph.json');

// Curated Key Verses for Genesis
const GENESIS_KEY_VERSES = {
    1: [1, 26, 27],
    2: [7, 18, 24],
    3: [6, 15],
    4: [7, 9],
    5: [24],
    6: [5, 8, 14],
    7: [1, 19],
    8: [1, 22],
    9: [1, 13],
    10: [32],
    11: [4, 9],
    12: [1, 2, 3],
    13: [14, 15],
    14: [18, 19, 20],
    15: [1, 6],
    16: [13],
    17: [1, 7],
    18: [14, 23],
    19: [24, 26],
    20: [6],
    21: [1, 6],
    22: [8, 18],
    23: [19],
    24: [12, 58, 67],
    25: [23, 34],
    26: [4, 24],
    27: [28, 29],
    28: [12, 15],
    29: [20, 35],
    30: [22, 24],
    31: [3, 49],
    32: [26, 28],
    33: [4, 10],
    34: [7],
    35: [10, 11],
    36: [8],
    37: [3, 5, 28],
    38: [26],
    39: [2, 9, 21],
    40: [8],
    41: [38, 39, 40],
    42: [21, 24],
    43: [29],
    44: [33, 34],
    45: [5, 7, 8],
    46: [3, 4],
    47: [27],
    48: [15, 16],
    49: [10, 25],
    50: [20, 24]
};

function stripTags(text) {
    if (!text) return "";
    let clean = text.replace(/<note[^>]*>.*?<\/note>/g, '');
    return clean.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

async function main() {
    try {
        console.log("Loading files...");
        const planRaw = fs.readFileSync(PLAN_PATH, 'utf8');
        const plan = JSON.parse(planRaw);

        let kjvRaw;
        try {
            kjvRaw = fs.readFileSync(KJV_PATH, 'utf8');
        } catch (e) {
            console.error("Could not load KJV monolith:", e.message);
            process.exit(1);
        }
        const kjv = JSON.parse(kjvRaw);

        // Helper to find verse text
        const getVerseText = (book, ch, vNum) => {
            const v = kjv.find(i => i.book === book && i.chapter === ch && i.verse === vNum);
            if (v) return stripTags(v.text);
            return null;
        };

        console.log("Updating Genesis...");
        const genesisBook = plan.find(b => b.book_name === "Genesis");

        if (!genesisBook) {
            console.error("Genesis not found in plan!");
            process.exit(1);
        }

        let updatedCount = 0;

        for (const chap of genesisBook.chapters) {
            const chNum = chap.chapter;
            const targetVerses = GENESIS_KEY_VERSES[chNum];

            if (targetVerses) {
                const newKeyVerses = [];
                for (const vNum of targetVerses) {
                    const text = getVerseText("Genesis", chNum, vNum);
                    if (text) {
                        newKeyVerses.push(`:${vNum} ${text}`);
                    } else {
                        console.warn(`Missing text for Gen ${chNum}:${vNum}`);
                    }
                }

                if (newKeyVerses.length > 0) {
                    chap.key_verses = newKeyVerses;
                    updatedCount++;
                }
            } else {
                if (chap.key_verses.length > 7) {
                    chap.key_verses = chap.key_verses.slice(0, 7);
                }
            }
            if (chap.key_verses.length > 7) {
                chap.key_verses = chap.key_verses.slice(0, 7);
            }
        }

        // Enforce global max-7 limit for all other books
        for (const book of plan) {
            for (const chap of book.chapters) {
                if (chap.key_verses.length > 7) {
                    // Simple sampling to keep distribution
                    const old = chap.key_verses;
                    const step = Math.ceil(old.length / 7);
                    const sampled = [];
                    for (let i = 0; i < old.length && sampled.length < 7; i += step) {
                        sampled.push(old[i]);
                    }
                    chap.key_verses = sampled;
                }
            }
        }

        console.log(`Updated ${updatedCount} Genesis chapters.`);
        console.log("Enforced global max-7 limit.");

        fs.writeFileSync(PLAN_PATH, JSON.stringify(plan, null, 2));
        console.log("Written to file.");

    } catch (err) {
        console.error(err);
    }
}

main();
