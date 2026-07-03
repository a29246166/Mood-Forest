-- 心情記錄表
-- user_id 現階段固定為 'local'，未來加入使用者認證時直接填入真實 ID，
-- 資料表結構不需要改動（為多使用者鋪路的設計決策）
CREATE TABLE IF NOT EXISTS entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL DEFAULT 'local',
  score INTEGER NOT NULL CHECK(score BETWEEN 1 AND 100),
  note TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_entries_user_created
  ON entries(user_id, created_at);
