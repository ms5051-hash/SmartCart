import sqlite3

DB_NAME = "smartcart.db"

def connect():
    return sqlite3.connect(DB_NAME)

def init_db():
    with connect() as conn:
        cur = conn.cursor()

        cur.execute("""
        CREATE TABLE IF NOT EXISTS items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            price REAL NOT NULL,
            quantity INTEGER NOT NULL,
            checked INTEGER DEFAULT 0
        )
        """)

        cur.execute("""
        CREATE TABLE IF NOT EXISTS budget (
            id INTEGER PRIMARY KEY,
            budget REAL NOT NULL
        )
        """)

        # insert default budget if empty
        cur.execute("SELECT COUNT(*) FROM budget")
        if cur.fetchone()[0] == 0:
            cur.execute("INSERT INTO budget (id, budget) VALUES (1, 100)")

        conn.commit()