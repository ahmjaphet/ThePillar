
import sqlite3
import os

db_path = 'public/bible.sqlite'
old_size = os.path.getsize(db_path)
print(f"Original size: {old_size} bytes")

conn = sqlite3.connect(db_path)
conn.execute("VACUUM")
conn.close()

new_size = os.path.getsize(db_path)
print(f"New size: {new_size} bytes")
print(f"Reduction: {old_size - new_size} bytes")
