/**
 * api.js
 * 前端唯一負責與後端溝通的模組。
 * 其他前端程式碼一律透過這裡的函式取得資料，不直接呼叫 fetch，
 * 這樣未來 API 有變動時只需要修改這一個檔案。
 */
const API = {
  /** 取得所有心情記錄（由舊到新） */
  async getEntries() {
    const res = await fetch('/api/entries');
    if (!res.ok) throw new Error('無法載入記錄');
    return res.json();
  },

  /** 取得單筆記錄（點樹回顧用） */
  async getEntry(id) {
    const res = await fetch(`/api/entries/${id}`);
    if (!res.ok) throw new Error('找不到這筆記錄');
    return res.json();
  },

  /** 新增一筆心情記錄 */
  async createEntry(score, note) {
    const res = await fetch('/api/entries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ score, note }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error || '儲存失敗');
    }
    return res.json();
  },
};
