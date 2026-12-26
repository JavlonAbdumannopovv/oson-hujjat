import { icons } from './icons.js';
import { isTelegramWebView, escapeHtml } from './env.js';
import { store, getSavedTheme, saveTheme } from './store.js';

// Stage 1 Bootstrap Controller (extended cleanly in Stages 2–6)
const DOC_CARDS = [
  {
    id: 'ariza',
    icon: icons.fileText,
    badge: '30 soniyada • 7 shablon',
    title: 'Ariza',
    desc: "Ishga kirish, mehnat ta'tili, o'z hisobidan ta'til, ishdan bo'shash, moddiy yordam va erkin arizalar.",
    formats: 'PDF (.pdf) • Word (.docx)'
  },
  {
    id: 'obyektivka',
    icon: icons.userCheck,
    badge: 'Davlat standarti',
    title: "Obyektivka (Ma'lumotnoma)",
    desc: "Kadrlar bo'limi talab qiladigan rasmiy ma'lumotnoma: 3x4 rasm, mehnat faoliyati va yaqin qarindoshlar jadvali.",
    formats: 'PDF (.pdf) • Word (.docx)'
  },
  {
    id: 'tarjimai_hol',
    icon: icons.bookOpen,
    badge: 'Avto-matn • 2 shablon',
    title: 'Tarjimai hol',
    desc: "Kiritilgan ma'lumotlaringiz asosida o'zi rasmiy-adabiy tilda yig'ib beriladigan standart va batafsil tarjimai hol.",
    formats: 'PDF (.pdf) • Word (.docx)'
  },
  {
    id: 'resume',
    icon: icons.briefcase,
    badge: 'Monochrome • 3 shablon',
    title: 'Resume (CV)',
    desc: 'Klassik korporativ, ikki ustunli zamonaviy va IT/xalqaro kompaniyalar uchun ATS-friendly minimalist rezyume.',
    formats: 'PDF (.pdf) • Word (.docx)'
  }
];

export function showToast(message) {
  const container = document.getElementById('toastContainer');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 2800);
}

export function openModal({ title, bodyHtml, footerHtml }) {
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalBody').innerHTML = bodyHtml;
  document.getElementById('modalFooter').innerHTML = footerHtml || '';
  document.getElementById('modalBackdrop').classList.remove('hidden');
}

export function closeModal() {
  document.getElementById('modalBackdrop').classList.add('hidden');
  document.getElementById('modalBody').innerHTML = '';
  document.getElementById('modalFooter').innerHTML = '';
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  saveTheme(theme);
  document.getElementById('themeIcon').innerHTML = theme === 'dark' ? icons.sun : icons.moon;
}

function renderHeaderAndBanners() {
  const state = store.state;
  const mode = store.getPrivacyMode();

  // Privacy button & shared PC banner
  const privacyBtn = document.getElementById('privacyModeBtn');
  const privacyIcon = document.getElementById('privacyIcon');
  const privacyLabel = document.getElementById('privacyLabel');
  const sharedBanner = document.getElementById('sharedPcBanner');

  if (mode === 'shared') {
    privacyBtn.classList.add('privacy-shared');
    privacyIcon.innerHTML = icons.shieldAlert;
    privacyLabel.textContent = 'Begona kompyuter';
    sharedBanner.classList.remove('hidden');
    document.getElementById('sharedPcBannerText').textContent =
      "Begona kompyuter rejimi yoqilgan: barcha ma'lumotlar faqat vaqtinchalik xotirada va oyna yopilishi bilan 100% o'chadi.";
    document.getElementById('quickWipeBtn').textContent = 'Hozir tozalash';
  } else {
    privacyBtn.classList.remove('privacy-shared');
    privacyIcon.innerHTML = icons.shield;
    privacyLabel.textContent = 'Shaxsiy qurilma';
    sharedBanner.classList.add('hidden');
  }

  // Active doc tabs
  document.querySelectorAll('.doc-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.doc === state.ui.activeDoc);
  });

  // Active language buttons
  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === state.ui.lang);
  });

  // Russian notice banner
  const ruBanner = document.getElementById('ruNoticeBanner');
  if (state.ui.lang === 'ru') {
    ruBanner.classList.remove('hidden');
    document.getElementById('ruNoticeText').textContent =
      'Внимание: шаблоны и заголовки переведены на русский язык. Чтобы документ вышел полностью на русском, заполняйте поля на русском языке.';
  } else {
    ruBanner.classList.add('hidden');
  }

  // Dropdown labels
  document.getElementById('toolsIcon').innerHTML = icons.sliders;
  document.getElementById('fillDemoBtn').textContent = 'Namuna bilan to‘ldirish (Demo)';
  document.getElementById('convertLatCyrlBtn').textContent = 'Matnlarni Lotin ↔ Kirill o‘girish';
  document.getElementById('exportJsonBtn').textContent = 'Zaxira nusxa yuklash (.json)';
  document.getElementById('importJsonBtn').textContent = 'Zaxira fayldan tiklash (.json)';
  document.getElementById('openProgressLink').textContent = 'Loyiha jarayoni (progress.html)';
  document.getElementById('clearAllBtn').textContent = 'Barcha ma’lumotlarni o‘chirish';

  // Export & mobile buttons
  document.getElementById('docxBtnIcon').innerHTML = icons.download;
  document.getElementById('pdfBtnIcon').innerHTML = icons.download;
  document.getElementById('closeMobilePreviewBtn').innerHTML = `${icons.arrowLeft} <span>Formaga qaytish</span>`;
  document.getElementById('openMobilePreviewBtn').innerHTML = `${icons.eye} <span>Ko‘rish (A4)</span>`;
  document.getElementById('mobileQuickExportBtn').innerHTML = `${icons.download} <span>Yuklab olish</span>`;
  document.getElementById('homeDemoBtn').textContent = 'Namuna ma’lumot bilan ko‘rish';
  document.getElementById('homePrivacyNote').textContent =
    "Maxfiylik kafolati: kiritilgan barcha ma'lumotlar faqat sizning qurilmangizda saqlanadi va hech qanday serverga yuborilmaydi.";
}

function renderHomeCards() {
  const grid = document.getElementById('homeCardsGrid');
  grid.innerHTML = DOC_CARDS.map(
    (c) => `
    <button type="button" class="doc-card" data-select-doc="${c.id}">
      <div>
        <div class="doc-card-top">
          <span class="doc-card-icon">${c.icon}</span>
          <span class="doc-card-badge">${escapeHtml(c.badge)}</span>
        </div>
        <div style="margin-top: 14px;">
          <h3>${escapeHtml(c.title)}</h3>
          <p>${escapeHtml(c.desc)}</p>
        </div>
      </div>
      <div class="doc-card-formats">
        <span>${escapeHtml(c.formats)}</span>
        <span>Tanlash &rarr;</span>
      </div>
    </button>
  `
  ).join('');

  grid.querySelectorAll('[data-select-doc]').forEach((card) => {
    card.addEventListener('click', () => {
      selectDocument(card.dataset.selectDoc);
    });
  });
}

function applyZoom(zoom) {
  const clamped = Math.min(1.25, Math.max(0.4, Number(zoom) || 0.85));
  store.state.ui.zoom = clamped;
  store.save();
  const wrapper = document.getElementById('previewScaleWrapper');
  wrapper.style.transform = `scale(${clamped})`;
  document.getElementById('zoomValueText').textContent = `${Math.round(clamped * 100)}%`;
}

function autoFitPreview() {
  const stage = document.getElementById('previewStage');
  if (!stage || stage.clientWidth === 0) return;
  const available = stage.clientWidth - 36;
  const ratio = Math.min(1.0, Math.max(0.42, +(available / 794).toFixed(2)));
  applyZoom(ratio);
}

function renderWorkspaceShell() {
  const activeDoc = store.state.ui.activeDoc;
  const homeView = document.getElementById('homeView');
  const workspaceView = document.getElementById('workspaceView');

  if (!activeDoc) {
    homeView.classList.remove('hidden');
    workspaceView.classList.add('hidden');
    return;
  }

  homeView.classList.add('hidden');
  workspaceView.classList.remove('hidden');

  const meta = DOC_CARDS.find((d) => d.id === activeDoc) || DOC_CARDS[0];
  document.getElementById('editorDocTitle').textContent = meta.title;
  document.getElementById('editorDocSubtitle').textContent = meta.badge;

  const formRoot = document.getElementById('editorFormContainer');
  const a4Root = document.getElementById('a4PreviewContainer');

  formRoot.innerHTML = `
    <div class="form-section">
      <div class="form-section-body">
        <div class="field">
          <label for="quickFullName">F.I.Sh. (Yagona profil)</label>
          <input id="quickFullName" class="input" type="text" placeholder="Masalan: Karimov Jasur Anvar o'g'li" value="${escapeHtml(store.state.profile.fullName)}" />
        </div>
      </div>
    </div>
  `;

  formRoot.querySelector('#quickFullName')?.addEventListener('input', (e) => {
    store.update((s) => {
      s.profile.fullName = e.target.value;
    }, 'preview');
  });

  renderPreviewOnly();
  applyZoom(store.state.ui.zoom);
}

function renderPreviewOnly() {
  const activeDoc = store.state.ui.activeDoc;
  if (!activeDoc) return;
  const meta = DOC_CARDS.find((d) => d.id === activeDoc) || DOC_CARDS[0];
  const a4Root = document.getElementById('a4PreviewContainer');
  a4Root.innerHTML = `
    <div class="a4-sheet">
      <div class="ariza-title">${escapeHtml(meta.title)}</div>
      <p class="ariza-body">${escapeHtml(store.state.profile.fullName || 'Ma’lumotlarni chap paneldan kiriting...')}</p>
    </div>
  `;
}

export function selectDocument(docId) {
  store.update((s) => {
    s.ui.activeDoc = docId;
  }, 'nav');
  if (window.innerWidth <= 900) {
    setTimeout(autoFitPreview, 30);
  }
}

function initEvents() {
  // Telegram WebView check
  if (isTelegramWebView()) {
    document.getElementById('tgBanner').classList.remove('hidden');
  }
  document.getElementById('tgBannerClose').addEventListener('click', () => {
    document.getElementById('tgBanner').classList.add('hidden');
  });

  // Brand -> Home
  document.getElementById('brandHomeBtn').addEventListener('click', () => {
    document.getElementById('previewPane').classList.remove('mobile-open');
    selectDocument(null);
  });

  // Header & mobile doc tabs
  document.querySelectorAll('.doc-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.getElementById('previewPane').classList.remove('mobile-open');
      selectDocument(tab.dataset.doc);
    });
  });

  // Theme toggle
  document.getElementById('themeToggleBtn').addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme');
    applyTheme(cur === 'dark' ? 'light' : 'dark');
  });

  // Privacy mode switch
  document.getElementById('privacyModeBtn').addEventListener('click', () => {
    const next = store.getPrivacyMode() === 'personal' ? 'shared' : 'personal';
    store.setPrivacyMode(next);
    showToast(
      next === 'shared'
        ? "Begona kompyuter rejimi yoqildi (oyna yopilsa ma'lumot o'chadi)"
        : 'Shaxsiy qurilma rejimi yoqildi (localStorage)'
    );
  });

  document.getElementById('quickWipeBtn').addEventListener('click', () => {
    store.clearAll();
    showToast("Barcha ma'lumotlar tozalandi");
  });

  // Language switcher
  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.update((s) => {
        s.ui.lang = btn.dataset.lang;
      }, 'lang');
    });
  });

  // Dropdown menu
  const toolsBtn = document.getElementById('toolsMenuBtn');
  const toolsMenu = document.getElementById('toolsMenu');
  toolsBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toolsMenu.classList.toggle('hidden');
  });
  document.addEventListener('click', () => {
    toolsMenu.classList.add('hidden');
  });

  // Demo fill
  const handleDemo = () => {
    store.loadDemo();
    if (!store.state.ui.activeDoc) {
      selectDocument('obyektivka');
    }
    showToast('Namuna ma’lumotlar yuklandi');
  };
  document.getElementById('fillDemoBtn').addEventListener('click', handleDemo);
  document.getElementById('homeDemoBtn').addEventListener('click', handleDemo);

  // JSON Export
  document.getElementById('exportJsonBtn').addEventListener('click', () => {
    const blob = new Blob([store.exportJsonString()], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `oson-hujjat-zaxira-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Zaxira fayli (.json) yuklab olindi');
  });

  // JSON Import
  const importInput = document.getElementById('importJsonInput');
  document.getElementById('importJsonBtn').addEventListener('click', () => {
    importInput.click();
  });
  importInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      store.importJsonString(text);
      showToast('Zaxira ma’lumotlari muvaffaqiyatli tiklandi');
    } catch (err) {
      showToast(err.message || 'Faylni o‘qishda xatolik');
    } finally {
      importInput.value = '';
    }
  });

  // Clear All confirm modal
  document.getElementById('clearAllBtn').addEventListener('click', () => {
    openModal({
      title: "Barcha ma'lumotlarni tozalash",
      bodyHtml: `<p>Haqiqatan ham kiritilgan barcha ma'lumotlarni qurilma xotirasidan butunlay o'chirmoqchimisiz?</p>`,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="cancelClearModal">Bekor qilish</button>
        <button type="button" class="btn btn-primary" id="confirmClearModal">Ha, tozalash</button>
      `
    });
    document.getElementById('cancelClearModal').addEventListener('click', closeModal);
    document.getElementById('confirmClearModal').addEventListener('click', () => {
      store.clearAll();
      closeModal();
      showToast("Ma'lumotlar to'liq o'chirildi");
    });
  });

  // Modal close
  document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
  document.getElementById('modalBackdrop').addEventListener('click', (e) => {
    if (e.target.id === 'modalBackdrop') closeModal();
  });

  // Zoom buttons
  document.getElementById('zoomInBtn').addEventListener('click', () => applyZoom(store.state.ui.zoom + 0.1));
  document.getElementById('zoomOutBtn').addEventListener('click', () => applyZoom(store.state.ui.zoom - 0.1));
  document.getElementById('zoomFitBtn').addEventListener('click', autoFitPreview);

  // Mobile preview open/close
  document.getElementById('openMobilePreviewBtn').addEventListener('click', () => {
    document.getElementById('previewPane').classList.add('mobile-open');
    setTimeout(autoFitPreview, 40);
  });
  document.getElementById('closeMobilePreviewBtn').addEventListener('click', () => {
    document.getElementById('previewPane').classList.remove('mobile-open');
  });

  // Store reactivity
  store.subscribe((_state, reason) => {
    renderHeaderAndBanners();
    if (reason === 'preview') {
      renderPreviewOnly();
    } else {
      renderWorkspaceShell();
    }
  });
}

// Initialize App
applyTheme(getSavedTheme());
renderHeaderAndBanners();
renderHomeCards();
renderWorkspaceShell();
initEvents();
