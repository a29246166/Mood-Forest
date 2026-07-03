/**
 * /api/entries 路由
 * 只負責：解析請求、驗證輸入、呼叫資料庫、組回應。
 * 統計類的商業邏輯放在 services/，不寫在這裡。
 */
const express = require('express');
const db = require('../db/database');

const router = express.Router();

const NOTE_MAX_LENGTH = 500;

/** 輸入驗證：回傳錯誤訊息字串，合法則回傳 null */
function validateEntry(body) {
  const { score, note } = body;
  if (typeof score !== 'number' || !Number.isInteger(score)) {
    return 'score 必須是整數';
  }
  if (score < 1 || score > 100) {
    return 'score 必須介於 1 到 100 之間';
  }
  if (note !== undefined && typeof note !== 'string') {
    return 'note 必須是文字';
  }
  if (note && note.length > NOTE_MAX_LENGTH) {
    return `note 長度不可超過 ${NOTE_MAX_LENGTH} 字`;
  }
  return null;
}

// POST /api/entries 新增一筆心情記錄
router.post('/', (req, res) => {
  const error = validateEntry(req.body);
  if (error) {
    return res.status(400).json({ error });
  }
  const { score, note = '' } = req.body;
  try {
    const result = db
      .prepare("INSERT INTO entries (user_id, score, note) VALUES ('local', ?, ?)")
      .run(score, note.trim());
    const entry = db
      .prepare('SELECT * FROM entries WHERE id = ?')
      .get(result.lastInsertRowid);
    res.status(201).json(entry);
  } catch (err) {
    console.error('資料庫寫入失敗:', err);
    res.status(500).json({ error: '儲存失敗，請稍後再試' });
  }
});

// GET /api/entries 取得所有記錄（由舊到新，森林渲染用）
router.get('/', (req, res) => {
  try {
    const entries = db
      .prepare("SELECT * FROM entries WHERE user_id = 'local' ORDER BY created_at ASC, id ASC")
      .all();
    res.json(entries);
  } catch (err) {
    console.error('資料庫讀取失敗:', err);
    res.status(500).json({ error: '讀取失敗，請稍後再試' });
  }
});

// GET /api/entries/:id 取得單筆記錄（點樹回顧用）
router.get('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: 'id 必須是正整數' });
  }
  try {
    const entry = db
      .prepare("SELECT * FROM entries WHERE id = ? AND user_id = 'local'")
      .get(id);
    if (!entry) {
      return res.status(404).json({ error: '找不到這筆記錄' });
    }
    res.json(entry);
  } catch (err) {
    console.error('資料庫讀取失敗:', err);
    res.status(500).json({ error: '讀取失敗，請稍後再試' });
  }
});

module.exports = router;
