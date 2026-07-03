/**
 * Mood Forest 後端啟動點
 * - /api/* 為 JSON API
 * - 其餘路徑提供 client/ 內的前端靜態檔案
 * - PORT 可用環境變數覆寫（部署平台會自動注入）
 */
const express = require('express');
const path = require('node:path');

const entriesRouter = require('./routes/entries');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// API 路由
app.use('/api/entries', entriesRouter);

// 健康檢查端點（部署平台常用來確認服務存活）
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// 前端靜態檔案
app.use(express.static(path.join(__dirname, '..', 'client')));

app.listen(PORT, () => {
  console.log(`Mood Forest server running at http://localhost:${PORT}`);
});
