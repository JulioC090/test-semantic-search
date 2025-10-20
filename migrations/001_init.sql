PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  path TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  author TEXT,
  checksum TEXT UNIQUE NOT NULL,
  version INTEGER DEFAULT 1,
  size_bytes INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS document_chunks_meta (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  document_id INTEGER NOT NULL,
  chunk_index INTEGER NOT NULL,
  start_line INTEGER,
  start_col INTEGER,
  end_line INTEGER,
  end_col INTEGER,
  token_count INTEGER,
  content TEXT NOT NULL,
  content_checksum TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(document_id, chunk_index)

  FOREIGN KEY(document_id) REFERENCES documents(id)
);

-- NOTE: this uses the sqlite-vec extension (vec0 - https://alexgarcia.xyz/sqlite-vec/features/vec0.html). 
-- To use this virtual table you need the sqlite-vec (or similar) extension installed and loaded into SQLite.
-- The exact syntax and extension name may vary depending on the vector extension you use.
CREATE VIRTUAL TABLE IF NOT EXISTS document_embeddings USING vec0(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chunk_id INTEGER,
  embedding FLOAT[384], -- Adjust dimension as needed
  source_type TEXT DEFAULT 'content'
);

CREATE INDEX IF NOT EXISTS idx_documents_checksum ON documents(checksum);
CREATE INDEX IF NOT EXISTS idx_chunks_document_id ON document_chunks_meta(document_id);