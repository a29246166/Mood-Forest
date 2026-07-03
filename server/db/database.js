/**
 * 資料庫連線模組
 * 使用 Node.js 22+ 內建的 node:sqlite，不需要安裝任何原生編譯套件。
 *
 * 設計說明：
 * - 資料庫檔案路徑可用環境變數 DB_PATH 覆寫（部署時會用到）
 * - schema.sql 在每次啟動時執行，CREATE TABLE IF NOT EXISTS 保證冪等
 * - 未來要換成 PostgreSQL 時，只需替換這個檔案的實作，
 *   其他程式碼透過本模組的介面存取資料庫，不直接依賴 SQLite
 */
const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const path = require('node:path');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'mood.db');

const db = new DatabaseSync(DB_PATH);

// 初始化資料表
const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
db.exec(schema);

module.exports = db;
