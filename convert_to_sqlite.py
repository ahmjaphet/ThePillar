
import sqlite3
import json
import os
import glob
import re

# --- Configuration ---
DB_NAME = "public/bible.sqlite"
BIBLES_DIR = "bibles"
KJV_MAIN_FILE = "bibles/kjv_strongs_morph.json"
DICTIONARY_DIR = "public/dictionaries"
PLANS_DIR = "plans"
MORPH_GREEK_DIR = "morphology/greek"
MORPH_HEBREW_DIR = "morphology/hebrew"
STRONGS_FILE_GREEK = "public/dictionaries/strongs_greek.json"
STRONGS_FILE_HEBREW = "public/dictionaries/strongs_hebrew.json"
HISTORY_FILE = "public/dictionaries/Historical Events Timeline.json"

# --- Book Mapping ---
# Standard Protestant Canon Order (1-66)
BOOKS = [
    # OT
    (1, "Genesis", "OT"), (2, "Exodus", "OT"), (3, "Leviticus", "OT"), (4, "Numbers", "OT"), (5, "Deuteronomy", "OT"),
    (6, "Joshua", "OT"), (7, "Judges", "OT"), (8, "Ruth", "OT"), (9, "1 Samuel", "OT"), (10, "2 Samuel", "OT"),
    (11, "1 Kings", "OT"), (12, "2 Kings", "OT"), (13, "1 Chronicles", "OT"), (14, "2 Chronicles", "OT"), (15, "Ezra", "OT"),
    (16, "Nehemiah", "OT"), (17, "Esther", "OT"), (18, "Job", "OT"), (19, "Psalms", "OT"), (20, "Proverbs", "OT"),
    (21, "Ecclesiastes", "OT"), (22, "Song of Solomon", "OT"), (23, "Isaiah", "OT"), (24, "Jeremiah", "OT"), (25, "Lamentations", "OT"),
    (26, "Ezekiel", "OT"), (27, "Daniel", "OT"), (28, "Hosea", "OT"), (29, "Joel", "OT"), (30, "Amos", "OT"),
    (31, "Obadiah", "OT"), (32, "Jonah", "OT"), (33, "Micah", "OT"), (34, "Nahum", "OT"), (35, "Habakkuk", "OT"),
    (36, "Zephaniah", "OT"), (37, "Haggai", "OT"), (38, "Zechariah", "OT"), (39, "Malachi", "OT"),
    # NT
    (40, "Matthew", "NT"), (41, "Mark", "NT"), (42, "Luke", "NT"), (43, "John", "NT"), (44, "Acts", "NT"),
    (45, "Romans", "NT"), (46, "1 Corinthians", "NT"), (47, "2 Corinthians", "NT"), (48, "Galatians", "NT"), (49, "Ephesians", "NT"),
    (50, "Philippians", "NT"), (51, "Colossians", "NT"), (52, "1 Thessalonians", "NT"), (53, "2 Thessalonians", "NT"), (54, "1 Timothy", "NT"),
    (55, "2 Timothy", "NT"), (56, "Titus", "NT"), (57, "Philemon", "NT"), (58, "Hebrews", "NT"), (59, "James", "NT"),
    (60, "1 Peter", "NT"), (61, "2 Peter", "NT"), (62, "1 John", "NT"), (63, "2 John", "NT"), (64, "3 John", "NT"),
    (65, "Jude", "NT"), (66, "Revelation", "NT")
]

BOOK_MAP = {b[1].lower(): b[0] for b in BOOKS}
# Add common potential variations/abbreviations if needed
BOOK_MAP.update({
    "gen": 1, "ex": 2, "lev": 3, "num": 4, "deut": 5, "josh": 6, "judg": 7, "rut": 8, "1sam": 9, "2sam": 10,
    "1kgs": 11, "2kgs": 12, "1chr": 13, "2chr": 14, "ezr": 15, "neh": 16, "est": 17, "job": 18, "ps": 19, "pro": 20,
    "ecc": 21, "song": 22, "isa": 23, "jer": 24, "lam": 25, "ezk": 26, "dan": 27, "hos": 28, "joel": 29, "amos": 30,
    "obad": 31, "jon": 32, "mic": 33, "nah": 34, "hab": 35, "zep": 36, "hag": 37, "zec": 38, "mal": 39,
    "matt": 40, "mrk": 41, "luk": 42, "jn": 43, "acts": 44, "rom": 45, "1cor": 46, "2cor": 47, "gal": 48, "eph": 49,
    "phil": 50, "col": 51, "1th": 52, "2th": 53, "1tim": 54, "2tim": 55, "tit": 56, "phm": 57, "heb": 58, "jas": 59,
    "1pet": 60, "2pet": 61, "1jn": 62, "2jn": 63, "3jn": 64, "jud": 65, "rev": 66,
    # Extended mappings for filenames found in source
    "1kings": 11, "2kings": 12, "ezek": 26, "1john": 62, "2john": 63, "3john": 64,
    # Greek Filename mappings
    "mt": 40, "mk": 41, "lk": 42, "jh": 43, "ac": 44, "ro": 45, "1co": 46, "2co": 47, "ga": 48, 
    "1ti": 54, "2ti": 55, "1pe": 60, "2pe": 61, "re": 66, "php": 50, "tit": 56, "phm": 57, "jas": 59, "jud": 65,
    "3jn": 64,

    # Roman Numerals (cleaned: no spaces, lowercase)
    "isamuel": 9, "iisamuel": 10, "ikings": 11, "iikings": 12, "ichronicles": 13, "iichronicles": 14,
    "icorinthians": 46, "iicorinthians": 47, "ithessalonians": 52, "iithessalonians": 53,
    "itimothy": 54, "iitimothy": 55, "ipeter": 60, "iipeter": 61,
    "ijohn": 62, "iijohn": 63, "iiijohn": 64
})

# Helper to normalize book name to ID
def get_book_id(name):
    # Try logic to handle "1 Samuel" vs "I Samuel" vs "1Samuel"
    if not name: return None
    clean = name.lower().replace('.', '').replace(' ', '')
    # Check exact map
    if clean in BOOK_MAP: return BOOK_MAP[clean]
    # Check "1samuel" -> "1sam"
    # Basic fallbacks
    for k, v in BOOK_MAP.items():
        if clean == k or clean.startswith(k):
            return v
    return None

def create_schema(cursor):
    print("Creating schema...")
    
    # Books
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS books (
            id INTEGER PRIMARY KEY,
            name TEXT NOT NULL,
            testament TEXT NOT NULL
        )
    """)
    
    # Translations
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS translations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE,
            abbreviation TEXT UNIQUE
        )
    """)
    
    # Verses
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS verses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            book_id INTEGER,
            chapter INTEGER,
            verse_number INTEGER,
            text TEXT,
            translation_id INTEGER,
            FOREIGN KEY(book_id) REFERENCES books(id),
            FOREIGN KEY(translation_id) REFERENCES translations(id)
        )
    """)
    cursor.execute("CREATE INDEX IF NOT EXISTS verses_lookup ON verses(book_id, chapter, verse_number, translation_id)")

    # Strongs
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS strongs (
            id TEXT PRIMARY KEY,
            lemma TEXT,
            transliteration TEXT,
            pronunciation TEXT,
            definition TEXT,
            usage TEXT,
            origin TEXT,
            type TEXT
        )
    """)
    
    # Morphology
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS morphology (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            book_id INTEGER,
            chapter INTEGER,
            verse INTEGER,
            word_index INTEGER,
            text TEXT,
            lemma TEXT,
            morph_code TEXT,
            FOREIGN KEY(book_id) REFERENCES books(id)
        )
    """)

    # History
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            event_id TEXT,
            event_name TEXT,
            event_description TEXT,
            event_year_ah TEXT,
            bce_year TEXT,
            refs TEXT
        )
    """)
    
    # Dictionaries
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS dictionaries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            dictionary_id TEXT,
            word TEXT,
            definition TEXT
        )
    """)

    # Plans
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS reading_plans (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT,
            data TEXT
        )
    """)

    # Cross Refs
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS cross_references (
            verse_key TEXT PRIMARY KEY,
            referenced_keys TEXT
        )
    """)
    
    print("Schema created.")

def insert_books(cursor):
    print("Inserting books...")
    cursor.executemany("INSERT OR IGNORE INTO books (id, name, testament) VALUES (?, ?, ?)", BOOKS)

def get_translation_id(cursor, name, abbreviation):
    cursor.execute("SELECT id FROM translations WHERE abbreviation = ?", (abbreviation,))
    row = cursor.fetchone()
    if row:
        return row[0]
    cursor.execute("INSERT INTO translations (name, abbreviation) VALUES (?, ?)", (name, abbreviation))
    return cursor.lastrowid

def process_bible_json(cursor, filepath, is_kjv_main=False):
    print(f"Processing {filepath}...")
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        filename = os.path.basename(filepath)
        abbrev = filename.replace('.json', '')
        if is_kjv_main: abbrev = "KJV"
        
        # Name map
        name = abbrev
        if abbrev == "KJV": name = "King James Version"
        elif abbrev == "NKJV": name = "New King James Version"
        elif abbrev == "NLT": name = "New Living Translation"
        elif abbrev == "AMP": name = "Amplified Bible"
        
        tid = get_translation_id(cursor, name, abbrev)
        
        verses_batch = []
        
        if is_kjv_main:
            # Flat structure: list of objects {book, chapter, verse, text}
            for item in data:
                bid = get_book_id(item['book'])
                if not bid: continue
                verses_batch.append((bid, item['chapter'], item['verse'], item['text'], tid))
        else:
            # Check for dict with 'books' key (common format like NKJV.json)
            bible_books = []
            if isinstance(data, dict) and 'books' in data:
                bible_books = data['books']
            elif isinstance(data, list):
                # Could be list of books, or list of verses (flat)
                if len(data) > 0:
                    first = data[0]
                    if 'chapters' in first or 'name' in first:
                         bible_books = data
                    else:
                        # Assume flat list of verses
                        for item in data:
                            bid = get_book_id(item.get('book'))
                            v_num = item.get('verse') or item.get('verse_number')
                            if bid:
                                verses_batch.append((bid, item.get('chapter'), v_num, item.get('text'), tid))
            
            # Process structured books list
            for book_obj in bible_books:
                bname = book_obj.get('name') or book_obj.get('book')
                bid = get_book_id(bname)
                # Fallback logic if bid is null?
                # Sometimes book name in JSON is "Gen" or "Genesis"
                
                chapters = book_obj.get('chapters', [])
                for ch in chapters:
                    c_num = ch.get('chapter') or ch.get('number')
                    # verses might be a list of objects or strings?
                    verses = ch.get('verses', [])
                    for v in verses:
                        v_num = v.get('verse') or v.get('number')
                        v_text = v.get('text')
                        if bid and c_num and v_num:
                            verses_batch.append((bid, c_num, v_num, v_text, tid))

        cursor.executemany("INSERT INTO verses (book_id, chapter, verse_number, text, translation_id) VALUES (?, ?, ?, ?, ?)", verses_batch)
        print(f"Inserted {len(verses_batch)} verses for {abbrev}.")

    except Exception as e:
        print(f"Error processing {filepath}: {e}")

def process_strongs(cursor):
    print("Processing Strong's Dictionaries...")
    
    def insert_file(path, prefix):
        if not os.path.exists(path): return
        with open(path, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        batch = []
        for key, val in data.items(): # Assuming data is a dict like { "G1234": { ... } }
            # key = "G1234"
            # Normalize key if needed? G1234 is standard. 
            # KJV XML uses H07225 -> we might need to assume lookup handles normalization or normalize here.
            # But let's verify key formats match.
            
            occurrences = val.get('occurrences', [])
            usage_str = ""
            if isinstance(occurrences, list):
                count = len(occurrences)
                # Store as JSON or just summary? User wants "usage counts and variations"
                # kvj_def usually lists variations. 
                usage_str = json.dumps(occurrences)

            batch.append((
                key,
                val.get('lemma', ''),
                val.get('translit', '') or val.get('xlit', ''),
                val.get('pronunciation', ''),
                val.get('strongs_def', ''),
                f"{val.get('kjv_def', '')} (Total Occurrences: {len(occurrences)})", # usage column
                val.get('derivation', ''),
                prefix
            ))
        cursor.executemany("INSERT OR REPLACE INTO strongs (id, lemma, transliteration, pronunciation, definition, usage, origin, type) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", batch)
        print(f"Inserted {len(batch)} entries from {path}")

    insert_file(STRONGS_FILE_GREEK, "Greek")
    insert_file(STRONGS_FILE_HEBREW, "Hebrew")

def process_history(cursor):
    print("Processing History...")
    if not os.path.exists(HISTORY_FILE): return
    
    try:
        with open(HISTORY_FILE, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        batch = []
        for item in data:
            # Handle BOM character in key if present
            eid = item.get('\ufeffevent_id') or item.get('event_id')
            batch.append((
                eid,
                item.get('event_name'),
                item.get('event_description'),
                item.get('event_year_ah'),
                item.get('bce_year'),
                item.get('event_reference_id')
            ))
        cursor.executemany("INSERT INTO history (event_id, event_name, event_description, event_year_ah, bce_year, refs) VALUES (?, ?, ?, ?, ?, ?)", batch)
        print(f"Inserted {len(batch)} history events.")
    except Exception as e:
        print(f"Error processing history: {e}")

def process_dictionaries(cursor):
    print("Processing Dictionaries...")
    dict_files = glob.glob(os.path.join(DICTIONARY_DIR, "*.json"))
    for fpath in dict_files:
        if "strongs" in fpath or "Timeline" in fpath: continue # Skip processed files
        
        fname = os.path.basename(fpath).replace('.json', '')
        with open(fpath, 'r', encoding='utf-8') as f:
            try:
                data = json.load(f)
            except:
                continue

            batch = []
            if isinstance(data, list):
                 for item in data:
                     # Adapt based on file format
                     w = item.get('title') or item.get('word')
                     d = item.get('description') or item.get('definition') or item.get('text')
                     if w and d:
                         batch.append((fname, w, d))
            elif isinstance(data, dict):
                for w, d in data.items():
                    batch.append((fname, w, str(d)))
            
            if batch:
                cursor.executemany("INSERT INTO dictionaries (dictionary_id, word, definition) VALUES (?, ?, ?)", batch)
                print(f"Inserted {len(batch)} from {fname}")

def process_morphology(cursor):
    print("Processing Morphology...")
    
    # Greek
    files = glob.glob(os.path.join(MORPH_GREEK_DIR, "*.json"))
    count_gk = 0
    for fpath in files:
        fname = os.path.basename(fpath) # e.g. 61-Mt.json
        # New parsing logic: 61-Mt.json -> Mt -> 40, 67-1Co.json -> 1Co -> 46
        parts = fname.replace('.json', '').split('-')
        if len(parts) > 1:
            clean_name = parts[1] # Mt or 1Co
        else:
            clean_name = parts[0]
            
        bid = get_book_id(clean_name)
        
        if not bid:
            print(f"Skipping morph file {fname} (unknown book: {clean_name})")
            continue
            
        with open(fpath, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        # Format: array of objects {w: "010101", m: "...", t: "...", l: "..."}
        # w = CCVVWW (Chapter Verse Word)
        batch = []
        for item in data:
            w = item.get('w', '')
            if len(w) == 6:
                try:
                    ch = int(w[0:2])
                    vs = int(w[2:4])
                    wi = int(w[4:6])
                    batch.append((bid, ch, vs, wi, item.get('t'), item.get('l'), item.get('m')))
                except:
                    pass
        
        cursor.executemany("INSERT INTO morphology (book_id, chapter, verse, word_index, text, lemma, morph_code) VALUES (?, ?, ?, ?, ?, ?, ?)", batch)
        count_gk += len(batch)
    
    print(f"Inserted {count_gk} Greek morph/lemma entries.")
    
    # Hebrew
    files_hb = glob.glob(os.path.join(MORPH_HEBREW_DIR, "*.json"))
    count_hb = 0
    for fpath in files_hb:
        fname = os.path.basename(fpath).replace('.json', '') # Gen
        bid = get_book_id(fname)
        if not bid: 
            print(f"Skipping Hebrew morph file {fname} (unknown book)")
            continue
        
        with open(fpath, 'r', encoding='utf-8') as f:
            data = json.load(f)
            
        # Format: Nested [ [ [ [word, morph, lemma], ... ] ] ]
        # Assuming Data = Book -> Chapters -> Verses -> Words
        batch = []
        for c_idx, chapter in enumerate(data):
            # Chapter?
            if not isinstance(chapter, list): continue
            real_ch = c_idx + 1
            for v_idx, verse in enumerate(chapter):
                if not isinstance(verse, list): continue
                real_vs = v_idx + 1
                for w_idx, word_info in enumerate(verse):
                    if not isinstance(word_info, list) or len(word_info) < 3: continue
                    # word_info = [text, morph, lemma] (order varies? Gen.json: Text, Morph, Lemma/Root?)
                    
                    text = word_info[0]
                    lemma = word_info[1] # Typically Strong's
                    morph = word_info[2]
                    
                    batch.append((bid, real_ch, real_vs, w_idx+1, text, lemma, morph))
        
        cursor.executemany("INSERT INTO morphology (book_id, chapter, verse, word_index, text, lemma, morph_code) VALUES (?, ?, ?, ?, ?, ?, ?)", batch)
        count_hb += len(batch)
    
    print(f"Inserted {count_hb} Hebrew morph/lemma entries.")

def process_plans(cursor):
    print("Processing Reading Plans...")
    files = glob.glob(os.path.join(PLANS_DIR, "*.json"))
    for fpath in files:
        with open(fpath, 'r', encoding='utf-8') as f:
            content = f.read() # Store as raw JSON string
            name = os.path.basename(fpath).replace('.json', '').replace('_', ' ').title()
            cursor.execute("INSERT INTO reading_plans (name, data) VALUES (?, ?)", (name, content))
            print(f"Inserted plan: {name}")

def main():
    if os.path.exists(DB_NAME):
        try: os.remove(DB_NAME)
        except: pass
        
    if not os.path.exists("public"):
        os.makedirs("public")
        
    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()
    
    conn.execute("BEGIN TRANSACTION")
    create_schema(cursor)
    insert_books(cursor)
    conn.commit()
    
    conn.execute("BEGIN TRANSACTION")
    # KJV Main
    if os.path.exists(KJV_MAIN_FILE):
        process_bible_json(cursor, KJV_MAIN_FILE, is_kjv_main=True)
    
    # Others
    if os.path.exists(BIBLES_DIR):
        for f in glob.glob(os.path.join(BIBLES_DIR, "*.json")):
            if "KJV.json" in f: continue
            if "kjv_strongs_morph.json" in f: continue # Skip main file
            process_bible_json(cursor, f)
    conn.commit()
    
    conn.execute("BEGIN TRANSACTION")
    process_strongs(cursor)
    conn.commit()
    
    conn.execute("BEGIN TRANSACTION")
    process_morphology(cursor)
    conn.commit()
    
    conn.execute("BEGIN TRANSACTION")
    process_history(cursor)
    conn.commit()
    
    conn.execute("BEGIN TRANSACTION")
    process_dictionaries(cursor)
    conn.commit()
    
    conn.execute("BEGIN TRANSACTION")
    process_plans(cursor)
    conn.commit()

    # Optimization
    print("Optimizing...")
    conn.execute("VACUUM")
    
    conn.close()
    print("Success: Generated public/bible.sqlite")

if __name__ == "__main__":
    main()
