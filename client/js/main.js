/**
 * main.js
 * 森林畫面渲染與互動邏輯。
 * 資料一律透過 api.js 與後端溝通（Sprint 2 起不再使用瀏覽器端儲存）。
 */
(function() {
  const root = document.getElementById('mood-forest-root');

  let entries = [];
  let currentScore = 60;
  let sheetOpen = false;
  let historyOpen = false;
  let justPlantedId = null;

  function moodColor(score) {
    const lowH = 205, lowS = 18, lowL = 55;
    const highH = 140, highS = 48, highL = 42;
    const t = Math.max(0, Math.min(1, score / 100));
    const h = lowH + (highH - lowH) * t;
    const s = lowS + (highS - lowS) * t;
    const l = lowL + (highL - lowL) * t;
    return `hsl(${h.toFixed(0)}, ${s.toFixed(0)}%, ${l.toFixed(0)}%)`;
  }

  function treeHeight(score) { return 50 + (score / 100) * 90; }

  function formatTime(ts) {
    // 後端存的是 UTC 'YYYY-MM-DD HH:MM:SS'，轉成 ISO 格式讓瀏覽器正確解析為本地時間
    const d = new Date(String(ts).replace(' ', 'T') + 'Z');
    return d.getHours().toString().padStart(2,'0') + ':' + d.getMinutes().toString().padStart(2,'0');
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function buildTreeSVG(entry, x, baseY) {
    const h = treeHeight(entry.score);
    const color = moodColor(entry.score);
    const trunkH = h * 0.3;
    const canopyR = h * 0.38;
    const cy = baseY - trunkH - canopyR * 0.7;
    const bloom = entry.score > 75;
    let blooms = '';
    if (bloom) {
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const bx = x + Math.cos(ang) * canopyR * 0.72;
        const by = cy + Math.sin(ang) * canopyR * 0.72;
        blooms += `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="2.8" fill="#E8A94C" opacity="0.95" />`;
      }
    }
    const animClass = entry.id === justPlantedId ? 'style="animation: mf-grow 0.5s cubic-bezier(0.34,1.56,0.64,1); transform-origin: ' + x + 'px ' + baseY + 'px;"' : '';
    return `
      <g ${animClass}>
        <rect x="${(x-3).toFixed(1)}" y="${(baseY - trunkH).toFixed(1)}" width="6" height="${trunkH.toFixed(1)}" rx="2" fill="#4A3B2C" />
        <circle cx="${x}" cy="${cy.toFixed(1)}" r="${canopyR.toFixed(1)}" fill="${color}" />
        ${blooms}
      </g>
    `;
  }

  function renderStars() {
    let s = '';
    for (let i = 0; i < 40; i++) {
      const left = Math.random() * 100;
      const top = Math.random() * 100;
      const op = (Math.random() * 0.6 + 0.2).toFixed(2);
      s += `<div class="mf-star" style="left:${left.toFixed(1)}%; top:${top.toFixed(1)}%; opacity:${op};"></div>`;
    }
    return s;
  }

  function renderForestStage() {
    if (entries.length === 0) {
      return `<div class="mf-empty-state"><div class="mf-empty-title">你的森林還是一片空地</div>記錄第一筆心情，種下第一棵樹</div>`;
    }
    const spacing = 50;
    const width = Math.max(360, entries.length * spacing + 50);
    const baseY = 210;
    let trees = '';
    entries.forEach((e, i) => {
      trees += buildTreeSVG(e, 30 + i * spacing, baseY);
    });
    return `
      <div class="mf-forest-svg-wrap" id="mf-scroll-wrap">
        <svg width="${width}" height="230" viewBox="0 0 ${width} 230" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
          <line x1="0" y1="${baseY}" x2="${width}" y2="${baseY}" stroke="#16281F" stroke-width="2" />
          ${trees}
        </svg>
      </div>
    `;
  }

  function renderHistoryEntries() {
    if (entries.length === 0) return '<div class="mf-history-empty">還沒有任何記錄</div>';
    return entries.slice().reverse().map(e => `
      <div class="mf-entry">
        <span class="mf-entry-time">${formatTime(e.created_at)}</span>
        <span class="mf-entry-score">${e.score}</span>
        <span class="mf-entry-note">${e.note ? escapeHtml(e.note) : ''}</span>
      </div>
    `).join('');
  }

  function render() {
    root.innerHTML = `
      <div class="mf-stars">${renderStars()}</div>

      <div class="mf-topbar">
        <span class="mf-topbar-title">你的森林 · ${entries.length} 棵樹</span>
        <button class="mf-history-btn" id="mf-open-history">記錄</button>
      </div>

      <div class="mf-forest-stage">
        ${renderForestStage()}
      </div>

      <div class="mf-bottom-zone">
        <button class="mf-plant-btn" id="mf-open-sheet">+</button>
        <div class="mf-plant-hint">記錄此刻的心情</div>
      </div>

      <div class="mf-sheet-backdrop" id="mf-backdrop"></div>
      <div class="mf-sheet" id="mf-sheet">
        <div class="mf-sheet-handle"></div>
        <div class="mf-sheet-title">此刻的心情</div>
        <div class="mf-score-row">
          <span class="mf-score-label">分數</span>
          <span class="mf-score-value" id="mf-score-display">${currentScore}</span>
        </div>
        <input type="range" min="1" max="100" value="${currentScore}" class="mf-slider" id="mf-slider" />
        <textarea class="mf-note" id="mf-note" placeholder="想寫點什麼嗎？（選填）"></textarea>
        <div class="mf-sheet-actions">
          <button class="mf-cancel-btn" id="mf-cancel">取消</button>
          <button class="mf-plant-confirm" id="mf-confirm">種下這棵樹</button>
        </div>
        <div class="mf-sheet-status" id="mf-sheet-status"></div>
      </div>

      <div class="mf-history-panel" id="mf-history-panel">
        <div class="mf-history-header">
          <span class="mf-history-title">記錄</span>
          <button class="mf-close-btn" id="mf-close-history">×</button>
        </div>
        ${renderHistoryEntries()}
      </div>
    `;

    document.getElementById('mf-open-sheet').addEventListener('click', () => { openSheet(); });
    document.getElementById('mf-backdrop').addEventListener('click', () => { closeSheet(); closeHistory(); });
    document.getElementById('mf-cancel').addEventListener('click', closeSheet);
    document.getElementById('mf-confirm').addEventListener('click', saveEntry);
    document.getElementById('mf-open-history').addEventListener('click', openHistory);
    document.getElementById('mf-close-history').addEventListener('click', closeHistory);

    const slider = document.getElementById('mf-slider');
    slider.addEventListener('input', (e) => {
      currentScore = parseInt(e.target.value, 10);
      document.getElementById('mf-score-display').textContent = currentScore;
    });

    if (sheetOpen) {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const s = document.getElementById('mf-sheet');
        const b = document.getElementById('mf-backdrop');
        if (s) s.classList.add('open');
        if (b) b.classList.add('open');
      }));
    }
    if (historyOpen) {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const p = document.getElementById('mf-history-panel');
        const b = document.getElementById('mf-backdrop');
        if (p) p.classList.add('open');
        if (b) b.classList.add('open');
      }));
    }

    // auto scroll forest to the right (latest tree)
    const wrap = document.getElementById('mf-scroll-wrap');
    if (wrap) wrap.scrollLeft = wrap.scrollWidth;
  }

  function openSheet() {
    sheetOpen = true;
    currentScore = 60;
    render();
  }
  function closeSheet() {
    sheetOpen = false;
    render();
  }
  function openHistory() {
    historyOpen = true;
    render();
  }
  function closeHistory() {
    historyOpen = false;
    render();
  }


  async function loadEntries() {
    try {
      entries = await API.getEntries();
    } catch (err) {
      console.error('載入記錄失敗:', err);
      entries = [];
    }
    render();
  }

  async function saveEntry() {
    const note = document.getElementById('mf-note').value.trim();
    const btn = document.getElementById('mf-confirm');
    const status = document.getElementById('mf-sheet-status');
    btn.disabled = true;
    btn.textContent = '種下中...';

    try {
      const entry = await API.createEntry(currentScore, note);
      entries.push(entry);
      justPlantedId = entry.id;
      sheetOpen = false;
    } catch (err) {
      console.error('儲存失敗:', err);
      if (status) status.textContent = err.message || '儲存失敗，請再試一次';
      btn.disabled = false;
      btn.textContent = '種下這棵樹';
      return; // 面板保持開啟，讓使用者重試
    }

    render();
    setTimeout(() => { justPlantedId = null; }, 800);
  }

  loadEntries();
})();
