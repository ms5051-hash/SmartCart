from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path
import sqlite3

# store DB inside the backend folder for predictable behavior
DB_NAME = str(Path(__file__).resolve().parent / "smartcart.db")

def connect():
    return sqlite3.connect(DB_NAME)

def init_db():
    with connect() as conn:
        cur = conn.cursor()

        cur.execute('''
        CREATE TABLE IF NOT EXISTS items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            price REAL NOT NULL,
            quantity INTEGER NOT NULL,
            checked INTEGER DEFAULT 0
        )
        ''')

        cur.execute('''
        CREATE TABLE IF NOT EXISTS budget (
            id INTEGER PRIMARY KEY,
            budget REAL NOT NULL
        )
        ''')

        cur.execute("SELECT COUNT(*) FROM budget")
        if cur.fetchone()[0] == 0:
            cur.execute("INSERT INTO budget (id, budget) VALUES (1, 100)")

        conn.commit()

app = FastAPI()

# enable very permissive CORS so the frontend can talk to the API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# mount the frontend directory under /static and serve index.html at /
frontend_path = Path(__file__).resolve().parent.parent / "frontend"
if frontend_path.exists():
    app.mount("/static", StaticFiles(directory=str(frontend_path), html=True), name="static")

    @app.get("/", include_in_schema=False)
    def root_index():
        return FileResponse(str(frontend_path / "index.html"))

@app.on_event("startup")
def startup_event():
    init_db()

@app.get("/api/items")
def get_items():
    with connect() as conn:
        cur = conn.cursor()
        cur.execute("SELECT * FROM items")
        rows = cur.fetchall()

    return [
        {
            "id": r[0],
            "name": r[1],
            "price": r[2],
            "quantity": r[3],
            "checked": bool(r[4])
        }
        for r in rows
    ]


@app.post("/api/items")
def add_item(item: dict):
    with connect() as conn:
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO items (name, price, quantity) VALUES (?, ?, ?)",
            (item["name"], item["price"], item["quantity"])
        )
        conn.commit()
        item_id = cur.lastrowid

    return { "id": item_id, **item, "checked": False }


@app.delete("/api/items/{item_id}")
def delete_item(item_id: int):
    with connect() as conn:
        cur = conn.cursor()
        cur.execute("DELETE FROM items WHERE id = ?", (item_id,))
        conn.commit()

@app.put("/api/items/{item_id}")
def update_item(item_id: int, data: dict):
    if "checked" not in data:
        return {"error": "Missing checked state"}

    with connect() as conn:
        cur = conn.cursor()
        cur.execute(
            "UPDATE items SET checked = ? WHERE id = ?",
            (1 if data["checked"] else 0, item_id)
        )
        conn.commit()

    return {"id": item_id, "checked": data["checked"]}



@app.get("/api/budget")
def get_budget():
    with connect() as conn:
        cur = conn.cursor()
        cur.execute("SELECT budget FROM budget WHERE id = 1")
        return { "budget": cur.fetchone()[0] }

@app.put("/api/budget")
def set_budget(data: dict):
    with connect() as conn:
        cur = conn.cursor()
        cur.execute(
            "UPDATE budget SET budget = ? WHERE id = 1",
            (data["budget"],)
        )
        conn.commit()
    return data