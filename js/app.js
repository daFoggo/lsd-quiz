/* EduQuiz — ứng dụng ôn thi trắc nghiệm 1 đáp án (single choice)
 * Thuần JavaScript, không cần server. Dữ liệu: window.EDUQUIZ_DATA (js/data.js)
 * + các chương người dùng tự nhập từ file JSON (lưu trong localStorage).
 */
(() => {
  'use strict';

  /* ===================== Tiện ích ===================== */
  const RAW = window.EDUQUIZ_DATA || { subject: {}, chapters: [] };
  const SUBJECT = Object.assign(
    { name: 'Môn học', short: 'Môn học', code: 'EQ', description: '' },
    RAW.subject || {}
  );
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const LETTERS = 'ABCDEFGHIJ';

  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  const foldChar = (c) => {
    if (c === 'đ' || c === 'Đ') return 'd';
    const x = c.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    return x.length === 1 ? x : c.toLowerCase().charAt(0) || c;
  };
  const fold = (s) => String(s ?? '').split('').map(foldChar).join('');

  /** Escape + tô sáng từ khóa (không phân biệt dấu) */
  function hl(text, q) {
    text = String(text ?? '');
    const fq = fold(q).trim();
    if (!fq) return esc(text);
    const ft = fold(text);
    let out = '', i = 0, pos;
    while ((pos = ft.indexOf(fq, i)) !== -1) {
      out += esc(text.slice(i, pos)) + '<mark>' + esc(text.slice(pos, pos + fq.length)) + '</mark>';
      i = pos + fq.length;
    }
    return out + esc(text.slice(i));
  }

  const icon = (name, cls = '') => `<span class="material-symbols-outlined ${cls}">${name}</span>`;
  const pad2 = (n) => String(n).padStart(2, '0');
  const fmtTime = (sec) => {
    sec = Math.max(0, Math.round(sec));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return h ? `${h}:${pad2(m)}:${pad2(s)}` : `${pad2(m)}:${pad2(s)}`;
  };
  const fmtDuration = (sec) => {
    sec = Math.round(sec);
    const m = Math.floor(sec / 60), s = sec % 60;
    return m ? `${m} phút ${pad2(s)} giây` : `${s} giây`;
  };
  const fmtDate = (ts) => {
    const d = new Date(ts);
    return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()} • ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  };
  const fmtScore = (s) => (Math.round(s * 100) / 100).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  /* ===================== Lưu trữ ===================== */
  const KEYS = {
    progress: 'eq_progress_v1',
    bookmarks: 'eq_bookmarks_v1',
    history: 'eq_history_v1',
    active: 'eq_active_exam_v1',
    custom: 'eq_custom_chapters_v1',
    prefs: 'eq_prefs_v1',
  };
  const LS = {
    get(k, d) {
      try {
        const v = localStorage.getItem(k);
        return v == null ? d : JSON.parse(v);
      } catch {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
        return true;
      } catch (e) {
        toast('Không lưu được dữ liệu (bộ nhớ trình duyệt đầy hoặc bị chặn).');
        return false;
      }
    },
    del(k) {
      try { localStorage.removeItem(k); } catch {}
    },
  };

  let progress = LS.get(KEYS.progress, {}); // {cid: {idx: 'A'}}
  let bookmarks = LS.get(KEYS.bookmarks, {}); // {cid: [idx]}
  let history = LS.get(KEYS.history, []);
  let prefs = Object.assign({ autoNext: false, pos: {}, lastPractice: null, examCfg: null }, LS.get(KEYS.prefs, {}));
  const saveProgress = () => LS.set(KEYS.progress, progress);
  const saveBookmarks = () => LS.set(KEYS.bookmarks, bookmarks);
  const saveHistory = () => LS.set(KEYS.history, history);
  const savePrefs = () => LS.set(KEYS.prefs, prefs);

  /* ===================== Dữ liệu chương ===================== */
  let CHAPTERS = [];
  function loadChapters() {
    const custom = LS.get(KEYS.custom, []);
    CHAPTERS = [
      ...(RAW.chapters || []).map((c) => ({ ...c, builtin: true })),
      ...custom.map((c) => ({ ...c, builtin: false })),
    ];
  }
  const chap = (id) => CHAPTERS.find((c) => c.id === id);

  function normalizeOptions(options) {
    if (Array.isArray(options))
      return options.map((o, i) =>
        typeof o === 'string'
          ? { key: LETTERS[i], text: o }
          : { key: String(o.key || LETTERS[i]).toUpperCase(), text: String(o.text ?? '') }
      );
    return Object.keys(options || {}).map((k) => ({ key: k.toUpperCase(), text: String(options[k]) }));
  }
  function normalizeQuestions(raw) {
    const list = Array.isArray(raw) ? raw : raw.questions || [];
    const out = [];
    let skipped = 0;
    list.forEach((q, i) => {
      if (!q || (q.type && q.type !== 'single_choice')) return skipped++;
      const o = normalizeOptions(q.options);
      const a = String(q.answer || '').trim().toUpperCase();
      if (!q.question || o.length < 2 || !o.some((x) => x.key === a)) return skipped++;
      const item = { n: q.number ?? q.id ?? i + 1, q: String(q.question).trim(), o, a };
      const e = q.explanation || q.giai_thich || '';
      const w = q.why_wrong || q.wrong_explanations || null;
      if (e || w) item.x = { e: String(e), ...(w ? { w } : {}), ...(q.doubt ? { d: String(q.doubt) } : {}) };
      out.push(item);
    });
    return { questions: out, skipped };
  }

  function chapterStats(c) {
    const p = progress[c.id] || {};
    let answered = 0, correct = 0;
    for (const k in p) {
      const q = c.questions[k];
      if (!q) continue;
      answered++;
      if (p[k] === q.a) correct++;
    }
    const total = c.questions.length;
    const best = history.filter((h) => h.cids.length === 1 && h.cids[0] === c.id).reduce((m, h) => Math.max(m, h.score), -1);
    return { total, answered, correct, wrong: answered - correct, pct: pct(answered, total), acc: pct(correct, answered), best };
  }
  function globalStats() {
    let total = 0, answered = 0;
    CHAPTERS.filter((c) => !c.id.startsWith('rv')).forEach((c) => {
      const s = chapterStats(c);
      total += s.total;
      answered += s.answered;
    });
    const avg = history.length ? history.reduce((a, h) => a + h.score, 0) / history.length : null;
    const best = history.length ? Math.max(...history.map((h) => h.score)) : null;
    return { total, answered, pct: pct(answered, total), avg, best, exams: history.length };
  }

  /* ===================== Toast & Modal ===================== */
  function toast(msg, ms = 2600) {
    const root = $('#toast-root');
    if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(() => el.remove(), ms);
  }

  let modalOnClose = null;
  function openModal(html, { width = 480, onClose } = {}) {
    closeModal(true);
    $('#modal-root').innerHTML = `<div class="modal-backdrop" data-act="modal-backdrop"><div class="modal" style="max-width:${width}px" role="dialog" aria-modal="true">${html}</div></div>`;
    modalOnClose = onClose || null;
    const f = $('#modal-root [autofocus]');
    if (f) f.focus();
  }
  function closeModal(silent) {
    const root = $('#modal-root');
    if (root && root.innerHTML) {
      root.innerHTML = '';
      if (!silent && modalOnClose) modalOnClose();
    }
    modalOnClose = null;
  }
  const modalOpen = () => !!$('#modal-root').innerHTML;

  function confirmBox({ title, body, ok = 'Đồng ý', cancel = 'Hủy', danger = false, iconName = 'help' }) {
    return new Promise((resolve) => {
      openModal(
        `<div class="p-6">
          <div class="flex gap-4">
            <div class="w-11 h-11 rounded-full flex items-center justify-center flex-none ${danger ? 'bg-bad-soft text-bad' : 'bg-primary-soft text-primary'}">${icon(iconName)}</div>
            <div class="min-w-0">
              <h3 class="text-lg font-semibold">${title}</h3>
              <div class="text-sm text-muted mt-1 leading-relaxed">${body}</div>
            </div>
          </div>
          <div class="flex justify-end gap-2 mt-6">
            <button class="btn btn-ghost" data-act="confirm-no">${cancel}</button>
            <button class="btn ${danger ? 'bg-bad text-white hover:bg-red-600' : 'btn-primary'}" data-act="confirm-yes" autofocus>${ok}</button>
          </div>
        </div>`,
        { width: 440, onClose: () => resolve(false) }
      );
      confirmResolver = (v) => {
        closeModal(true);
        resolve(v);
      };
    });
  }
  let confirmResolver = null;

  /* ===================== Header ===================== */
  const NAV = [
    { key: 'home', label: 'Danh sách chương', href: '#/', ic: 'grid_view' },
    { key: 'practice', label: 'Ôn luyện', act: 'nav-practice', ic: 'menu_book' },
    { key: 'exam', label: 'Phòng thi', act: 'open-exam-setup', ic: 'timer' },
    { key: 'history', label: 'Kết quả thi', href: '#/history', ic: 'analytics' },
    { key: 'admin', label: 'Quản trị', href: '#/admin', ic: 'database' },
  ];
  let currentPage = 'home';
  let mobileMenu = false;

  function renderHeader() {
    const g = globalStats();
    const link = (n, mobile) => {
      const cls = `${mobile ? 'flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-primary-soft text-sm font-medium' : 'nav-link'} ${currentPage === n.key ? (mobile ? 'bg-primary-soft text-primary-dark' : 'active') : ''}`;
      const inner = `${mobile ? icon(n.ic) : ''}${n.label}`;
      return n.href
        ? `<a href="${n.href}" class="${cls}">${inner}</a>`
        : `<button data-act="${n.act}" class="${cls} text-left">${inner}</button>`;
    };
    $('#header').innerHTML = `
      <header class="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-line">
        <div class="max-w-[1280px] mx-auto px-4 md:px-8 h-16 flex items-center gap-4">
          <a href="#/" class="flex items-center gap-2 flex-none">
            <span class="w-9 h-9 rounded-lg bg-primary text-white flex items-center justify-center">${icon('school', 'icon-fill')}</span>
            <span class="text-xl font-bold text-primary-dark tracking-tight">EduQuiz</span>
          </a>
          <span class="hidden xl:inline-flex whitespace-nowrap chip bg-primary-soft text-primary-dark normal-case tracking-normal font-medium text-xs">Môn học: ${esc(SUBJECT.short)}</span>
          <nav class="hidden lg:flex items-center gap-1 ml-2">${NAV.map((n) => link(n)).join('')}</nav>
          <div class="ml-auto flex items-center gap-2">
            <div class="hidden sm:flex items-center gap-3 rounded-full bg-primary-soft px-4 py-1.5 whitespace-nowrap">
              <div class="flex items-center gap-1.5 text-primary-dark">${icon('workspace_premium', 'text-[18px]')}
                <div class="leading-tight"><div class="text-[10px] text-muted">Điểm TB</div><div class="text-xs font-bold">${g.avg == null ? '—' : fmtScore(g.avg) + '/10'}</div></div>
              </div>
              <span class="w-px h-6 bg-blue-200"></span>
              <div class="flex items-center gap-1.5 text-ok-dark">${icon('donut_large', 'text-[18px]')}
                <div class="leading-tight"><div class="text-[10px] text-muted">Tiến độ</div><div class="text-xs font-bold">${g.pct}%</div></div>
              </div>
            </div>
            <button class="w-9 h-9 rounded-full hover:bg-primary-soft text-muted flex items-center justify-center" data-act="toggle-theme" title="${isDark() ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}" aria-label="Đổi giao diện sáng/tối">${icon(isDark() ? 'light_mode' : 'dark_mode')}</button>
            <button class="w-9 h-9 rounded-full hover:bg-primary-soft text-muted flex items-center justify-center" data-act="help" title="Hướng dẫn">${icon('help')}</button>
            <button class="lg:hidden w-9 h-9 rounded-full hover:bg-primary-soft text-muted flex items-center justify-center" data-act="toggle-menu" title="Menu">${icon(mobileMenu ? 'close' : 'menu')}</button>
          </div>
        </div>
        ${mobileMenu ? `<div class="lg:hidden border-t border-line bg-white px-4 py-3 grid gap-1 fade-in">${NAV.map((n) => link(n, true)).join('')}</div>` : ''}
      </header>`;
    $('#footer-subject').textContent = 'Môn học: ' + SUBJECT.name;
  }

  /* ===================== Giao diện sáng / tối ===================== */
  const isDark = () => document.documentElement.classList.contains('dark');
  function setTheme(mode, save = true) {
    const root = document.documentElement;
    root.classList.add('theme-anim');
    root.classList.toggle('dark', mode === 'dark');
    if (save) { try { localStorage.setItem('eq_theme', mode); } catch {} }
    setTimeout(() => root.classList.remove('theme-anim'), 350);
    renderHeader();
  }
  // Theo hệ điều hành khi người dùng chưa tự chọn
  try {
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      let saved = null;
      try { saved = localStorage.getItem('eq_theme'); } catch {}
      if (!saved) setTheme(e.matches ? 'dark' : 'light', false);
    });
  } catch {}

  /* ===================== Router ===================== */
  let timerHandle = null;
  function stopTimer() {
    if (timerHandle) clearInterval(timerHandle);
    timerHandle = null;
  }

  function route() {
    stopTimer();
    closeModal(true);
    mobileMenu = false;
    const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    const [page, arg] = parts;
    const app = $('#app');
    try {
      switch (page) {
        case 'practice':
          currentPage = 'practice';
          renderPractice(arg);
          break;
        case 'exam':
          currentPage = 'exam';
          renderExam();
          break;
        case 'result':
          currentPage = 'history';
          renderResult(arg);
          break;
        case 'history':
          currentPage = 'history';
          renderHistory();
          break;
        case 'admin':
          currentPage = 'admin';
          renderAdmin();
          break;
        default:
          currentPage = 'home';
          renderHome();
      }
    } catch (err) {
      console.error(err);
      app.innerHTML = `<div class="max-w-xl mx-auto mt-16 card p-8 text-center"><div class="text-bad mb-2">${icon('error', 'text-4xl')}</div><h2 class="font-semibold text-lg">Đã xảy ra lỗi</h2><p class="text-muted text-sm mt-1">${esc(err.message)}</p><a class="btn btn-primary mt-4" href="#/">Về trang chủ</a></div>`;
    }
    renderHeader();
  }

  /* ===================== Trang chủ ===================== */
  let homeFilter = 'all';
  let homeQuery = '';

  function renderHome() {
    const g = globalStats();
    const active = LS.get(KEYS.active, null);
    const app = $('#app');
    app.innerHTML = `
    <div class="max-w-[1280px] mx-auto px-4 md:px-8 py-6 md:py-8 fade-in">
      ${active ? `
      <div class="card border-warn bg-warn-soft p-4 mb-6 flex flex-col sm:flex-row sm:items-center gap-3">
        <div class="flex items-center gap-3 flex-1 min-w-0">
          <span class="w-10 h-10 rounded-full bg-warn text-white flex items-center justify-center flex-none">${icon('pending_actions')}</span>
          <div class="min-w-0"><div class="font-semibold">Bạn có bài thi đang làm dở</div>
          <div class="text-sm text-muted truncate">${esc(active.title)} • đã làm ${Object.keys(active.answers).length}/${active.items.length} câu</div></div>
        </div>
        <div class="flex gap-2"><button class="btn btn-ghost btn-sm" data-act="discard-exam">Hủy bài</button><a href="#/exam" class="btn btn-warn btn-sm">${icon('play_arrow')}Tiếp tục làm bài</a></div>
      </div>` : ''}

      <section class="hero-bg card p-6 md:p-10 grid lg:grid-cols-12 gap-8 items-center">
        <div class="lg:col-span-8">
          <div class="flex flex-wrap gap-2 mb-4">
            <span class="chip bg-primary-soft text-primary-dark">${icon('database', 'text-[14px]')}Mã học phần: ${esc(SUBJECT.code)}</span>
            <span class="chip bg-slate-100 text-slate-600">${icon('quiz', 'text-[14px]')}Trắc nghiệm 1 đáp án</span>
            <span class="chip bg-ok-soft text-ok-dark">${icon('verified', 'text-[14px]')}Phản hồi tức thì</span>
          </div>
          <h1 class="text-[28px] leading-9 md:text-4xl md:leading-[2.75rem] font-bold tracking-tight">${esc(SUBJECT.name)}</h1>
          <p class="text-muted mt-3 max-w-2xl leading-relaxed">${esc(SUBJECT.description)}</p>
          <div class="bg-white border border-line rounded-xl p-4 mt-6 max-w-2xl">
            <div class="flex justify-between items-center gap-2 text-sm">
              <span class="font-semibold flex items-center gap-2">${icon('trending_up', 'text-primary')}Đã hoàn thành ${g.pct}% khối lượng ôn luyện</span>
              <span class="text-muted text-xs font-medium whitespace-nowrap">${g.answered}/${g.total} câu đã làm</span>
            </div>
            <div class="track mt-3"><div class="fill" style="width:${g.pct}%"></div></div>
            <div class="flex justify-between mt-2 text-xs text-muted">
              <span>${g.exams ? `Đã thi thử ${g.exams} lần` : 'Chưa có lượt thi thử nào'}</span>
              <span class="text-primary font-semibold">Điểm thi cao nhất: ${g.best == null ? '—' : fmtScore(g.best) + '/10'}</span>
            </div>
          </div>
        </div>
        <div class="lg:col-span-4 grid sm:grid-cols-3 lg:grid-cols-1 gap-3">
          ${statTile('menu_book', 'bg-primary-soft text-primary', `${CHAPTERS.length} Chương`, 'Chuyên đề trọng tâm thi')}
          ${statTile('quiz', 'bg-ok-soft text-ok-dark', `${g.total} Câu`, 'Ngân hàng đề chọn lọc')}
          ${statTile('timer', 'bg-warn-soft text-warn-dark', `${g.exams} Lần thi`, 'Bài thi mô phỏng hoàn tất')}
        </div>
      </section>

      <section class="mt-8 flex flex-col md:flex-row gap-3 md:items-center justify-between">
        <label class="relative flex-1 max-w-xl">
          <span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">${icon('search')}</span>
          <input id="home-search" class="input pl-10" placeholder="Tìm chương hoặc nội dung câu hỏi (VD: Cách mạng Tháng Tám, Đổi mới…)" value="${esc(homeQuery)}" />
        </label>
        <div class="seg" id="home-tabs"></div>
      </section>

      <section id="chapter-grid" class="grid md:grid-cols-2 gap-6 mt-6"></section>

      <section class="card p-6 md:p-8 mt-8 grid md:grid-cols-12 gap-6 items-center border-primary/30" style="background:linear-gradient(120deg,#1d4ed8,#2563eb 60%,#3b82f6)">
        <div class="md:col-span-8 text-white">
          <div class="chip bg-white/15 text-white mb-3">${icon('bolt', 'text-[14px]')}THI TỔNG HỢP</div>
          <h2 class="text-2xl font-bold">Thi thử tổng hợp nhiều chương</h2>
          <p class="text-blue-100 mt-2 leading-relaxed">Chọn các chương muốn kiểm tra, hệ thống bốc ngẫu nhiên câu hỏi từ ngân hàng ${g.total} câu, đếm ngược thời gian như phòng thi thật.</p>
        </div>
        <div class="md:col-span-4 flex md:justify-end">
          <button class="btn bg-white text-primary-dark hover:bg-blue-50 px-6 py-3" data-act="open-exam-setup" data-cids="${CHAPTERS.map((c) => c.id).join(',')}">${icon('play_circle')}Tạo đề tổng hợp</button>
        </div>
      </section>

      <section class="card p-6 md:p-8 mt-8">
        <div class="flex items-center gap-3 mb-6">
          <span class="w-11 h-11 rounded-full bg-primary-soft text-primary flex items-center justify-center">${icon('route')}</span>
          <div><h2 class="text-xl font-semibold">Lộ trình ôn tập đạt điểm cao</h2><p class="text-sm text-muted">Phương pháp 3 bước giúp ghi nhớ chắc và tự tin vào phòng thi</p></div>
        </div>
        <div class="grid md:grid-cols-3 gap-4">
          ${roadStep(1, 'menu_book', 'Ôn luyện từng chương', 'Luyện từng câu hỏi theo chương, nhận phản hồi đúng/sai ngay khi chọn đáp án để củng cố kiến thức.', 'check', 'Không áp lực thời gian')}
          ${roadStep(2, 'timer', 'Thi thử tính giờ', 'Làm bài kiểm tra mô phỏng với đồng hồ đếm ngược, câu hỏi được bốc ngẫu nhiên từ ngân hàng đề.', 'speed', 'Rèn luyện áp lực tốc độ')}
          ${roadStep(3, 'fact_check', 'Xem lại câu sai & tối ưu', 'Tra cứu bảng kết quả chi tiết, lọc các câu làm sai và thi lại riêng những câu đó cho đến khi thuộc.', 'auto_graph', 'Khắc phục triệt để lỗ hổng')}
        </div>
      </section>
    </div>`;
    renderHomeGrid();
  }

  const statTile = (ic, tone, big, small) => `
    <div class="card p-4 flex items-center gap-4">
      <span class="w-12 h-12 rounded-xl ${tone} flex items-center justify-center flex-none">${icon(ic)}</span>
      <div class="min-w-0"><div class="text-xl font-semibold leading-tight">${big}</div><div class="text-sm text-muted truncate">${small}</div></div>
    </div>`;
  const roadStep = (n, ic, title, body, ic2, foot) => `
    <div class="rounded-xl bg-primary-soft/60 border border-blue-100 p-5 flex flex-col">
      <div class="flex justify-between items-center"><span class="w-8 h-8 rounded-full bg-primary text-white text-sm font-bold flex items-center justify-center">${n}</span><span class="text-primary">${icon(ic)}</span></div>
      <h3 class="font-semibold text-lg mt-4">${title}</h3>
      <p class="text-sm text-muted mt-2 leading-relaxed flex-1">${body}</p>
      <div class="text-xs font-semibold text-primary-dark mt-4 flex items-center gap-1">${icon(ic2, 'text-[16px]')}${foot}</div>
    </div>`;

  function chapterStatus(s) {
    if (!s.answered) return { key: 'new', label: 'Chưa bắt đầu', cls: 'bg-slate-100 text-slate-600', ic: 'radio_button_unchecked' };
    if (s.answered === s.total) return { key: 'done', label: `Đã hoàn thành • đúng ${s.acc}%`, cls: 'bg-ok-soft text-ok-dark', ic: 'check_circle' };
    return { key: 'doing', label: `Đang ôn (${s.pct}%)`, cls: 'bg-primary-soft text-primary-dark', ic: 'auto_stories' };
  }

  function renderHomeGrid() {
    const q = homeQuery.trim();
    const fq = fold(q);
    const items = CHAPTERS.map((c) => {
      const s = chapterStats(c);
      const st = chapterStatus(s);
      const titleHit = fq && (fold(c.title).includes(fq) || fold(c.description).includes(fq) || fold(c.label).includes(fq));
      const qHits = fq ? c.questions.filter((x) => fold(x.q).includes(fq)).length : 0;
      return { c, s, st, match: !fq || titleHit || qHits > 0, qHits };
    });
    const counts = { all: items.length, doing: 0, done: 0, new: 0 };
    items.forEach((i) => counts[i.st.key]++);
    $('#home-tabs').innerHTML = [
      ['all', 'Tất cả chương'],
      ['doing', 'Đang ôn'],
      ['done', 'Đã hoàn thành'],
      ['new', 'Chưa bắt đầu'],
    ]
      .map(([k, l]) => `<button class="${homeFilter === k ? 'on' : ''}" data-act="home-filter" data-k="${k}">${l} (${counts[k]})</button>`)
      .join('');

    const list = items.filter((i) => i.match && (homeFilter === 'all' || i.st.key === homeFilter));
    const grid = $('#chapter-grid');
    if (!list.length) {
      grid.innerHTML = `<div class="md:col-span-2 card p-10 text-center text-muted">${icon('search_off', 'text-4xl text-slate-300')}<p class="mt-2">Không tìm thấy chương phù hợp.</p></div>`;
      return;
    }
    grid.innerHTML = list
      .map(({ c, s, st, qHits }) => {
        const fillColor = s.answered === s.total && s.total ? '#047857' : s.acc && s.acc < 50 ? '#b45309' : '#2563eb';
        const mins = Math.max(10, Math.round(Math.min(c.questions.length, 30) * 1));
        return `
        <article class="card card-hover p-6 flex flex-col">
          <div class="flex items-center justify-between gap-2">
            <span class="tag bg-primary-soft text-primary-dark">${esc(c.label || 'Chủ đề')}</span>
            <span class="chip ${st.cls}">${icon(st.ic, 'text-[14px]')}${st.label}</span>
          </div>
          <h3 class="text-lg font-semibold mt-3 leading-snug">${hl(c.title, q)}</h3>
          <p class="text-sm text-muted mt-2 leading-relaxed line-clamp-3">${hl(c.description, q)}</p>
          ${qHits ? `<div class="mt-2 text-xs font-medium text-warn-dark flex items-center gap-1">${icon('manage_search', 'text-[16px]')}${qHits} câu hỏi chứa “${esc(q)}”</div>` : ''}
          <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted mt-4">
            <span class="flex items-center gap-1">${icon('format_list_numbered', 'text-[16px]')}${s.total} câu hỏi</span><span>•</span>
            <span class="flex items-center gap-1">${icon('schedule', 'text-[16px]')}~${mins} phút thi thử</span><span>•</span>
            <span class="flex items-center gap-1">${icon('emoji_events', 'text-[16px]')}Điểm cao nhất: ${s.best < 0 ? '—' : fmtScore(s.best)}</span>
          </div>
          <div class="border-t border-line mt-4 pt-4">
            <div class="flex justify-between text-xs mb-2"><span class="text-muted font-medium">Tiến độ giải đề</span><span class="font-semibold" style="color:${fillColor}">${s.answered}/${s.total} câu (${s.pct}%)</span></div>
            <div class="track"><div class="fill" style="width:${s.pct}%;background:${fillColor}"></div></div>
            ${s.answered ? `<div class="flex gap-4 text-xs mt-2"><span class="text-ok-dark font-medium">✓ Đúng ${s.correct}</span><span class="text-bad-dark font-medium">✗ Sai ${s.wrong}</span></div>` : ''}
          </div>
          <div class="grid grid-cols-2 gap-3 mt-auto pt-6">
            <a href="#/practice/${c.id}" class="btn btn-soft">${icon(s.answered ? 'replay' : 'edit_note')}Ôn luyện ngay</a>
            <button class="btn btn-primary" data-act="open-exam-setup" data-cids="${c.id}">${icon('play_arrow')}Bắt đầu thi</button>
          </div>
        </article>`;
      })
      .join('');
  }

  /* ===================== Ôn luyện ===================== */
  let P = { cid: null, idx: 0, filter: 'all' };
  let autoNextTimer = null;
  let lastPracticeKey = null;
  let feedbackAnim = false;
  let lastExamKey = null;

  function practiceList(c, filter) {
    const p = progress[c.id] || {};
    const bm = new Set(bookmarks[c.id] || []);
    const all = c.questions.map((_, i) => i);
    switch (filter) {
      case 'wrong': return all.filter((i) => p[i] && p[i] !== c.questions[i].a);
      case 'todo': return all.filter((i) => !p[i]);
      case 'saved': return all.filter((i) => bm.has(i));
      default: return all;
    }
  }

  function renderPractice(cid) {
    const c = chap(cid) || chap(prefs.lastPractice) || CHAPTERS[0];
    if (!c) return (location.hash = '#/');
    if (!cid || c.id !== cid) return location.replace('#/practice/' + c.id);
    if (P.cid !== c.id) {
      const saved = prefs.pos[c.id];
      const p = progress[c.id] || {};
      let first = c.questions.findIndex((_, i) => !p[i]);
      P = { cid: c.id, idx: saved != null && saved < c.questions.length ? saved : Math.max(0, first), filter: 'all' };
    }
    prefs.lastPractice = c.id;
    savePrefs();
    drawPractice();
  }

  function drawPractice() {
    clearTimeout(autoNextTimer);
    const c = chap(P.cid);
    const s = chapterStats(c);
    const q = c.questions[P.idx];
    const p = progress[c.id] || {};
    const sel = p[P.idx];
    const done = !!sel;
    const ok = sel === q.a;
    const bm = (bookmarks[c.id] || []).includes(P.idx);
    const list = practiceList(c, P.filter);
    const posInList = list.indexOf(P.idx);
    const prevIdx = posInList > 0 ? list[posInList - 1] : posInList === -1 ? list.filter((i) => i < P.idx).pop() : undefined;
    const nextIdx = posInList >= 0 ? list[posInList + 1] : list.find((i) => i > P.idx);
    const correctOpt = q.o.find((o) => o.key === q.a);
    const selOpt = q.o.find((o) => o.key === sel);
    const prevScroll = $('#practice-grid')?.scrollTop;

    const options = q.o
      .map((o, i) => {
        let cls = 'opt', right = '', sub = '';
        if (!done) cls += ' interactive';
        else if (o.key === q.a) {
          cls += ' correct';
          right = `<span class="chip bg-ok text-white">${icon('check_circle', 'text-[14px]')}Chính xác</span>`;
          sub = `<div class="text-xs font-medium text-ok-dark mt-0.5">Đáp án chính xác</div>`;
        } else if (o.key === sel) {
          cls += ' wrong';
          right = `<span class="chip bg-white text-bad border border-red-200">${icon('cancel', 'text-[14px]')}Sai</span>`;
          sub = `<div class="text-xs font-medium text-bad-dark mt-0.5">Lựa chọn của bạn (chưa đúng)</div>`;
        } else cls += ' dim';
        const keyContent = done && o.key === q.a ? icon('check', 'text-[18px]') : done && o.key === sel ? icon('close', 'text-[18px]') : LETTERS[i];
        return `<button class="${cls}" ${done ? 'disabled' : `data-act="practice-pick" data-key="${esc(o.key)}"`}>
            <span class="opt-key">${keyContent}</span>
            <span class="opt-text"><span class="font-semibold">${LETTERS[i]}.</span> ${esc(o.text)}${sub}</span>
            ${right}
          </button>`;
      })
      .join('');

    const letterOf = (key) => LETTERS[q.o.findIndex((o) => o.key === key)];
    const animFeedback = feedbackAnim;
    feedbackAnim = false;
    const feedback = !done
      ? ''
      : ok
      ? `<div id="practice-feedback" class="card p-6 mt-6 ${animFeedback ? 'fade-in' : ''}">
          <div class="rounded-xl bg-ok-soft border border-emerald-200 p-5 flex gap-4">
            <span class="w-10 h-10 rounded-full bg-ok text-white flex items-center justify-center flex-none">${icon('check', 'text-[22px]')}</span>
            <div><div class="text-lg font-semibold text-ok-dark">Chính xác! Đáp án ${letterOf(q.a)} là câu trả lời đúng.</div>
            <p class="text-sm text-emerald-800/80 mt-1">Tiếp tục giữ phong độ nhé. Bạn đã trả lời đúng ${s.correct}/${s.answered} câu trong chương này.</p></div>
          </div>
          ${q.x ? explainBlock(q, sel, q.o) : ''}
        </div>`
      : q.x
      ? `<div id="practice-feedback" class="card p-6 mt-6 ${animFeedback ? 'fade-in' : ''}">
          <div class="rounded-xl bg-bad-soft border border-red-200 p-5 flex gap-4">
            <span class="w-10 h-10 rounded-full bg-bad-dark text-white flex items-center justify-center flex-none font-bold text-lg">!</span>
            <div><div class="text-lg font-semibold text-bad-dark">Chưa chính xác! Bạn đã chọn <u>${letterOf(sel)}</u>, đáp án đúng là <u>${letterOf(q.a)}</u>.</div>
            <p class="text-sm text-red-900/70 mt-1">Đọc phần giải thích bên dưới để hiểu vì sao sai và ghi nhớ đáp án đúng.</p></div>
          </div>
          ${explainBlock(q, sel, q.o)}
        </div>`
      : `<div class="card p-6 mt-6 fade-in">
          <div class="rounded-xl bg-bad-soft border border-red-200 p-5 flex gap-4">
            <span class="w-10 h-10 rounded-full bg-bad-dark text-white flex items-center justify-center flex-none font-bold text-lg">!</span>
            <div><div class="text-lg font-semibold text-bad-dark">Chưa chính xác! Bạn đã chọn <u>${letterOf(sel)}</u>, đáp án đúng là <u>${letterOf(q.a)}</u>.</div>
            <p class="text-sm text-red-900/70 mt-1">Hãy đọc kỹ lại câu hỏi và ghi nhớ đáp án đúng bên dưới để không nhầm lẫn trong bài thi chính thức.</p></div>
          </div>
          <div class="rounded-xl bg-primary-soft/70 border border-blue-100 p-5 mt-4">
            <div class="flex items-center gap-2 text-primary-dark font-semibold">${icon('lightbulb')}Ghi nhớ đáp án</div>
            <div class="mt-3 flex gap-3 text-sm leading-relaxed"><span class="text-bad mt-0.5">${icon('radio_button_unchecked', 'text-[18px]')}</span><div><b>Bạn chọn ${letterOf(sel)}:</b> ${esc(selOpt?.text)}</div></div>
            <div class="mt-2 flex gap-3 text-sm leading-relaxed"><span class="text-ok mt-0.5">${icon('check_circle', 'text-[18px]')}</span><div><b>Đáp án đúng ${letterOf(q.a)}:</b> <span class="bg-ok-soft text-ok-dark font-semibold px-1 rounded">${esc(correctOpt?.text)}</span></div></div>
            <div class="mt-4 rounded-lg bg-warn-soft border border-amber-200 px-4 py-3 flex gap-3 items-start">
              <span class="w-8 h-8 rounded-lg bg-warn-dark text-white flex items-center justify-center flex-none">${icon('auto_awesome', 'text-[18px]')}</span>
              <div class="text-sm"><div class="text-[11px] font-bold tracking-wider text-warn-dark">MẸO ÔN TẬP</div><div class="italic text-amber-900">Câu này đã được đưa vào bộ lọc “Câu sai”. Hãy làm lại sau ít phút để ghi nhớ lâu hơn.</div></div>
            </div>
          </div>
        </div>`;

    const legend = `
      <div class="flex flex-wrap gap-3 text-xs bg-canvas rounded-lg px-3 py-2 mt-3">
        <span class="flex items-center gap-1"><i class="w-2.5 h-2.5 rounded-full bg-ok-dark"></i>Đúng (${s.correct})</span>
        <span class="flex items-center gap-1"><i class="w-2.5 h-2.5 rounded-full bg-bad-dark"></i>Sai (${s.wrong})</span>
        <span class="flex items-center gap-1"><i class="w-2.5 h-2.5 rounded-full bg-white border border-slate-300"></i>Chưa làm (${s.total - s.answered})</span>
      </div>`;
    const bmSet = new Set(bookmarks[c.id] || []);
    const cells = list
      .map((i) => {
        const v = p[i];
        const cls = v ? (v === c.questions[i].a ? 'ok' : 'bad') : '';
        return `<button class="qcell ${cls} ${bmSet.has(i) ? 'flag' : ''} ${i === P.idx ? 'current' : ''}" data-act="practice-go" data-i="${i}" title="Câu ${i + 1}">${i + 1}</button>`;
      })
      .join('');

    $('#app').innerHTML = `
    <div class="bg-white border-b border-line">
      <div class="max-w-[1280px] mx-auto px-4 md:px-8 py-4 flex flex-col lg:flex-row lg:items-center gap-4">
        <div class="flex-1 min-w-0">
          <nav class="text-xs text-muted flex items-center gap-1 flex-wrap">
            <a href="#/" class="hover:text-primary">Trang chủ</a>${icon('chevron_right', 'text-[16px]')}
            <span class="truncate max-w-[260px]">${esc(c.label)}: ${esc(c.title)}</span>${icon('chevron_right', 'text-[16px]')}
            <span class="text-primary font-semibold">Chế độ Ôn luyện</span>
          </nav>
          <div class="flex flex-wrap gap-2 mt-2">
            <span class="chip bg-primary-soft text-primary-dark normal-case tracking-normal text-xs">${icon('menu_book', 'text-[16px]')}Chế độ: Ôn luyện tự do (phản hồi tức thì)</span>
            <span class="chip bg-ok-soft text-ok-dark normal-case tracking-normal text-xs">${icon('psychology', 'text-[16px]')}Tự điều chỉnh nhịp học</span>
          </div>
        </div>
        <div class="w-full lg:w-64">
          <div class="flex justify-between text-xs mb-1.5"><span class="font-medium">Tiến độ câu hỏi</span><span><b class="text-primary">${s.answered} / ${s.total}</b> <span class="text-muted">(${s.pct}%)</span></span></div>
          <div class="track"><div class="fill" style="width:${s.pct}%"></div></div>
        </div>
        <div class="flex gap-2">
          <label class="btn btn-ghost btn-sm relative cursor-pointer">${icon('swap_horiz', 'text-[18px]')}Đổi chương
            <select class="absolute inset-0 opacity-0 cursor-pointer" data-change="practice-switch">
              ${CHAPTERS.map((x) => `<option value="${x.id}" ${x.id === c.id ? 'selected' : ''}>${esc(x.label)} — ${esc(x.title)}</option>`).join('')}
            </select>
          </label>
          <a href="#/" class="btn btn-ghost btn-sm">${icon('close', 'text-[18px]')}Kết thúc</a>
        </div>
      </div>
    </div>

    <div class="max-w-[1280px] mx-auto px-4 md:px-8 py-6 grid lg:grid-cols-12 gap-6">
      <div class="lg:col-span-8 xl:col-span-9 min-w-0">
        <div class="card p-6 md:p-8 ${lastPracticeKey !== P.cid + ':' + P.idx ? 'fade-in' : ''}">
          <div class="flex flex-wrap items-center gap-2">
            <span class="chip bg-slate-100 text-slate-600 normal-case tracking-normal text-xs">Câu hỏi ${P.idx + 1}/${c.questions.length}</span>
            <span class="chip bg-primary-soft text-primary-dark normal-case tracking-normal text-xs">Dạng: Trắc nghiệm 1 đáp án</span>
            <span class="chip bg-warn-soft text-warn-dark normal-case tracking-normal text-xs">Mã câu gốc: #${esc(q.n)}</span>
            <button class="ml-auto btn btn-ghost btn-sm ${bm ? '!border-warn !bg-warn-soft !text-warn-dark' : ''}" data-act="practice-bookmark">${icon('bookmark', `text-[18px] ${bm ? 'icon-fill' : ''}`)}${bm ? 'Đã lưu' : 'Lưu câu hỏi'}</button>
          </div>
          <h2 class="text-xl md:text-[22px] font-semibold leading-relaxed mt-5">${esc(q.q)}</h2>
          <div class="grid gap-3 mt-6">${options}</div>
          ${!done ? `<p class="text-xs text-muted mt-4 hidden md:block">Mẹo: nhấn <kbd>A</kbd>–<kbd>D</kbd> hoặc <kbd>1</kbd>–<kbd>4</kbd> để chọn nhanh, <kbd>←</kbd> <kbd>→</kbd> để chuyển câu.</p>` : ''}
        </div>
        ${feedback}
        <div class="card p-4 mt-6 flex flex-wrap items-center gap-3">
          <button class="btn btn-ghost" data-act="practice-go" data-i="${prevIdx ?? ''}" ${prevIdx == null ? 'disabled' : ''}>${icon('arrow_back')}Câu trước${prevIdx != null ? ` (#${prevIdx + 1})` : ''}</button>
          <div class="flex-1"></div>
          ${done ? `<button class="btn btn-ghost" data-act="practice-redo">${icon('replay')}Làm lại câu này</button>` : ''}
          ${nextIdx != null
            ? `<button class="btn btn-primary" data-act="practice-go" data-i="${nextIdx}">Câu tiếp theo (#${nextIdx + 1})${icon('arrow_forward')}</button>`
            : `<a class="btn btn-primary" href="#/">${icon('flag')}Hoàn thành</a>`}
        </div>
      </div>

      <aside class="lg:col-span-4 xl:col-span-3">
        <div class="card p-5 lg:sticky lg:top-24 flex flex-col lg:max-h-[calc(100vh-7.5rem)]">
          <div class="flex items-center justify-between">
            <h3 class="font-semibold whitespace-nowrap">Ma trận câu hỏi <span class="text-muted font-normal">(${c.questions.length})</span></h3>
            <span class="text-xs text-muted whitespace-nowrap">${esc(c.label)}</span>
          </div>
          ${legend}
          <div class="seg w-full mt-3 !grid grid-cols-4">
            ${[['all', 'Tất cả'], ['wrong', 'Câu sai'], ['todo', 'Chưa làm'], ['saved', 'Đã lưu']]
              .map(([k, l]) => `<button class="!px-1 !text-xs whitespace-nowrap ${P.filter === k ? 'on' : ''}" data-act="practice-filter" data-k="${k}">${l}</button>`)
              .join('')}
          </div>
          <div id="practice-grid" class="scroll-panel side-grid mt-4">
            ${list.length ? `<div class="qgrid">${cells}</div>` : `<div class="text-center text-sm text-muted py-8">${icon('inbox', 'text-3xl text-slate-300')}<div class="mt-1">Không có câu nào trong bộ lọc này.</div></div>`}
          </div>
          <div class="flex flex-wrap gap-2 justify-between items-center text-xs text-muted mt-3 pt-3 border-t border-line">
            <span>Bấm số để nhảy tới câu</span>
            <label class="flex items-center gap-1.5 cursor-pointer select-none"><input type="checkbox" data-change="toggle-autonext" ${prefs.autoNext ? 'checked' : ''} class="accent-primary">Tự chuyển khi đúng</label>
          </div>
          <div class="grid grid-cols-2 gap-2 mt-3">
            <button class="btn btn-soft btn-sm" data-act="open-exam-setup" data-cids="${c.id}">${icon('timer', 'text-[18px]')}Thi chương này</button>
            <button class="btn btn-danger btn-sm" data-act="practice-reset">${icon('restart_alt', 'text-[18px]')}Làm lại từ đầu</button>
          </div>
        </div>
      </aside>
    </div>`;
    lastPracticeKey = P.cid + ':' + P.idx;
    const grid = $('#practice-grid');
    if (grid) {
      if (prevScroll != null) grid.scrollTop = prevScroll;
      const cur = $('.qcell.current', grid);
      if (cur) {
        const top = cur.offsetTop - grid.offsetTop;
        if (top < grid.scrollTop || top > grid.scrollTop + grid.clientHeight - 48) grid.scrollTop = top - grid.clientHeight / 2;
      }
    }
  }

  /**
   * Khối lời giải thích: vì sao phương án đã chọn sai + giải thích đáp án đúng + phân tích từng phương án.
   * @param q     câu hỏi (có q.x = { e, w, d })
   * @param sel   khóa phương án người dùng chọn (có thể null)
   * @param opts  danh sách phương án theo thứ tự hiển thị (để gán đúng chữ cái A/B/C/D)
   */
  function explainBlock(q, sel, opts, { compact = false } = {}) {
    const x = q.x;
    if (!x) return '';
    const w = x.w || {};
    const L = (key) => LETTERS[opts.findIndex((o) => o.key === key)] || key;
    const wrong = sel && sel !== q.a;
    const correctOpt = opts.find((o) => o.key === q.a);
    const selOpt = opts.find((o) => o.key === sel);
    const pad = compact ? 'p-4' : 'p-5';
    const analysis = opts
      .map((o) => {
        const isA = o.key === q.a, isSel = o.key === sel;
        const note = isA ? x.e : w[o.key] || '';
        return `<li class="flex gap-3 py-2.5 ${isSel && !isA ? 'bg-bad-soft -mx-3 px-3 rounded-lg' : ''}">
          <span class="w-6 h-6 rounded-full flex-none flex items-center justify-center text-[11px] font-bold ${isA ? 'bg-ok text-white' : isSel ? 'bg-bad text-white' : 'bg-slate-100 text-slate-500'}">${L(o.key)}</span>
          <div class="min-w-0 text-sm leading-relaxed">
            <div class="font-semibold ${isA ? 'text-ok-dark' : isSel ? 'text-bad-dark' : 'text-ink'}">${esc(o.text)}
              ${isA ? `<span class="chip bg-ok-soft text-ok-dark ml-1 align-middle">ĐÚNG</span>` : `<span class="chip bg-slate-100 text-slate-500 ml-1 align-middle">SAI</span>`}
              ${isSel ? `<span class="chip ${isA ? 'bg-ok text-white' : 'bg-bad text-white'} ml-1 align-middle">BẠN CHỌN</span>` : ''}
            </div>
            ${!isA && note ? `<div class="text-muted mt-0.5">${esc(note)}</div>` : ''}
          </div>
        </li>`;
      })
      .join('');

    return `
      <div class="rounded-xl bg-primary-soft/70 border border-blue-100 ${pad} mt-4 space-y-4">
        ${wrong && w[sel] ? `
        <div class="rounded-lg bg-white border border-red-200 p-4">
          <div class="flex items-center gap-2 text-bad-dark font-semibold text-sm">${icon('cancel', 'text-[18px]')}Vì sao phương án ${L(sel)} sai?</div>
          <div class="text-sm text-slate-700 mt-1"><span class="text-muted">“${esc(selOpt?.text)}”</span> — ${esc(w[sel])}</div>
        </div>` : ''}
        <div class="rounded-lg bg-white border border-emerald-200 p-4">
          <div class="flex items-center gap-2 text-ok-dark font-semibold text-sm">${icon('lightbulb', 'text-[18px]')}Giải thích đáp án đúng ${L(q.a)}: <span class="font-semibold text-ink">${esc(correctOpt?.text)}</span></div>
          <div class="text-sm text-slate-700 mt-1.5 leading-relaxed">${esc(x.e)}</div>
        </div>
        ${x.d ? `
        <div class="rounded-lg bg-warn-soft border border-amber-200 px-4 py-3 flex gap-3 items-start">
          <span class="text-warn-dark">${icon('report', 'text-[20px]')}</span>
          <div class="text-sm"><div class="text-[11px] font-bold tracking-wider text-warn-dark">LƯU Ý VỀ ĐÁP ÁN</div><div class="text-amber-900 mt-0.5">${esc(x.d)}</div></div>
        </div>` : ''}
        ${Object.keys(w).length ? `
        <details class="group rounded-lg bg-white border border-line" ${wrong && !compact ? 'open' : ''}>
          <summary class="cursor-pointer select-none list-none flex items-center gap-2 px-4 py-3 text-sm font-semibold text-primary-dark">
            ${icon('list_alt', 'text-[18px]')}Phân tích từng phương án
            <span class="ml-auto transition-transform group-open:rotate-180">${icon('expand_more', 'text-[20px]')}</span>
          </summary>
          <ul class="px-4 pb-2 divide-y divide-line border-t border-line">${analysis}</ul>
        </details>` : ''}
      </div>`;
  }

  function practiceGo(i, scroll = true) {
    if (i == null || isNaN(i)) return;
    P.idx = i;
    prefs.pos[P.cid] = i;
    savePrefs();
    drawPractice();
    if (scroll && window.scrollY > 200) window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function practicePick(key) {
    const c = chap(P.cid);
    const q = c.questions[P.idx];
    (progress[c.id] = progress[c.id] || {})[P.idx] = key;
    saveProgress();
    feedbackAnim = true;
    drawPractice();
    if (key !== q.a) {
      const fb = $('#practice-feedback');
      if (fb && fb.getBoundingClientRect().top > window.innerHeight - 160)
        setTimeout(() => fb.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
    }
    renderHeader();
    if (prefs.autoNext && key === q.a) {
      const list = practiceList(c, P.filter);
      const next = list.find((i) => i > P.idx);
      if (next != null) autoNextTimer = setTimeout(() => practiceGo(next), 800);
    }
  }

  /* ===================== Thiết lập đề thi ===================== */
  function openExamSetup(cids) {
    const cfg = prefs.examCfg || { count: 30, minutes: 30, shuffleOpts: false };
    let selected = (cids && cids.length ? cids : [prefs.lastPractice || CHAPTERS[0]?.id]).filter((id) => chap(id));
    const COUNTS = [10, 20, 30, 40, 50];
    const MINS = [15, 30, 45, 60, 90];
    const poolSize = () => selected.reduce((n, id) => n + chap(id).questions.length, 0);
    const pill = (on) =>
      `inline-flex items-center justify-center h-9 px-2 whitespace-nowrap rounded-lg text-sm font-semibold border-[1.5px] transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
        on ? 'bg-primary border-primary text-white' : 'bg-white border-line text-slate-700 hover:border-primary hover:text-primary-dark'
      }`;

    // Dựng khung modal MỘT lần
    openModal(
      `<div class="p-6 border-b border-line flex items-start gap-4">
        <span class="w-11 h-11 rounded-xl bg-primary text-white flex items-center justify-center flex-none">${icon('timer')}</span>
        <div class="flex-1 min-w-0"><h3 class="text-lg font-semibold">Thiết lập bài thi thử</h3><p class="text-sm text-muted">Câu hỏi được bốc ngẫu nhiên từ các chương bạn chọn.</p></div>
        <button class="w-9 h-9 -mr-2 -mt-1 rounded-full flex items-center justify-center text-muted hover:bg-canvas hover:text-ink" data-act="modal-close">${icon('close')}</button>
      </div>
      <div class="p-6 space-y-6">
        <div>
          <div class="flex items-center justify-between mb-2">
            <div class="text-sm font-semibold">Phạm vi kiến thức <span class="text-muted font-normal" id="su-selcount"></span></div>
            <button class="text-xs font-semibold text-primary hover:underline" data-act="setup-all" id="su-all"></button>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2" id="su-chapters">
            ${CHAPTERS.map(
              (c) => `<label class="su-ch min-w-0 flex items-center gap-3 px-3 py-2.5 rounded-lg border-[1.5px] cursor-pointer transition-colors" data-cid="${c.id}">
                <input type="checkbox" class="accent-primary w-4 h-4 flex-none" data-change="setup-chapter" value="${c.id}">
                <span class="flex-1 min-w-0">
                  <span class="block text-[11px] font-semibold tracking-wide text-primary-dark uppercase">${esc(c.label)}</span>
                  <span class="block text-sm leading-snug line-clamp-2">${esc(c.title)}</span>
                </span>
                <span class="chip bg-white border border-line text-slate-600 flex-none">${c.questions.length} câu</span>
              </label>`
            ).join('')}
          </div>
        </div>
        <div class="grid sm:grid-cols-2 gap-6">
          <div>
            <div class="text-sm font-semibold mb-2">Số câu hỏi <span class="text-muted font-normal" id="su-max"></span></div>
            <div class="grid grid-cols-3 gap-2 mb-3" id="su-counts"></div>
            <input type="number" min="1" class="input" id="su-count" data-change="setup-count-input">
          </div>
          <div>
            <div class="text-sm font-semibold mb-2">Thời gian làm bài <span class="text-muted font-normal">(phút)</span></div>
            <div class="grid grid-cols-3 gap-2 mb-3" id="su-mins"></div>
            <input type="number" min="0" class="input" id="su-min" data-change="setup-min-input" placeholder="0 = không giới hạn">
          </div>
        </div>
        <label class="flex items-start gap-3 p-3 rounded-lg bg-canvas border border-line cursor-pointer">
          <input type="checkbox" class="accent-primary w-4 h-4 mt-0.5" data-change="setup-shuffle" ${cfg.shuffleOpts ? 'checked' : ''}>
          <span class="text-sm"><span class="font-semibold">Đảo thứ tự đáp án</span><span class="block text-muted text-xs mt-0.5">Lưu ý: một số câu có đáp án dạng “Cả A và B đều đúng” sẽ khó hiểu khi bị đảo.</span></span>
        </label>
        <div class="rounded-lg bg-primary-soft text-primary-dark text-sm px-4 py-3 flex items-center gap-2" id="su-summary"></div>
      </div>
      <div class="px-6 pb-6 flex justify-end gap-2">
        <button class="btn btn-ghost" data-act="modal-close">Hủy</button>
        <button class="btn btn-primary" data-act="setup-start" id="su-start">${icon('play_arrow')}Bắt đầu làm bài</button>
      </div>`,
      { width: 760 }
    );

    // Chỉ cập nhật phần thay đổi — không dựng lại modal
    const update = () => {
      const pool = poolSize();
      const count = Math.min(cfg.count, pool) || 0;
      $$('#su-chapters .su-ch').forEach((el) => {
        const on = selected.includes(el.dataset.cid);
        el.classList.toggle('border-primary', on);
        el.classList.toggle('bg-primary-soft', on);
        el.classList.toggle('border-line', !on);
        el.classList.toggle('hover:border-blue-300', !on);
        $('input', el).checked = on;
      });
      $('#su-selcount').textContent = `(${selected.length}/${CHAPTERS.length} chương)`;
      $('#su-all').textContent = selected.length === CHAPTERS.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả';
      $('#su-max').textContent = `(tối đa ${pool})`;
      const isAll = pool > 0 && cfg.count >= pool;
      $('#su-counts').innerHTML =
        COUNTS.map((n) => `<button class="${pill(!isAll && cfg.count === n)}" data-act="setup-count" data-n="${n}" ${n > pool ? 'disabled' : ''}>${n}</button>`).join('') +
        `<button class="${pill(isAll)}" data-act="setup-count" data-n="${pool}" ${!pool ? 'disabled' : ''}>Tất cả</button>`;
      $('#su-mins').innerHTML =
        MINS.map((n) => `<button class="${pill(cfg.minutes === n)}" data-act="setup-min" data-n="${n}">${n}′</button>`).join('') +
        `<button class="${pill(cfg.minutes === 0)}" data-act="setup-min" data-n="0" title="Không giới hạn">∞</button>`;
      const ci = $('#su-count'), mi = $('#su-min');
      ci.max = pool;
      if (document.activeElement !== ci) ci.value = count;
      if (document.activeElement !== mi) mi.value = cfg.minutes;
      $('#su-summary').innerHTML = `${icon('info', 'text-[18px]')}<span>Đề gồm <b>${count}</b> câu • Thang điểm 10 • ${cfg.minutes ? `Thời lượng <b>${cfg.minutes} phút</b>` : '<b>Không giới hạn thời gian</b>'}</span>`;
      $('#su-start').disabled = !count;
    };

    setupCtx = {
      cfg,
      get selected() { return selected; },
      toggle(id, on) {
        selected = on ? [...new Set([...selected, id])] : selected.filter((x) => x !== id);
        selected = CHAPTERS.map((c) => c.id).filter((x) => selected.includes(x));
        update();
      },
      toggleAll() {
        selected = selected.length === CHAPTERS.length ? [] : CHAPTERS.map((c) => c.id);
        update();
      },
      redraw: update,
    };
    update();
  }
  let setupCtx = null;

  async function startExam(cids, count, minutes, shuffleOpts, fixedItems) {
    const existing = LS.get(KEYS.active, null);
    if (existing) {
      const ok = await confirmBox({
        title: 'Thay thế bài thi đang làm?',
        body: `Bạn đang có bài “${esc(existing.title)}” chưa nộp. Bắt đầu bài mới sẽ hủy bài đó.`,
        ok: 'Bắt đầu bài mới',
        danger: true,
        iconName: 'warning',
      });
      if (!ok) return;
    }
    let items;
    if (fixedItems) items = fixedItems;
    else {
      const pool = [];
      cids.forEach((cid) => chap(cid).questions.forEach((q, i) => pool.push({ cid, i })));
      items = shuffle(pool).slice(0, count);
    }
    items = items.map((it) => {
      const q = chap(it.cid)?.questions[it.i];
      const keys = q.o.map((o) => o.key);
      return { cid: it.cid, i: it.i, order: shuffleOpts ? shuffle(keys) : keys };
    });
    const title =
      cids.length === 1 ? `Bài thi thử — ${chap(cids[0]).label}: ${chap(cids[0]).title}` : `Bài thi tổng hợp ${cids.length} chương`;
    const exam = { id: uid(), title, cids, items, answers: {}, flags: {}, cur: 0, start: Date.now(), limit: minutes * 60, shuffleOpts, config: { count: items.length, minutes } };
    LS.set(KEYS.active, exam);
    closeModal(true);
    if (location.hash === '#/exam') route();
    else location.hash = '#/exam';
  }

  /* ===================== Phòng thi ===================== */
  let EX = null;
  const saveExam = () => LS.set(KEYS.active, EX);
  const examQ = (k) => {
    const it = EX.items[k];
    const q = chap(it.cid)?.questions[it.i];
    return { it, q, opts: it.order.map((key) => q.o.find((o) => o.key === key)) };
  };
  const remaining = () => (EX.limit ? EX.limit - (Date.now() - EX.start) / 1000 : null);

  function renderExam() {
    EX = LS.get(KEYS.active, null);
    if (!EX || !EX.items.every((it) => chap(it.cid)?.questions[it.i])) {
      if (EX) LS.del(KEYS.active);
      EX = null;
      toast('Không có bài thi nào đang diễn ra.');
      return location.replace('#/');
    }
    if (EX.limit && remaining() <= 0) return submitExam(true);
    drawExam();
    if (EX.limit) {
      timerHandle = setInterval(() => {
        const r = remaining();
        $$('.js-timer').forEach((el) => {
          el.querySelector('.js-time').textContent = fmtTime(r);
          el.classList.toggle('critical', r < 300);
        });
        if (r <= 0) {
          stopTimer();
          submitExam(true);
        }
      }, 1000);
    }
  }

  function drawExam() {
    const total = EX.items.length;
    const k = EX.cur;
    const { it, q, opts } = examQ(k);
    const c = chap(it.cid);
    const sel = EX.answers[k];
    const flagged = !!EX.flags[k];
    const answered = Object.keys(EX.answers).length;
    const flags = Object.keys(EX.flags).filter((x) => EX.flags[x]).length;
    const r = remaining();
    const point = 10 / total;
    const prevScroll = $('#exam-grid')?.scrollTop;
    const timerHtml = (extra = '') =>
      EX.limit
        ? `<div class="timer js-timer ${r < 300 ? 'critical' : ''} ${extra}">${icon('schedule', 'text-[20px]')}<div class="leading-tight"><div class="text-[10px] font-semibold tracking-wider opacity-80">THỜI GIAN CÒN LẠI</div><div class="js-time text-lg">${fmtTime(r)}</div></div></div>`
        : `<div class="timer ${extra}">${icon('all_inclusive', 'text-[20px]')}<span class="text-sm">Không giới hạn</span></div>`;

    $('#app').innerHTML = `
    <div class="bg-white border-b border-line sticky top-16 z-30">
      <div class="max-w-[1280px] mx-auto px-4 md:px-8 py-3 flex items-center gap-4">
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2 text-xs flex-wrap">
            <span class="chip bg-primary-soft text-primary-dark">${icon('lock', 'text-[14px]')}CHẾ ĐỘ THI CHÍNH THỨC</span>
            <span class="text-muted hidden sm:inline">•</span><span class="font-medium text-muted truncate hidden sm:inline">${EX.cids.map((id) => esc(chap(id)?.label)).join(', ')}</span>
          </div>
          <div class="font-semibold mt-1 truncate">${esc(EX.title)}</div>
          <div class="text-xs text-muted hidden md:block">Quy mô: <b>${total} câu hỏi</b> • Thang điểm: <b>10</b> • Thời lượng: <b>${EX.limit ? EX.limit / 60 + ' phút' : 'không giới hạn'}</b></div>
        </div>
        ${timerHtml()}
        <button class="btn btn-primary hidden sm:inline-flex" data-act="exam-submit">${icon('send')}Nộp bài thi</button>
      </div>
    </div>

    <div class="max-w-[1280px] mx-auto px-4 md:px-8 py-6 grid lg:grid-cols-12 gap-6">
      <div class="lg:col-span-8 xl:col-span-9 min-w-0 space-y-4">
        <div class="card px-5 py-3 flex items-center gap-3">
          <span class="w-10 h-10 rounded-lg bg-primary text-white font-bold flex items-center justify-center">${pad2(k + 1)}</span>
          <div class="min-w-0 flex-1"><div class="text-sm font-semibold">Câu hỏi ${pad2(k + 1)} / ${total}</div><div class="text-xs text-muted truncate">${esc(c.label)}: ${esc(c.title)}</div></div>
          <button class="btn btn-sm ${flagged ? 'bg-warn-soft text-warn-dark border-[1.5px] border-warn' : 'btn-ghost'}" data-act="exam-flag">${icon('bookmark', `text-[18px] ${flagged ? 'icon-fill' : ''}`)}<span class="hidden sm:inline">${flagged ? 'Đã đánh dấu' : 'Đánh dấu xem lại'}</span></button>
        </div>
        <div class="card p-6 md:p-8 ${lastExamKey !== EX.id + ':' + k ? 'fade-in' : ''}">
          <div class="flex gap-3 items-start">
            <span class="chip bg-slate-100 text-slate-600 flex-none mt-1.5">${fmtScore(point)} điểm</span>
            <h2 class="text-lg md:text-xl font-semibold leading-relaxed">${esc(q.q)}</h2>
          </div>
          <div class="grid gap-3 mt-6">
            ${opts
              .map(
                (o, i) => `<button class="opt interactive ${sel === o.key ? 'selected' : ''}" data-act="exam-pick" data-key="${esc(o.key)}">
                  <span class="opt-key">${LETTERS[i]}</span><span class="opt-text">${esc(o.text)}</span><span class="radio"></span>
                </button>`
              )
              .join('')}
          </div>
        </div>
        <div class="card p-4 flex flex-wrap items-center gap-3">
          <button class="btn btn-soft" data-act="exam-clear" ${sel ? '' : 'disabled'}>${icon('restart_alt')}<span class="hidden sm:inline">Xóa lựa chọn</span></button>
          <div class="flex-1"></div>
          <button class="btn btn-ghost" data-act="exam-go" data-i="${k - 1}" ${k === 0 ? 'disabled' : ''}>${icon('arrow_back')}Câu trước</button>
          ${k < total - 1
            ? `<button class="btn btn-primary" data-act="exam-go" data-i="${k + 1}">Câu tiếp theo${icon('arrow_forward')}</button>`
            : `<button class="btn btn-primary" data-act="exam-submit">${icon('send')}Nộp bài</button>`}
        </div>
        <p class="text-xs text-muted hidden md:block px-1">Phím tắt: <kbd>A</kbd>–<kbd>D</kbd> chọn đáp án • <kbd>←</kbd> <kbd>→</kbd> chuyển câu • <kbd>F</kbd> đánh dấu xem lại</p>
      </div>

      <aside class="lg:col-span-4 xl:col-span-3">
        <div class="card p-5 lg:sticky lg:top-[152px] flex flex-col lg:max-h-[calc(100vh-170px)]">
          <div class="flex items-center justify-between">
            <h3 class="font-semibold flex items-center gap-2">${icon('grid_view', 'text-primary')}Danh sách câu hỏi</h3>
            <span class="chip bg-slate-100 text-slate-600">${total} CÂU</span>
          </div>
          <div class="flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs bg-canvas rounded-lg px-3 py-2 mt-3 whitespace-nowrap">
            <span class="flex items-center gap-1"><i class="w-2.5 h-2.5 rounded-sm bg-primary"></i>Đã làm: <b>${answered}</b></span>
            <span class="flex items-center gap-1"><i class="w-2.5 h-2.5 rounded-sm bg-white border border-slate-300"></i>Chưa: <b>${total - answered}</b></span>
            <span class="flex items-center gap-1"><i class="w-2.5 h-2.5 rounded-sm bg-warn"></i>Cần xem: <b>${flags}</b></span>
          </div>
          <div id="exam-grid" class="scroll-panel side-grid mt-4">
            <div class="qgrid">
              ${EX.items
                .map((_, j) => `<button class="qcell ${EX.answers[j] ? 'answered' : ''} ${EX.flags[j] ? 'flag' : ''} ${j === k ? 'current' : ''}" data-act="exam-go" data-i="${j}">${pad2(j + 1)}</button>`)
                .join('')}
            </div>
          </div>
          <div class="rounded-lg bg-canvas border border-line p-3 mt-4 text-xs text-muted leading-relaxed flex gap-2">
            ${icon('info', 'text-[18px] text-warn-dark')}
            <span><b class="text-ink">Lưu ý:</b> Bạn có thể đổi đáp án bất kỳ lúc nào trước khi nộp. ${EX.limit ? 'Hệ thống tự động nộp bài khi đồng hồ về <b class="text-bad">00:00</b>.' : ''} Bài làm được lưu tự động nếu lỡ tải lại trang.</span>
          </div>
          <button class="btn w-full mt-4 py-3 ${flags ? 'btn-warn' : 'btn-primary'}" data-act="exam-submit">${icon('task_alt')}Nộp bài &amp; Kết thúc</button>
        </div>
      </aside>
    </div>`;
    lastExamKey = EX.id + ':' + k;
    const grid = $('#exam-grid');
    if (grid) {
      if (prevScroll != null) grid.scrollTop = prevScroll;
      const cur = $('.qcell.current', grid);
      if (cur) {
        const top = cur.offsetTop - grid.offsetTop;
        if (top < grid.scrollTop || top > grid.scrollTop + grid.clientHeight - 48) grid.scrollTop = top - grid.clientHeight / 2;
      }
    }
  }

  function examGo(i) {
    if (i < 0 || i >= EX.items.length) return;
    EX.cur = i;
    saveExam();
    drawExam();
  }

  function openSubmitModal() {
    const total = EX.items.length;
    const answered = Object.keys(EX.answers).length;
    const flags = Object.keys(EX.flags).filter((x) => EX.flags[x]).length;
    const blank = total - answered;
    openModal(
      `<div class="p-6 text-center">
        <span class="w-14 h-14 mx-auto rounded-full ${blank || flags ? 'bg-warn-soft text-warn-dark' : 'bg-primary-soft text-primary'} flex items-center justify-center">${icon(blank || flags ? 'warning' : 'send', 'text-[28px]')}</span>
        <h3 class="text-xl font-semibold mt-4">Xác nhận nộp bài thi?</h3>
        <p class="text-sm text-muted mt-1">${blank ? `Bạn còn <b class="text-bad">${blank} câu</b> chưa trả lời. ` : 'Bạn đã trả lời tất cả câu hỏi. '}Sau khi nộp sẽ không thể thay đổi đáp án.</p>
        <div class="grid grid-cols-3 gap-3 mt-6">
          <div class="rounded-xl bg-ok-soft p-3"><div class="text-2xl font-bold text-ok-dark">${answered}</div><div class="text-xs text-ok-dark font-medium">Đã trả lời</div></div>
          <div class="rounded-xl bg-warn-soft p-3"><div class="text-2xl font-bold text-warn-dark">${flags}</div><div class="text-xs text-warn-dark font-medium">Đánh dấu</div></div>
          <div class="rounded-xl bg-bad-soft p-3"><div class="text-2xl font-bold text-bad-dark">${blank}</div><div class="text-xs text-bad-dark font-medium">Bỏ trống</div></div>
        </div>
        <div class="grid grid-cols-2 gap-3 mt-6">
          <button class="btn btn-ghost" data-act="modal-close">Tiếp tục làm bài</button>
          <button class="btn btn-primary" data-act="exam-confirm-submit" autofocus>${icon('send')}Nộp bài thi</button>
        </div>
      </div>`,
      { width: 480 }
    );
  }

  function submitExam(auto = false) {
    if (!EX) EX = LS.get(KEYS.active, null);
    if (!EX) return location.replace('#/');
    stopTimer();
    const items = EX.items.map((it, k) => {
      const q = chap(it.cid).questions[it.i];
      return { cid: it.cid, i: it.i, n: q.n, q: q.q, o: it.order.map((key) => q.o.find((o) => o.key === key)), a: q.a, sel: EX.answers[k] || null };
    });
    const correct = items.filter((x) => x.sel === x.a).length;
    const blank = items.filter((x) => !x.sel).length;
    const elapsed = Math.min((Date.now() - EX.start) / 1000, EX.limit || Infinity);
    const rec = {
      id: EX.id,
      title: EX.title,
      cids: EX.cids,
      date: Date.now(),
      duration: elapsed,
      limit: EX.limit,
      shuffleOpts: EX.shuffleOpts,
      total: items.length,
      correct,
      wrong: items.length - correct - blank,
      blank,
      score: (correct / items.length) * 10,
      auto,
      items,
    };
    history.unshift(rec);
    if (history.length > 60) history.length = 60;
    while (!saveHistory() && history.length > 5) history.pop();
    LS.del(KEYS.active);
    EX = null;
    closeModal(true);
    if (auto) toast('Hết giờ! Bài thi đã được tự động nộp.', 4000);
    location.hash = '#/result/' + rec.id;
  }

  /* ===================== Kết quả ===================== */
  let resultFilter = 'all';
  function rankOf(score) {
    if (score >= 9) return { label: 'Xuất sắc', cls: 'bg-ok-soft text-ok-dark', color: '#047857', msg: 'Tuyệt vời! Bạn đã nắm rất chắc kiến thức phần này.' };
    if (score >= 8) return { label: 'Giỏi • Đạt chuẩn', cls: 'bg-ok-soft text-ok-dark', color: '#10b981', msg: 'Xin chúc mừng! Kết quả rất tốt, hãy rà soát lại các câu sai để đạt điểm tuyệt đối.' };
    if (score >= 6.5) return { label: 'Khá', cls: 'bg-primary-soft text-primary-dark', color: '#2563eb', msg: 'Kết quả khá ổn. Ôn lại các câu sai bên dưới để nâng điểm nhé.' };
    if (score >= 5) return { label: 'Trung bình', cls: 'bg-warn-soft text-warn-dark', color: '#f59e0b', msg: 'Bạn đã đạt mức trung bình. Hãy luyện thêm ở chế độ Ôn luyện để củng cố.' };
    return { label: 'Cần cố gắng', cls: 'bg-bad-soft text-bad-dark', color: '#ef4444', msg: 'Đừng nản! Hãy ôn luyện lại từng chương rồi quay lại thi thử.' };
  }
  const ring = (score, color, size = 132) => {
    const r = size / 2 - 10, C = 2 * Math.PI * r, v = Math.max(0, Math.min(1, score / 10));
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" class="-rotate-90">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="rgb(var(--c-line))" stroke-width="10"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - v)}" style="transition:stroke-dashoffset 1s ease"/>
    </svg>`;
  };

  function renderResult(id) {
    const rec = history.find((h) => h.id === id);
    if (!rec) {
      $('#app').innerHTML = `<div class="max-w-xl mx-auto mt-16 card p-8 text-center"><div class="text-slate-300">${icon('search_off', 'text-5xl')}</div><h2 class="font-semibold text-lg mt-2">Không tìm thấy kết quả bài thi</h2><a class="btn btn-primary mt-4" href="#/history">Xem lịch sử thi</a></div>`;
      return;
    }
    resultFilter = 'all';
    drawResult(rec);
  }

  function drawResult(rec) {
    const rk = rankOf(rec.score);
    const point = 10 / rec.total;
    const statusOf = (x) => (!x.sel ? 'blank' : x.sel === x.a ? 'ok' : 'bad');
    const filtered = rec.items.map((x, k) => ({ x, k, st: statusOf(x) })).filter((r) => resultFilter === 'all' || r.st === resultFilter);
    // Thống kê theo chương
    const byCh = {};
    rec.items.forEach((x) => {
      const b = (byCh[x.cid] = byCh[x.cid] || { t: 0, ok: 0 });
      b.t++;
      if (x.sel === x.a) b.ok++;
    });
    const weakest = Object.entries(byCh).sort((a, b) => a[1].ok / a[1].t - b[1].ok / b[1].t)[0];

    const card = ({ x, k, st }) => {
      const badge =
        st === 'ok'
          ? `<span class="chip bg-ok-soft text-ok-dark">${icon('check', 'text-[14px]')}LÀM ĐÚNG</span>`
          : st === 'bad'
          ? `<span class="chip bg-bad-soft text-bad-dark">${icon('close', 'text-[14px]')}LÀM SAI</span>`
          : `<span class="chip bg-slate-100 text-slate-600">${icon('radio_button_unchecked', 'text-[14px]')}CHƯA LÀM</span>`;
      const ch = chap(x.cid);
      return `<article id="rq-${k}" class="card p-5 md:p-6 scroll-mt-24">
        <div class="flex items-center gap-2 flex-wrap">
          <span class="w-8 h-8 rounded-lg border border-line font-bold text-sm flex items-center justify-center">${k + 1}</span>
          ${badge}
          <span class="chip bg-slate-100 text-slate-500 normal-case tracking-normal">${esc(ch ? ch.label : 'Chương đã xóa')} • #${esc(x.n)}</span>
          <span class="ml-auto text-sm font-bold ${st === 'ok' ? 'text-ok-dark' : st === 'bad' ? 'text-bad-dark' : 'text-muted'}">${st === 'ok' ? '+' + fmtScore(point) : '0.00'}đ</span>
        </div>
        <h3 class="font-semibold leading-relaxed mt-3">${esc(x.q)}</h3>
        <div class="grid gap-2 mt-4">
          ${x.o
            .map((o, i) => {
              let cls = 'opt compact', note = '';
              if (o.key === x.a && o.key === x.sel) { cls += ' correct'; note = 'Đáp án của bạn (Đúng ✓)'; }
              else if (o.key === x.a) { cls += ' correct'; note = x.sel ? 'Đáp án chính xác ✓' : 'Đáp án đúng ✓'; }
              else if (o.key === x.sel) { cls += ' wrong'; note = 'Bạn đã chọn (Sai ✗)'; }
              else cls += ' !bg-canvas !border-transparent text-slate-600';
              return `<div class="${cls}"><span class="opt-key">${LETTERS[i]}</span><span class="opt-text">${esc(o.text)}</span>${note ? `<span class="text-[11px] font-semibold whitespace-nowrap hidden sm:inline">${note}</span>` : ''}</div>`;
            })
            .join('')}
        </div>
        ${resultExplain(x, st)}
      </article>`;
    };

    $('#app').innerHTML = `
    <div class="max-w-[1280px] mx-auto px-4 md:px-8 py-6 fade-in">
      <div class="card px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span class="flex items-center gap-2 text-ok-dark font-medium">${icon('verified', 'text-[18px]')}Đã lưu kết quả kiểm tra vào lịch sử làm bài</span>
        <span class="ml-auto text-muted flex items-center gap-1">${icon('calendar_today', 'text-[16px]')}${fmtDate(rec.date)}</span>
        <span class="text-muted flex items-center gap-1">${icon('tag', 'text-[16px]')}Mã đề: ${esc(rec.id.toUpperCase())}</span>
      </div>

      <section class="card result-bg p-6 md:p-8 mt-4">
        <div class="grid lg:grid-cols-12 gap-6 items-center">
          <div class="lg:col-span-7 flex flex-col sm:flex-row items-center sm:items-start gap-6">
            <div class="relative flex-none">${ring(rec.score, rk.color)}
              <div class="absolute inset-0 flex flex-col items-center justify-center"><div class="text-3xl font-bold" style="color:${rk.color}">${(Math.round(rec.score * 10) / 10).toLocaleString('vi-VN')}<span class="text-sm text-muted font-medium">/10</span></div><div class="text-[11px] text-muted font-medium">${pct(rec.correct, rec.total)}% ĐẠT</div></div>
            </div>
            <div class="text-center sm:text-left">
              <span class="chip ${rk.cls}">${icon('military_tech', 'text-[14px]')}Xếp loại: ${rk.label}</span>
              <h1 class="text-2xl font-bold mt-2 leading-snug">Kết quả: ${esc(rec.title)}</h1>
              <p class="text-muted mt-2 leading-relaxed">${rk.msg}${rec.wrong + rec.blank ? ` Hãy rà soát lại ${rec.wrong + rec.blank} câu chưa đúng bên dưới.` : ''}</p>
            </div>
          </div>
          <div class="lg:col-span-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
            ${resTile('Tổng câu hỏi', rec.total, 'câu', 'quiz', 'text-ink', 'Đầy đủ 100%')}
            ${resTile('Số câu đúng', rec.correct, 'câu', 'check_circle', 'text-ok-dark', `+${fmtScore(rec.correct * point)} điểm`)}
            ${resTile('Số câu sai', rec.wrong, 'câu', 'cancel', 'text-bad-dark', 'Cần ôn lại')}
            ${resTile('Chưa làm', rec.blank, 'câu', 'radio_button_unchecked', 'text-muted', rec.auto ? 'Hết giờ' : 'Bỏ trống')}
          </div>
        </div>
        <div class="rounded-xl bg-primary-soft/70 border border-blue-100 px-4 py-3 mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <span class="flex items-center gap-1.5">${icon('timer', 'text-[18px] text-primary')}Thời gian hoàn thành: <b class="text-primary-dark">${fmtDuration(rec.duration)}</b>${rec.limit ? `<span class="text-muted">/ ${rec.limit / 60} phút</span>` : ''}</span>
          <span class="flex items-center gap-1.5">${icon('speed', 'text-[18px] text-primary')}Tốc độ trung bình: <b>${(rec.duration / rec.total).toFixed(1)}s</b> / câu</span>
          ${rec.shuffleOpts ? `<span class="flex items-center gap-1.5">${icon('shuffle', 'text-[18px] text-primary')}Đã đảo đáp án</span>` : ''}
        </div>
      </section>

      <div class="flex flex-wrap gap-3 mt-6">
        <button class="btn btn-primary" data-act="result-retry" data-id="${rec.id}">${icon('replay')}Làm đề mới cùng cấu hình</button>
        ${rec.wrong + rec.blank ? `<button class="btn btn-danger" data-act="result-retry-wrong" data-id="${rec.id}">${icon('error')}Thi lại các câu sai (${rec.wrong + rec.blank} câu)</button>` : ''}
        <a href="#/" class="btn btn-ghost sm:ml-auto">${icon('arrow_back')}Quay về danh sách chương</a>
      </div>

      <div class="grid lg:grid-cols-12 gap-6 mt-6">
        <div class="lg:col-span-8 min-w-0">
          <div class="seg mb-4">
            ${[['all', 'Tất cả', rec.total], ['bad', 'Chỉ xem câu sai', rec.wrong], ['ok', 'Câu làm đúng', rec.correct], ['blank', 'Câu bỏ trống', rec.blank]]
              .map(([k, l, n]) => `<button class="${resultFilter === k ? 'on' : ''}" data-act="result-filter" data-k="${k}" data-id="${rec.id}">${l} <span class="ml-1 text-[11px] px-1.5 rounded-full bg-slate-100">${n}</span></button>`)
              .join('')}
          </div>
          <div class="space-y-4">${filtered.length ? filtered.map(card).join('') : `<div class="card p-10 text-center text-muted">${icon('celebration', 'text-4xl text-slate-300')}<p class="mt-2">Không có câu nào trong mục này.</p></div>`}</div>
        </div>
        <aside class="lg:col-span-4">
         <div class="space-y-6 lg:sticky lg:top-24">
          <div class="card p-5">
            <div class="flex justify-between items-center"><h3 class="font-semibold">Bản đồ câu hỏi</h3><span class="text-xs text-muted">${rec.total} / ${rec.total} câu</span></div>
            <div class="flex gap-3 text-xs mt-2 text-muted">
              <span class="flex items-center gap-1"><i class="w-2.5 h-2.5 rounded-sm bg-ok-dark"></i>Đúng (${rec.correct})</span>
              <span class="flex items-center gap-1"><i class="w-2.5 h-2.5 rounded-sm bg-bad-dark"></i>Sai (${rec.wrong})</span>
              <span class="flex items-center gap-1"><i class="w-2.5 h-2.5 rounded-sm bg-slate-200"></i>Bỏ trống (${rec.blank})</span>
            </div>
            <div class="scroll-panel mt-4"><div class="qgrid" style="grid-template-columns:repeat(6,minmax(0,1fr))">
              ${rec.items.map((x, k) => `<button class="qcell ${statusOf(x)}" data-act="result-jump" data-k="${k}" data-id="${rec.id}">${k + 1}</button>`).join('')}
            </div></div>
            ${Object.keys(byCh).length > 1 ? `
            <div class="mt-5 pt-4 border-t border-line">
              <div class="text-sm font-semibold mb-3">Kết quả theo chương</div>
              ${Object.entries(byCh).map(([cid, b]) => `<div class="mb-3"><div class="flex justify-between text-xs mb-1"><span class="truncate">${esc(chap(cid)?.label || cid)}</span><span class="font-semibold">${b.ok}/${b.t}</span></div><div class="track"><div class="fill" style="width:${pct(b.ok, b.t)}%;background:${pct(b.ok, b.t) >= 65 ? '#10b981' : pct(b.ok, b.t) >= 50 ? '#f59e0b' : '#ef4444'}"></div></div></div>`).join('')}
            </div>` : ''}
          </div>
          ${weakest && chap(weakest[0]) ? `
          <div class="card p-5">
            <h3 class="font-semibold flex items-center gap-2">${icon('auto_stories', 'text-primary')}Học tiếp theo</h3>
            <p class="text-sm text-muted mt-2 leading-relaxed">Bạn đạt ${pct(weakest[1].ok, weakest[1].t)}% ở ${esc(chap(weakest[0]).label)}. Ôn luyện lại chương này để lấp lỗ hổng kiến thức.</p>
            <a href="#/practice/${weakest[0]}" class="mt-3 flex items-center gap-3 rounded-lg bg-primary-soft p-3 hover:bg-blue-100">
              ${icon('play_circle', 'text-primary')}<span class="flex-1 min-w-0"><span class="block text-sm font-semibold truncate">${esc(chap(weakest[0]).title)}</span><span class="text-xs text-muted">${chap(weakest[0]).questions.length} câu • Chế độ ôn luyện</span></span>${icon('chevron_right')}
            </a>
          </div>` : ''}
         </div>
        </aside>
      </div>
    </div>`;
  }
  /** Lời giải thích trong trang kết quả (tra theo dữ liệu hiện tại của chương) */
  function resultExplain(item, st) {
    const live = chap(item.cid)?.questions[item.i];
    const x = item.x || (live && live.q === item.q ? live.x : null);
    if (!x) return '';
    const block = explainBlock({ ...item, x }, item.sel, item.o, { compact: true });
    if (st === 'ok')
      return `<details class="mt-3 group">
        <summary class="cursor-pointer select-none list-none inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">${icon('lightbulb', 'text-[18px]')}Xem lời giải thích<span class="transition-transform group-open:rotate-180">${icon('expand_more', 'text-[18px]')}</span></summary>
        ${block}
      </details>`;
    return `<div class="mt-1"><div class="text-xs font-semibold text-primary-dark flex items-center gap-1 mt-4 -mb-2">${icon('lightbulb', 'text-[16px]')}Lời giải thích chi tiết</div>${block}</div>`;
  }

  const resTile = (label, value, unit, ic, tone, foot) => `
    <div class="rounded-xl bg-white/80 border border-line p-3">
      <div class="flex justify-between items-start text-[11px] text-muted font-medium leading-tight"><span>${label}</span>${icon(ic, `text-[16px] ${tone}`)}</div>
      <div class="mt-2"><span class="text-2xl font-bold ${tone}">${value}</span> <span class="text-xs text-muted">${unit}</span></div>
      <div class="text-[11px] text-muted mt-0.5">${foot}</div>
    </div>`;

  /* ===================== Lịch sử thi ===================== */
  function renderHistory() {
    const g = globalStats();
    $('#app').innerHTML = `
    <div class="max-w-[1100px] mx-auto px-4 md:px-8 py-8 fade-in">
      <div class="flex flex-col md:flex-row md:items-end gap-4 justify-between">
        <div><h1 class="text-3xl font-bold tracking-tight">Kết quả thi</h1><p class="text-muted mt-1">Lịch sử các bài thi thử đã nộp (lưu trên trình duyệt này).</p></div>
        <div class="flex gap-2">
          <button class="btn btn-primary" data-act="open-exam-setup">${icon('add')}Thi thử mới</button>
          ${history.length ? `<button class="btn btn-danger" data-act="history-clear">${icon('delete')}Xóa lịch sử</button>` : ''}
        </div>
      </div>
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
        ${statTile('assignment_turned_in', 'bg-primary-soft text-primary', g.exams, 'Lượt thi đã nộp')}
        ${statTile('workspace_premium', 'bg-ok-soft text-ok-dark', g.avg == null ? '—' : fmtScore(g.avg), 'Điểm trung bình')}
        ${statTile('emoji_events', 'bg-warn-soft text-warn-dark', g.best == null ? '—' : fmtScore(g.best), 'Điểm cao nhất')}
        ${statTile('donut_large', 'bg-slate-100 text-slate-600', g.pct + '%', 'Tiến độ ôn luyện')}
      </div>
      ${history.length > 1 ? `<div class="card p-5 mt-6"><div class="text-sm font-semibold mb-3">Diễn biến điểm số (${Math.min(history.length, 20)} lượt gần nhất)</div>${scoreChart(history.slice(0, 20).reverse())}</div>` : ''}
      <div class="mt-6 space-y-3">
        ${history.length
          ? history
              .map((h) => {
                const rk = rankOf(h.score);
                return `<a href="#/result/${h.id}" class="card card-hover p-4 md:p-5 flex items-center gap-4">
                  <div class="w-16 h-16 rounded-xl flex flex-col items-center justify-center flex-none" style="background:${rk.color}15;color:${rk.color}">
                    <div class="text-xl font-bold leading-none">${(Math.round(h.score * 10) / 10).toLocaleString('vi-VN')}</div><div class="text-[10px] font-semibold mt-1">/10</div>
                  </div>
                  <div class="min-w-0 flex-1">
                    <div class="font-semibold truncate">${esc(h.title)}</div>
                    <div class="text-xs text-muted mt-1 flex flex-wrap gap-x-3 gap-y-1">
                      <span class="flex items-center gap-1">${icon('calendar_today', 'text-[14px]')}${fmtDate(h.date)}</span>
                      <span class="flex items-center gap-1">${icon('timer', 'text-[14px]')}${fmtDuration(h.duration)}</span>
                      <span class="text-ok-dark font-medium">✓ ${h.correct}</span><span class="text-bad-dark font-medium">✗ ${h.wrong}</span><span>○ ${h.blank}</span>
                    </div>
                  </div>
                  <span class="chip ${rk.cls} hidden sm:inline-flex">${rk.label}</span>
                  ${icon('chevron_right', 'text-slate-400')}
                </a>`;
              })
              .join('')
          : `<div class="card p-12 text-center"><div class="text-slate-300">${icon('history', 'text-5xl')}</div><h3 class="font-semibold mt-2">Chưa có bài thi nào</h3><p class="text-sm text-muted mt-1">Hãy làm một bài thi thử để xem kết quả tại đây.</p><button class="btn btn-primary mt-4" data-act="open-exam-setup">${icon('play_arrow')}Thi thử ngay</button></div>`}
      </div>
    </div>`;
  }
  function scoreChart(list) {
    const W = 800, H = 160, P = 28;
    const x = (i) => P + (i * (W - 2 * P)) / Math.max(1, list.length - 1);
    const y = (s) => H - P - (s / 10) * (H - 2 * P);
    const pts = list.map((h, i) => `${x(i)},${y(h.score)}`).join(' ');
    return `<svg viewBox="0 0 ${W} ${H}" class="w-full h-40">
      ${[0, 5, 10].map((v) => `<line x1="${P}" x2="${W - P}" y1="${y(v)}" y2="${y(v)}" stroke="rgb(var(--c-line))" stroke-dasharray="${v ? '4 4' : ''}"/><text x="4" y="${y(v) + 4}" font-size="11" fill="#94a3b8">${v}</text>`).join('')}
      <polyline points="${pts}" fill="none" stroke="#2563eb" stroke-width="2.5" stroke-linejoin="round"/>
      ${list.map((h, i) => `<circle cx="${x(i)}" cy="${y(h.score)}" r="4.5" fill="rgb(var(--c-canvas))" stroke="#2563eb" stroke-width="2"><title>${fmtScore(h.score)} điểm — ${fmtDate(h.date)}</title></circle>`).join('')}
    </svg>`;
  }

  /* ===================== Quản trị ===================== */
  let A = { cid: null, q: '', page: 0 };
  const PAGE = 15;
  function renderAdmin() {
    if (!chap(A.cid)) A = { cid: CHAPTERS[0]?.id, q: '', page: 0 };
    const total = CHAPTERS.reduce((n, c) => n + c.questions.length, 0);
    $('#app').innerHTML = `
    <div class="max-w-[1280px] mx-auto px-4 md:px-8 py-8 fade-in">
      <div class="flex flex-col md:flex-row md:items-end gap-4 justify-between">
        <div><h1 class="text-3xl font-bold tracking-tight">Quản trị chương &amp; câu hỏi</h1><p class="text-muted mt-1">Mỗi file JSON tương ứng một chương / chủ đề. Chỉ hỗ trợ dạng câu hỏi một đáp án đúng.</p></div>
        <div class="flex gap-2 flex-wrap">
          <button class="btn btn-ghost" data-act="admin-template">${icon('download')}Tải file mẫu</button>
          <label class="btn btn-primary cursor-pointer">${icon('upload_file')}Nhập chương từ JSON<input type="file" accept=".json,application/json" multiple class="hidden" data-change="admin-import"></label>
        </div>
      </div>

      <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
        ${statTile('folder', 'bg-primary-soft text-primary', CHAPTERS.length, 'Chương / chủ đề')}
        ${statTile('quiz', 'bg-ok-soft text-ok-dark', total, 'Tổng số câu hỏi')}
        ${statTile('upload', 'bg-warn-soft text-warn-dark', CHAPTERS.filter((c) => !c.builtin).length, 'Chương tự nhập')}
        ${statTile('radio_button_checked', 'bg-slate-100 text-slate-600', 'Single choice', 'Dạng câu hỏi')}
      </div>

      <div class="card mt-6 overflow-hidden">
        <div class="px-5 py-4 border-b border-line flex items-center justify-between"><h2 class="font-semibold">Danh sách chương</h2><span class="text-xs text-muted">Kéo thả file .json vào trang này để nhập nhanh</span></div>
        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead class="bg-canvas text-muted text-xs uppercase tracking-wide"><tr>
              <th class="text-left px-5 py-3 font-semibold">Chương</th><th class="text-left px-3 py-3 font-semibold">Số câu</th><th class="text-left px-3 py-3 font-semibold hidden md:table-cell">Nguồn</th><th class="text-left px-3 py-3 font-semibold">Loại</th><th class="text-right px-5 py-3 font-semibold">Thao tác</th>
            </tr></thead>
            <tbody>
              ${CHAPTERS.map((c) => `<tr class="border-t border-line ${A.cid === c.id ? 'bg-primary-soft/50' : ''}">
                <td class="px-5 py-3"><div class="text-xs font-semibold text-primary-dark uppercase">${esc(c.label)}</div><div class="font-medium max-w-md truncate">${esc(c.title)}</div></td>
                <td class="px-3 py-3 font-semibold">${c.questions.length}</td>
                <td class="px-3 py-3 hidden md:table-cell text-muted max-w-[220px] truncate">${esc(c.source || '—')}</td>
                <td class="px-3 py-3">${c.builtin ? '<span class="chip bg-slate-100 text-slate-600">CÓ SẴN</span>' : '<span class="chip bg-warn-soft text-warn-dark">ĐÃ NHẬP</span>'}</td>
                <td class="px-5 py-3"><div class="flex justify-end gap-1">
                  <button class="btn btn-sm btn-soft" data-act="admin-view" data-cid="${c.id}" title="Xem câu hỏi">${icon('visibility', 'text-[18px]')}</button>
                  <button class="btn btn-sm btn-ghost" data-act="admin-reset" data-cid="${c.id}" title="Xóa tiến độ ôn luyện">${icon('restart_alt', 'text-[18px]')}</button>
                  ${c.builtin ? '' : `<button class="btn btn-sm btn-ghost" data-act="admin-rename" data-cid="${c.id}" title="Đổi tên">${icon('edit', 'text-[18px]')}</button><button class="btn btn-sm btn-danger" data-act="admin-delete" data-cid="${c.id}" title="Xóa chương">${icon('delete', 'text-[18px]')}</button>`}
                </div></td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card mt-6 p-5">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div><h3 class="font-semibold flex items-center gap-2">${icon('sync', 'text-primary')}Đồng bộ tiến độ qua thiết bị khác</h3><p class="text-sm text-muted mt-1">Xuất tiến độ ôn luyện, câu đã lưu, lịch sử thi và chương tự nhập ra 1 file, rồi mở web này ở điện thoại/máy khác và nhập lại file đó.</p></div>
          <div class="flex gap-2 flex-wrap shrink-0">
            <button class="btn btn-ghost" data-act="admin-export-backup">${icon('download')}Xuất file sao lưu</button>
            <label class="btn btn-primary cursor-pointer">${icon('upload_file')}Nhập file sao lưu<input type="file" accept=".json,application/json" class="hidden" data-change="admin-import-backup"></label>
          </div>
        </div>
        <p class="text-xs text-muted mt-3">Lưu ý: nhập file sẽ ghi đè tiến độ hiện tại đang có trên thiết bị này.</p>
      </div>

      <div class="card mt-6" id="admin-browser"></div>

      <div class="grid md:grid-cols-2 gap-6 mt-6">
        <div class="card p-5">
          <h3 class="font-semibold flex items-center gap-2">${icon('data_object', 'text-primary')}Định dạng file JSON</h3>
          <p class="text-sm text-muted mt-1">Hỗ trợ <code>options</code> dạng object hoặc mảng. Đáp án là chữ cái của phương án đúng.</p>
          <pre class="mt-3 bg-slate-900 text-slate-100 rounded-lg p-4 text-xs overflow-x-auto leading-relaxed">{
  "title": "Chương 4: Tên chương",
  "questions": [
    {
      "question": "Nội dung câu hỏi?",
      "options": { "A": "...", "B": "...", "C": "...", "D": "..." },
      "answer": "B",
      "explanation": "(tùy chọn) Giải thích vì sao B đúng",
      "why_wrong": { "A": "(tùy chọn) Vì sao A sai", "C": "...", "D": "..." }
    },
    {
      "question": "Câu hỏi dạng mảng?",
      "options": [ {"key":"A","text":"..."}, {"key":"B","text":"..."} ],
      "answer": "A"
    }
  ]
}</pre>
        </div>
        <div class="card p-5 border-red-200">
          <h3 class="font-semibold flex items-center gap-2 text-bad-dark">${icon('warning')}Vùng nguy hiểm</h3>
          <p class="text-sm text-muted mt-1">Các thao tác dưới đây không thể hoàn tác.</p>
          <div class="grid gap-2 mt-4">
            <button class="btn btn-danger justify-start" data-act="danger-progress">${icon('restart_alt')}Xóa toàn bộ tiến độ ôn luyện &amp; câu đã lưu</button>
            <button class="btn btn-danger justify-start" data-act="history-clear">${icon('history')}Xóa toàn bộ lịch sử thi</button>
          </div>
          <p class="text-xs text-muted mt-4 leading-relaxed">Để thêm chương vĩnh viễn cho mọi người dùng: đặt file JSON vào thư mục <code>data/</code>, khai báo trong <code>data/chapters.config.json</code> rồi chạy <code>node build_data.js</code>.</p>
        </div>
      </div>
    </div>`;
    drawAdminBrowser();
  }

  function drawAdminBrowser() {
    const c = chap(A.cid);
    const box = $('#admin-browser');
    if (!c || !box) return;
    const fq = fold(A.q);
    const list = c.questions.map((q, i) => ({ q, i })).filter(({ q }) => !fq || fold(q.q).includes(fq) || q.o.some((o) => fold(o.text).includes(fq)));
    const pages = Math.max(1, Math.ceil(list.length / PAGE));
    A.page = Math.min(A.page, pages - 1);
    const slice = list.slice(A.page * PAGE, A.page * PAGE + PAGE);
    box.innerHTML = `
      <div class="px-5 py-4 border-b border-line flex flex-col md:flex-row md:items-center gap-3">
        <h2 class="font-semibold flex-1">Ngân hàng câu hỏi — <span class="text-primary-dark">${esc(c.label)}</span> <span class="text-muted font-normal text-sm">(${list.length}/${c.questions.length} câu)</span></h2>
        <select class="input md:w-64" data-change="admin-select">${CHAPTERS.map((x) => `<option value="${x.id}" ${x.id === c.id ? 'selected' : ''}>${esc(x.label)} — ${esc(x.title)}</option>`).join('')}</select>
        <label class="relative md:w-72"><span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">${icon('search')}</span><input class="input pl-10" id="admin-search" placeholder="Tìm trong câu hỏi, đáp án…" value="${esc(A.q)}"></label>
      </div>
      <div class="divide-y divide-line">
        ${slice.length ? slice.map(({ q, i }) => `
          <div class="px-5 py-4">
            <div class="flex gap-3"><span class="text-xs font-bold text-muted w-10 flex-none pt-1">#${i + 1}</span>
              <div class="flex-1 min-w-0"><div class="font-medium leading-relaxed">${hl(q.q, A.q)}</div>
                <div class="grid sm:grid-cols-2 gap-x-6 gap-y-1 mt-2 text-sm">
                  ${q.o.map((o) => `<div class="flex gap-2 ${o.key === q.a ? 'text-ok-dark font-semibold' : 'text-muted'}"><span>${esc(o.key)}.</span><span>${hl(o.text, A.q)}</span>${o.key === q.a ? icon('check_circle', 'text-[16px] icon-fill') : ''}</div>`).join('')}
                </div>
                ${q.x ? `<div class="mt-2 text-sm text-slate-600 bg-primary-soft/60 rounded-lg px-3 py-2 flex gap-2">${icon('lightbulb', 'text-[16px] text-primary mt-0.5')}<span>${hl(q.x.e, A.q)}</span></div>` : ''}
                ${q.x?.d ? `<div class="mt-1 text-xs text-warn-dark bg-warn-soft rounded-lg px-3 py-1.5 flex gap-2">${icon('report', 'text-[16px]')}<span>${esc(q.x.d)}</span></div>` : ''}
              </div>
            </div>
          </div>`).join('') : `<div class="p-10 text-center text-muted">Không có câu hỏi phù hợp.</div>`}
      </div>
      <div class="px-5 py-3 border-t border-line flex items-center justify-between text-sm">
        <span class="text-muted">Trang ${A.page + 1} / ${pages}</span>
        <div class="flex gap-2">
          <button class="btn btn-ghost btn-sm" data-act="admin-page" data-d="-1" ${A.page === 0 ? 'disabled' : ''}>${icon('chevron_left', 'text-[18px]')}Trước</button>
          <button class="btn btn-ghost btn-sm" data-act="admin-page" data-d="1" ${A.page >= pages - 1 ? 'disabled' : ''}>Sau${icon('chevron_right', 'text-[18px]')}</button>
        </div>
      </div>`;
  }

  async function importFiles(files) {
    const custom = LS.get(KEYS.custom, []);
    let added = 0;
    for (const f of files) {
      try {
        const raw = JSON.parse(await f.text());
        const { questions, skipped } = normalizeQuestions(raw);
        if (!questions.length) {
          toast(`“${f.name}”: không có câu hỏi hợp lệ.`, 3500);
          continue;
        }
        const n = CHAPTERS.length + added + 1;
        custom.push({
          id: 'u' + uid(),
          label: raw.label || `Chủ đề ${pad2(n)}`,
          title: raw.chapter_title || raw.title || f.name.replace(/\.json$/i, ''),
          description: raw.description || raw.notes || `Bộ câu hỏi nhập từ file ${f.name}.`,
          source: raw.source || f.name,
          questions,
        });
        added++;
        toast(`Đã nhập “${f.name}”: ${questions.length} câu${skipped ? `, bỏ qua ${skipped} câu không hợp lệ` : ''}.`, 3500);
      } catch (e) {
        toast(`“${f.name}”: file JSON không hợp lệ.`, 3500);
      }
    }
    if (added && LS.set(KEYS.custom, custom)) {
      loadChapters();
      A.cid = custom[custom.length - 1].id;
      A.page = 0;
      route();
    }
  }

  function downloadTemplate() {
    const sample = {
      title: 'Chương 4: Tên chương mới',
      description: 'Mô tả ngắn về nội dung chương.',
      questions: [
        { question: 'Nội dung câu hỏi số 1?', options: { A: 'Phương án A', B: 'Phương án B', C: 'Phương án C', D: 'Phương án D' }, answer: 'B' },
        { question: 'Nội dung câu hỏi số 2?', options: [{ key: 'A', text: 'Phương án A' }, { key: 'B', text: 'Phương án B' }, { key: 'C', text: 'Phương án C' }, { key: 'D', text: 'Phương án D' }], answer: 'A' },
      ],
    };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(sample, null, 2)], { type: 'application/json' }));
    a.download = 'eduquiz_mau_chuong.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function exportBackup() {
    const payload = {
      type: 'eduquiz_backup',
      version: 1,
      exportedAt: new Date().toISOString(),
      data: {
        progress,
        bookmarks,
        history,
        prefs,
        custom: LS.get(KEYS.custom, []),
      },
    };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
    a.download = `eduquiz_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  async function importBackup(file) {
    let payload;
    try {
      const raw = JSON.parse(await file.text());
      payload = raw && raw.type === 'eduquiz_backup' ? raw.data : raw;
    } catch {
      return toast('File sao lưu không hợp lệ (không đọc được JSON).', 3500);
    }
    if (!payload || typeof payload !== 'object') return toast('File sao lưu không hợp lệ.', 3500);
    if (payload.progress) progress = payload.progress;
    if (payload.bookmarks) bookmarks = payload.bookmarks;
    if (Array.isArray(payload.history)) history = payload.history;
    if (payload.prefs) prefs = Object.assign({ autoNext: false, pos: {}, lastPractice: null, examCfg: null }, payload.prefs);
    saveProgress();
    saveBookmarks();
    saveHistory();
    savePrefs();
    if (Array.isArray(payload.custom)) LS.set(KEYS.custom, payload.custom);
    loadChapters();
    toast('Đã nhập sao lưu tiến độ thành công.', 3500);
    renderAdmin();
  }

  function openHelp() {
    openModal(
      `<div class="p-6 border-b border-line flex items-center gap-3"><span class="text-primary">${icon('help')}</span><h3 class="text-lg font-semibold flex-1">Hướng dẫn sử dụng EduQuiz</h3><button data-act="modal-close" class="text-muted">${icon('close')}</button></div>
      <div class="p-6 space-y-4 text-sm leading-relaxed">
        <div class="flex gap-3"><span class="text-primary">${icon('menu_book')}</span><div><b>Ôn luyện:</b> chọn đáp án và nhận phản hồi đúng/sai ngay. Tiến độ được lưu tự động. Dùng bộ lọc “Câu sai” để ôn lại câu chưa thuộc.</div></div>
        <div class="flex gap-3"><span class="text-primary">${icon('timer')}</span><div><b>Thi thử:</b> chọn chương, số câu và thời gian. Có thể đánh dấu câu cần xem lại; hết giờ hệ thống tự nộp bài.</div></div>
        <div class="flex gap-3"><span class="text-primary">${icon('analytics')}</span><div><b>Kết quả:</b> xem điểm, xếp loại, đáp án từng câu và thi lại riêng các câu sai.</div></div>
        <div class="flex gap-3"><span class="text-primary">${icon('database')}</span><div><b>Quản trị:</b> nhập thêm chương từ file JSON (mỗi file = 1 chương) và tra cứu ngân hàng câu hỏi.</div></div>
        <div class="rounded-lg bg-canvas border border-line p-4">
          <div class="font-semibold mb-2">Phím tắt</div>
          <div class="grid grid-cols-2 gap-2 text-xs"><span><kbd>A</kbd>–<kbd>D</kbd> / <kbd>1</kbd>–<kbd>4</kbd> Chọn đáp án</span><span><kbd>←</kbd> <kbd>→</kbd> Chuyển câu</span><span><kbd>F</kbd> Đánh dấu (thi) / lưu câu (ôn)</span><span><kbd>R</kbd> Làm lại câu (ôn luyện)</span></div>
        </div>
      </div>`,
      { width: 560 }
    );
  }

  /* ===================== Sự kiện ===================== */
  const actions = {
    'modal-backdrop': (el, e) => { if (e.target === el) closeModal(); },
    'modal-close': () => closeModal(),
    'confirm-yes': () => confirmResolver && confirmResolver(true),
    'confirm-no': () => confirmResolver && confirmResolver(false),
    help: openHelp,
    'toggle-theme': () => setTheme(isDark() ? 'light' : 'dark'),
    'toggle-menu': () => { mobileMenu = !mobileMenu; renderHeader(); },
    'nav-practice': () => { location.hash = '#/practice/' + (prefs.lastPractice && chap(prefs.lastPractice) ? prefs.lastPractice : CHAPTERS[0]?.id); },

    'home-filter': (el) => { homeFilter = el.dataset.k; renderHomeGrid(); },
    'discard-exam': async () => {
      if (await confirmBox({ title: 'Hủy bài thi đang làm?', body: 'Toàn bộ đáp án đã chọn của bài thi này sẽ bị xóa.', ok: 'Hủy bài thi', danger: true, iconName: 'delete' })) {
        LS.del(KEYS.active);
        renderHome();
      }
    },

    'practice-pick': (el) => practicePick(el.dataset.key),
    'practice-go': (el) => el.dataset.i !== '' && practiceGo(+el.dataset.i),
    'practice-redo': () => {
      delete (progress[P.cid] || {})[P.idx];
      saveProgress();
      drawPractice();
      renderHeader();
    },
    'practice-filter': (el) => {
      P.filter = el.dataset.k;
      const list = practiceList(chap(P.cid), P.filter);
      if (list.length && !list.includes(P.idx)) P.idx = list[0];
      drawPractice();
    },
    'practice-bookmark': () => {
      const arr = (bookmarks[P.cid] = bookmarks[P.cid] || []);
      const i = arr.indexOf(P.idx);
      if (i >= 0) arr.splice(i, 1);
      else arr.push(P.idx);
      saveBookmarks();
      drawPractice();
      toast(i >= 0 ? 'Đã bỏ lưu câu hỏi.' : 'Đã lưu câu hỏi vào mục “Đã lưu”.');
    },
    'practice-reset': async () => {
      const c = chap(P.cid);
      if (await confirmBox({ title: 'Làm lại chương từ đầu?', body: `Xóa toàn bộ đáp án đã ôn của <b>${esc(c.label)}</b>.`, ok: 'Làm lại', danger: true, iconName: 'restart_alt' })) {
        delete progress[c.id];
        saveProgress();
        P.idx = 0;
        P.filter = 'all';
        prefs.pos[c.id] = 0;
        savePrefs();
        drawPractice();
        renderHeader();
      }
    },

    'open-exam-setup': (el) => openExamSetup(el.dataset.cids ? el.dataset.cids.split(',') : null),
    'setup-all': () => setupCtx.toggleAll(),
    'setup-count': (el) => { setupCtx.cfg.count = +el.dataset.n; setupCtx.redraw(); },
    'setup-min': (el) => { setupCtx.cfg.minutes = +el.dataset.n; setupCtx.redraw(); },
    'setup-start': () => {
      const { cfg, selected } = setupCtx;
      const pool = selected.reduce((n, id) => n + chap(id).questions.length, 0);
      const count = Math.max(1, Math.min(cfg.count, pool));
      prefs.examCfg = { ...cfg };
      savePrefs();
      startExam(selected, count, Math.max(0, cfg.minutes || 0), cfg.shuffleOpts);
    },

    'exam-pick': (el) => {
      EX.answers[EX.cur] = el.dataset.key;
      saveExam();
      drawExam();
    },
    'exam-clear': () => { delete EX.answers[EX.cur]; saveExam(); drawExam(); },
    'exam-go': (el) => examGo(+el.dataset.i),
    'exam-flag': () => {
      if (EX.flags[EX.cur]) delete EX.flags[EX.cur];
      else EX.flags[EX.cur] = true;
      saveExam();
      drawExam();
    },
    'exam-submit': openSubmitModal,
    'exam-confirm-submit': () => submitExam(false),

    'result-filter': (el) => {
      resultFilter = el.dataset.k;
      drawResult(history.find((h) => h.id === el.dataset.id));
    },
    'result-jump': (el) => {
      const target = () => $('#rq-' + el.dataset.k);
      if (!target()) {
        resultFilter = 'all';
        drawResult(history.find((h) => h.id === el.dataset.id));
      }
      target()?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    'result-retry': (el) => {
      const rec = history.find((h) => h.id === el.dataset.id);
      const cids = rec.cids.filter((id) => chap(id));
      if (!cids.length) return toast('Chương của bài thi này không còn tồn tại.');
      startExam(cids, rec.total, Math.round((rec.limit || 0) / 60), rec.shuffleOpts);
    },
    'result-retry-wrong': (el) => {
      const rec = history.find((h) => h.id === el.dataset.id);
      const items = rec.items.filter((x) => x.sel !== x.a && chap(x.cid)?.questions[x.i]).map((x) => ({ cid: x.cid, i: x.i }));
      if (!items.length) return toast('Không tìm thấy câu sai để thi lại.');
      const minutes = rec.limit ? Math.max(5, Math.ceil(items.length * (rec.limit / 60 / rec.total))) : 0;
      startExam([...new Set(items.map((x) => x.cid))], items.length, minutes, rec.shuffleOpts, shuffle(items));
    },
    'history-clear': async () => {
      if (await confirmBox({ title: 'Xóa toàn bộ lịch sử thi?', body: 'Tất cả kết quả thi thử sẽ bị xóa vĩnh viễn.', ok: 'Xóa lịch sử', danger: true, iconName: 'delete' })) {
        history = [];
        saveHistory();
        route();
      }
    },

    'admin-view': (el) => {
      A = { cid: el.dataset.cid, q: '', page: 0 };
      renderAdmin();
      $('#admin-browser').scrollIntoView({ behavior: 'smooth' });
    },
    'admin-page': (el) => { A.page += +el.dataset.d; drawAdminBrowser(); $('#admin-browser').scrollIntoView({ behavior: 'smooth' }); },
    'admin-template': downloadTemplate,
    'admin-export-backup': exportBackup,
    'admin-reset': async (el) => {
      const c = chap(el.dataset.cid);
      if (await confirmBox({ title: 'Xóa tiến độ ôn luyện?', body: `Xóa đáp án đã ôn và câu đã lưu của <b>${esc(c.label)}</b>.`, ok: 'Xóa tiến độ', danger: true, iconName: 'restart_alt' })) {
        delete progress[c.id];
        delete bookmarks[c.id];
        delete prefs.pos[c.id];
        saveProgress(); saveBookmarks(); savePrefs();
        toast('Đã xóa tiến độ.');
        route();
      }
    },
    'admin-delete': async (el) => {
      const c = chap(el.dataset.cid);
      if (await confirmBox({ title: 'Xóa chương này?', body: `Chương <b>${esc(c.title)}</b> (${c.questions.length} câu) sẽ bị xóa khỏi trình duyệt.`, ok: 'Xóa chương', danger: true, iconName: 'delete' })) {
        LS.set(KEYS.custom, LS.get(KEYS.custom, []).filter((x) => x.id !== c.id));
        delete progress[c.id];
        delete bookmarks[c.id];
        saveProgress(); saveBookmarks();
        loadChapters();
        route();
      }
    },
    'admin-rename': (el) => {
      const c = chap(el.dataset.cid);
      openModal(
        `<div class="p-6"><h3 class="text-lg font-semibold">Đổi tên chương</h3>
          <div class="mt-4 space-y-3">
            <label class="block text-sm font-medium">Nhãn<input class="input mt-1" id="rn-label" value="${esc(c.label)}"></label>
            <label class="block text-sm font-medium">Tiêu đề<input class="input mt-1" id="rn-title" value="${esc(c.title)}" autofocus></label>
            <label class="block text-sm font-medium">Mô tả<textarea class="input mt-1" rows="3" id="rn-desc">${esc(c.description)}</textarea></label>
          </div>
          <div class="flex justify-end gap-2 mt-6"><button class="btn btn-ghost" data-act="modal-close">Hủy</button><button class="btn btn-primary" data-act="admin-rename-save" data-cid="${c.id}">Lưu</button></div>
        </div>`
      );
    },
    'admin-rename-save': (el) => {
      const custom = LS.get(KEYS.custom, []);
      const c = custom.find((x) => x.id === el.dataset.cid);
      if (c) {
        c.label = $('#rn-label').value.trim() || c.label;
        c.title = $('#rn-title').value.trim() || c.title;
        c.description = $('#rn-desc').value.trim();
        LS.set(KEYS.custom, custom);
        loadChapters();
      }
      closeModal(true);
      route();
    },
    'danger-progress': async () => {
      if (await confirmBox({ title: 'Xóa toàn bộ tiến độ?', body: 'Mọi đáp án đã ôn luyện và câu đã lưu ở tất cả các chương sẽ bị xóa.', ok: 'Xóa tất cả', danger: true, iconName: 'warning' })) {
        progress = {}; bookmarks = {}; prefs.pos = {};
        saveProgress(); saveBookmarks(); savePrefs();
        toast('Đã xóa toàn bộ tiến độ.');
        route();
      }
    },
  };

  const changes = {
    'practice-switch': (el) => (location.hash = '#/practice/' + el.value),
    'toggle-autonext': (el) => { prefs.autoNext = el.checked; savePrefs(); },
    'setup-chapter': (el) => setupCtx.toggle(el.value, el.checked),
    'setup-count-input': (el) => { setupCtx.cfg.count = Math.max(1, parseInt(el.value) || 1); setupCtx.redraw(); },
    'setup-min-input': (el) => { setupCtx.cfg.minutes = Math.max(0, parseInt(el.value) || 0); setupCtx.redraw(); },
    'setup-shuffle': (el) => { setupCtx.cfg.shuffleOpts = el.checked; },
    'admin-import': (el) => { importFiles(Array.from(el.files)); el.value = ''; },
    'admin-import-backup': (el) => { if (el.files[0]) importBackup(el.files[0]); el.value = ''; },
    'admin-select': (el) => { A = { cid: el.value, q: '', page: 0 }; renderAdmin(); $('#admin-browser').scrollIntoView({ behavior: 'smooth' }); },
  };

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const fn = actions[el.dataset.act];
    if (fn) {
      if (el.tagName === 'A') e.preventDefault();
      fn(el, e);
    }
  });
  document.addEventListener('change', (e) => {
    const el = e.target.closest('[data-change]');
    if (el && changes[el.dataset.change]) changes[el.dataset.change](el, e);
  });
  let searchTimer = null;
  document.addEventListener('input', (e) => {
    if (e.target.id === 'su-count' && setupCtx) {
      const v = parseInt(e.target.value);
      if (v > 0) { setupCtx.cfg.count = v; setupCtx.redraw(); }
    } else if (e.target.id === 'su-min' && setupCtx) {
      const v = parseInt(e.target.value);
      if (v >= 0) { setupCtx.cfg.minutes = v; setupCtx.redraw(); }
    } else if (e.target.id === 'home-search') {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => { homeQuery = e.target.value; renderHomeGrid(); }, 150);
    } else if (e.target.id === 'admin-search') {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => { A.q = e.target.value; A.page = 0; drawAdminBrowser(); const s = $('#admin-search'); s.focus(); s.setSelectionRange(s.value.length, s.value.length); }, 200);
    }
  });

  // Kéo thả file JSON trên trang quản trị
  document.addEventListener('dragover', (e) => { if (currentPage === 'admin') e.preventDefault(); });
  document.addEventListener('drop', (e) => {
    if (currentPage !== 'admin') return;
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files || []).filter((f) => /\.json$/i.test(f.name));
    if (files.length) importFiles(files);
  });

  // Phím tắt
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalOpen()) {
      if (confirmResolver && $('[data-act="confirm-no"]')) return confirmResolver(false);
      return closeModal();
    }
    if (modalOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) return;
    const k = e.key.toLowerCase();
    const letterIdx = 'abcdefgh'.indexOf(k) >= 0 ? 'abcdefgh'.indexOf(k) : '12345678'.indexOf(k);

    if (currentPage === 'practice' && P.cid && $('#practice-grid')) {
      const c = chap(P.cid);
      const q = c.questions[P.idx];
      const done = !!(progress[c.id] || {})[P.idx];
      if (letterIdx >= 0 && letterIdx < q.o.length && !done) { e.preventDefault(); practicePick(q.o[letterIdx].key); }
      else if (k === 'arrowright' || k === 'arrowleft') {
        const btns = $$('[data-act="practice-go"]').filter((b) => b.closest('.card.p-4'));
        const b = k === 'arrowright' ? btns[1] : btns[0];
        if (b && !b.disabled && b.dataset.i !== '') { e.preventDefault(); practiceGo(+b.dataset.i); }
      } else if (k === 'r' && done) actions['practice-redo']();
      else if (k === 'f' || k === 's') actions['practice-bookmark']();
    } else if (currentPage === 'exam' && EX) {
      const { opts } = examQ(EX.cur);
      if (letterIdx >= 0 && letterIdx < opts.length) { e.preventDefault(); EX.answers[EX.cur] = opts[letterIdx].key; saveExam(); drawExam(); }
      else if (k === 'arrowright') { e.preventDefault(); examGo(EX.cur + 1); }
      else if (k === 'arrowleft') { e.preventDefault(); examGo(EX.cur - 1); }
      else if (k === 'f') actions['exam-flag']();
    }
  });

  window.addEventListener('hashchange', () => { route(); window.scrollTo(0, 0); });

  /* ===================== Khởi động ===================== */
  loadChapters();
  if (!CHAPTERS.length) {
    $('#app').innerHTML = `<div class="max-w-xl mx-auto mt-16 card p-8 text-center"><h2 class="font-semibold text-lg">Chưa có dữ liệu câu hỏi</h2><p class="text-muted text-sm mt-2">Chạy <code>node build_data.js</code> để tạo <code>js/data.js</code>, hoặc vào trang Quản trị để nhập file JSON.</p><a href="#/admin" class="btn btn-primary mt-4">Mở Quản trị</a></div>`;
  }
  route();
})();
