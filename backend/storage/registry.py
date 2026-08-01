import sqlite3, json, os, uuid, threading
from datetime import datetime

DB_PATH = os.path.join(os.path.dirname(__file__), '..', 'data', 'registry.db')
_lock = threading.Lock()

def init_db():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.execute('''CREATE TABLE IF NOT EXISTS datasets (
        id TEXT PRIMARY KEY,
        filename TEXT,
        uploaded_at TEXT,
        status TEXT,
        row_count INTEGER,
        columns_json TEXT,
        result_json TEXT,
        error TEXT
    )''')
    conn.commit()
    conn.close()

def create_dataset(filename):
    ds_id = str(uuid.uuid4())[:8]
    with _lock:
        conn = sqlite3.connect(DB_PATH)
        conn.execute(
            'INSERT INTO datasets (id, filename, uploaded_at, status) VALUES (?, ?, ?, ?)',
            (ds_id, filename, datetime.utcnow().isoformat(), 'uploaded')
        )
        conn.commit()
        conn.close()
    return ds_id

def update_dataset(ds_id, **fields):
    keys = ', '.join(f'{k} = ?' for k in fields)
    values = list(fields.values()) + [ds_id]
    with _lock:
        conn = sqlite3.connect(DB_PATH)
        conn.execute(f'UPDATE datasets SET {keys} WHERE id = ?', values)
        conn.commit()
        conn.close()

def get_dataset(ds_id):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    row = conn.execute('SELECT * FROM datasets WHERE id = ?', (ds_id,)).fetchone()
    conn.close()
    return dict(row) if row else None

def list_datasets():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    rows = conn.execute('SELECT id, filename, uploaded_at, status, row_count FROM datasets ORDER BY uploaded_at DESC').fetchall()
    conn.close()
    return [dict(r) for r in rows]

def delete_dataset(ds_id):
    with _lock:
        conn = sqlite3.connect(DB_PATH)
        conn.execute(
            "DELETE FROM datasets WHERE id = ?",
            (ds_id,)
        )
        conn.commit()
        conn.close()

def dataset_exists(ds_id):
    conn = sqlite3.connect(DB_PATH)
    row = conn.execute(
        "SELECT id FROM datasets WHERE id=?",
        (ds_id,)
    ).fetchone()
    conn.close()
    return row is not None