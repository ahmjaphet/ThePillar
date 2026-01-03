
import sqlite3

def check():
    conn = sqlite3.connect('public/bible.sqlite')
    c = conn.cursor()
    c.execute("SELECT * FROM translations")
    rows = c.fetchall()
    print(f"Translations: {rows}")
    
    c.execute("SELECT id FROM translations WHERE abbreviation='KJV'")
    tid = c.fetchone()
    if not tid:
        print("KJV not found")
        return
    
    c.execute("SELECT Count(*) FROM verses WHERE translation_id=?", (tid[0],))
    count = c.fetchone()[0]
    print(f"KJV Verses: {count}")
    conn.close()

if __name__ == "__main__":
    check()
