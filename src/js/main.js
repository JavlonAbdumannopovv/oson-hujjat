import { icons } from './icons.js';
import { isTelegramWebView, escapeHtml } from './env.js';
import { store, getSavedTheme, saveTheme } from './store.js';
import { t } from './i18n.js';
import { detectScript, convertObjectScript, adaptText } from './transliterate.js';
import { renderPhotoFieldHtml, bindPhotoFieldEvents } from './photoCropper.js';
import { renderArizaForm, renderArizaPreviewHtml } from './docs/ariza.js';
import { renderObyektivkaForm, renderObyektivkaPreviewHtml } from './docs/obyektivka.js';
import { renderTarjimaiHolForm, renderTarjimaiHolPreviewHtml } from './docs/tarjimaiHol.js';
import { renderResumeForm, renderResumePreviewHtml } from './docs/resume.js';
import { exportDocument } from './export/exportManager.js';

function getDocCards(lang) {
  const tr = t(lang);
  return [
    {
      id: 'ariza',
      icon: icons.fileText,
      badge: tr.cards.arizaBadge,
      title: tr.cards.arizaTitle,
      desc: tr.cards.arizaDesc,
      formats: 'PDF (.pdf) • Word (.docx)'
    },
    {
      id: 'obyektivka',
      icon: icons.userCheck,
      badge: tr.cards.obyBadge,
      title: tr.cards.obyTitle,
      desc: tr.cards.obyDesc,
      formats: 'PDF (.pdf) • Word (.docx)'
    },
    {
      id: 'tarjimai_hol',
      icon: icons.bookOpen,
      badge: tr.cards.thBadge,
      title: tr.cards.thTitle,
      desc: tr.cards.thDesc,
      formats: 'PDF (.pdf) • Word (.docx)'
    },
    {
      id: 'resume',
      icon: icons.briefcase,
      badge: tr.cards.resBadge,
      title: tr.cards.resTitle,
      desc: tr.cards.resDesc,
      formats: 'PDF (.pdf) • Word (.docx)'
    }
  ];
}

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
  const lang = state.ui.lang;
  const tr = t(lang);
  const mode = store.getPrivacyMode();

  // Hero & Home static strings
  document.getElementById('heroBadge').textContent = tr.appTagline;
  document.getElementById('heroTitle').textContent = tr.heroTitle;
  document.getElementById('heroSubtitle').textContent = tr.heroSubtitle;
  document.getElementById('homePrivacyNote').textContent = tr.privacyNote;
  document.getElementById('homeDemoBtn').textContent = tr.demoBtn;
  document.getElementById('homeProgressBtn').textContent = tr.progressBtn;
  document.getElementById('autosaveStatus').textContent = tr.saved;

  // Privacy button & shared PC banner
  const privacyBtn = document.getElementById('privacyModeBtn');
  const privacyIcon = document.getElementById('privacyIcon');
  const privacyLabel = document.getElementById('privacyLabel');
  const sharedBanner = document.getElementById('sharedPcBanner');

  if (mode === 'shared') {
    privacyBtn.classList.add('privacy-shared');
    privacyIcon.innerHTML = icons.shieldAlert;
    privacyLabel.textContent = tr.sharedComputer;
    sharedBanner.classList.remove('hidden');
    document.getElementById('sharedPcBannerText').textContent = tr.sharedBanner;
    document.getElementById('quickWipeBtn').textContent = tr.wipeNow;
  } else {
    privacyBtn.classList.remove('privacy-shared');
    privacyIcon.innerHTML = icons.shield;
    privacyLabel.textContent = tr.personalDevice;
    sharedBanner.classList.add('hidden');
  }

  // Active doc tabs + localized labels
  document.querySelectorAll('.doc-tab').forEach((btn) => {
    const docKey = btn.dataset.doc;
    if (tr.tabs[docKey]) btn.textContent = tr.tabs[docKey];
    btn.classList.toggle('active', docKey === state.ui.activeDoc);
  });

  // Active language buttons
  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === lang);
  });

  // Russian notice banner
  const ruBanner = document.getElementById('ruNoticeBanner');
  if (lang === 'ru') {
    ruBanner.classList.remove('hidden');
    document.getElementById('ruNoticeText').textContent =
      'Внимание: шаблоны и заголовки переведены на русский язык. Чтобы документ вышел полностью на русском, заполняйте поля на русском языке.';
  } else {
    ruBanner.classList.add('hidden');
  }

  // Dropdown labels
  document.getElementById('toolsIcon').innerHTML = icons.sliders;
  document.getElementById('toolsLabel').textContent = tr.toolsLabel;
  document.getElementById('fillDemoBtn').textContent = tr.fillDemo;
  document.getElementById('convertLatCyrlBtn').textContent = tr.convertScript;
  document.getElementById('exportJsonBtn').textContent = tr.exportJson;
  document.getElementById('importJsonBtn').textContent = tr.importJson;
  document.getElementById('openProgressLink').textContent = tr.progressBtn;
  document.getElementById('clearAllBtn').textContent = tr.clearAll;

  // Export & mobile buttons
  document.getElementById('docxBtnIcon').innerHTML = icons.download;
  document.getElementById('pdfBtnIcon').innerHTML = icons.download;
  document.getElementById('closeMobilePreviewBtn').innerHTML = `${icons.arrowLeft} <span>${escapeHtml(tr.backToForm)}</span>`;
  document.getElementById('openMobilePreviewBtn').innerHTML = `${icons.eye} <span>${escapeHtml(tr.previewA4)}</span>`;
  document.getElementById('mobileQuickExportBtn').innerHTML = `${icons.download} <span>${escapeHtml(tr.download)}</span>`;
}

function renderHomeCards() {
  const lang = store.state.ui.lang;
  const tr = t(lang);
  const cards = getDocCards(lang);
  const grid = document.getElementById('homeCardsGrid');
  grid.innerHTML = cards
    .map(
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
        <span>${escapeHtml(tr.selectArrow)}</span>
      </div>
    </button>
  `
    )
    .join('');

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
  const lang = store.state.ui.lang;
  const homeView = document.getElementById('homeView');
  const workspaceView = document.getElementById('workspaceView');

  if (!activeDoc) {
    homeView.classList.remove('hidden');
    workspaceView.classList.add('hidden');
    return;
  }

  homeView.classList.add('hidden');
  workspaceView.classList.remove('hidden');

  const cards = getDocCards(lang);
  const meta = cards.find((d) => d.id === activeDoc) || cards[0];
  document.getElementById('editorDocTitle').textContent = meta.title;
  document.getElementById('editorDocSubtitle').textContent = meta.badge;

  const formRoot = document.getElementById('editorFormContainer');
  if (activeDoc === 'ariza') {
    renderArizaForm(formRoot, store);
  } else if (activeDoc === 'obyektivka') {
    renderObyektivkaForm(formRoot, store);
  } else if (activeDoc === 'tarjimai_hol') {
    renderTarjimaiHolForm(formRoot, store);
  } else if (activeDoc === 'resume') {
    renderResumeForm(formRoot, store);
  }

  renderPreviewOnly();
  applyZoom(store.state.ui.zoom);
}

function renderPreviewOnly() {
  const activeDoc = store.state.ui.activeDoc;
  if (!activeDoc) return;

  // Toggle Word (.docx) button visibility per export matrix (Modern 2-col resume -> PDF only)
  const docxBtn = document.getElementById('downloadDocxBtn');
  const hideDocx = activeDoc === 'resume' && store.state.resume.templateId === 'modern';
  if (docxBtn) docxBtn.classList.toggle('hidden', hideDocx);

  const a4Root = document.getElementById('a4PreviewContainer');
  if (activeDoc === 'ariza') {
    a4Root.innerHTML = renderArizaPreviewHtml(store.state);
  } else if (activeDoc === 'obyektivka') {
    a4Root.innerHTML = renderObyektivkaPreviewHtml(store.state);
  } else if (activeDoc === 'tarjimai_hol') {
    a4Root.innerHTML = renderTarjimaiHolPreviewHtml(store.state);
  } else if (activeDoc === 'resume') {
    a4Root.innerHTML = renderResumePreviewHtml(store.state);
  }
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
  if (isTelegramWebView()) {
    document.getElementById('tgBanner').classList.remove('hidden');
  }
  document.getElementById('tgBannerClose').addEventListener('click', () => {
    document.getElementById('tgBanner').classList.add('hidden');
  });

  document.getElementById('brandHomeBtn').addEventListener('click', () => {
    document.getElementById('previewPane').classList.remove('mobile-open');
    selectDocument(null);
  });

  document.querySelectorAll('.doc-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.getElementById('previewPane').classList.remove('mobile-open');
      selectDocument(tab.dataset.doc);
    });
  });

  document.getElementById('themeToggleBtn').addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme');
    applyTheme(cur === 'dark' ? 'light' : 'dark');
  });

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

  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.update((s) => {
        s.ui.lang = btn.dataset.lang;
      }, 'lang');
    });
  });

  const toolsBtn = document.getElementById('toolsMenuBtn');
  const toolsMenu = document.getElementById('toolsMenu');
  toolsBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toolsMenu.classList.toggle('hidden');
  });
  document.addEventListener('click', () => {
    toolsMenu.classList.add('hidden');
  });

  const handleDemo = () => {
    store.loadDemo();
    if (!store.state.ui.activeDoc) {
      selectDocument('obyektivka');
    }
    showToast('Namuna ma’lumotlar yuklandi');
  };
  document.getElementById('fillDemoBtn').addEventListener('click', handleDemo);
  document.getElementById('homeDemoBtn').addEventListener('click', handleDemo);

  // Convert stored text between Latin and Cyrillic permanently
  document.getElementById('convertLatCyrlBtn').addEventListener('click', () => {
    const sample = store.state.profile.fullName || store.state.profile.birthPlace || store.state.ariza.orgAndLeader;
    const currentScript = detectScript(sample);
    const targetScript = currentScript === 'cyrl' ? 'latn' : 'cyrl';
    store.update((s) => {
      convertObjectScript(s.profile, targetScript);
      convertObjectScript(s.ariza, targetScript);
      convertObjectScript(s.tarjimaiHol, targetScript);
      convertObjectScript(s.resume, targetScript);
      s.ui.lang = targetScript === 'cyrl' ? 'uz-cyrl' : 'uz-latn';
    }, 'full');
    showToast(targetScript === 'cyrl' ? 'Matnlar Kirill yozuviga o‘girildi' : 'Matnlar Lotin yozuviga o‘girildi');
  });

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

  document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
  document.getElementById('modalBackdrop').addEventListener('click', (e) => {
    if (e.target.id === 'modalBackdrop') closeModal();
  });

  document.getElementById('zoomInBtn').addEventListener('click', () => applyZoom(store.state.ui.zoom + 0.1));
  document.getElementById('zoomOutBtn').addEventListener('click', () => applyZoom(store.state.ui.zoom - 0.1));
  document.getElementById('zoomFitBtn').addEventListener('click', autoFitPreview);

  document.getElementById('openMobilePreviewBtn').addEventListener('click', () => {
    document.getElementById('previewPane').classList.add('mobile-open');
    setTimeout(autoFitPreview, 40);
  });
  document.getElementById('closeMobilePreviewBtn').addEventListener('click', () => {
    document.getElementById('previewPane').classList.remove('mobile-open');
  });

  // Export buttons (Desktop + Mobile quick export modal)
  document.getElementById('downloadDocxBtn').addEventListener('click', (e) => {
    exportDocument('docx', store, e.currentTarget);
  });
  document.getElementById('downloadPdfBtn').addEventListener('click', (e) => {
    exportDocument('pdf', store, e.currentTarget);
  });
  document.getElementById('mobileQuickExportBtn').addEventListener('click', () => {
    const isModernResume =
      store.state.ui.activeDoc === 'resume' && store.state.resume.templateId === 'modern';
    openModal({
      title: 'Yuklab olish formatini tanlang',
      bodyHtml: `
        <div style="display: flex; flex-direction: column; gap: 10px;">
          <button type="button" class="btn btn-primary" id="modalExportPdfBtn" style="height: 42px;">
            PDF (.pdf) yuklab olish
          </button>
          ${
            !isModernResume
              ? `<button type="button" class="btn btn-secondary" id="modalExportDocxBtn" style="height: 42px;">
                  Word (.docx) yuklab olish
                </button>`
              : ''
          }
        </div>
      `,
      footerHtml: `<button type="button" class="btn btn-ghost" id="modalExportCancelBtn">Yopish</button>`
    });
    document.getElementById('modalExportCancelBtn')?.addEventListener('click', closeModal);
    document.getElementById('modalExportPdfBtn')?.addEventListener('click', (e) => {
      closeModal();
      exportDocument('pdf', store, e.currentTarget);
    });
    document.getElementById('modalExportDocxBtn')?.addEventListener('click', (e) => {
      closeModal();
      exportDocument('docx', store, e.currentTarget);
    });
  });

  store.subscribe((_state, reason) => {
    renderHeaderAndBanners();
    renderHomeCards();
    if (reason === 'preview') {
      renderPreviewOnly();
    } else {
      renderWorkspaceShell();
    }
  });
}

applyTheme(getSavedTheme());
renderHeaderAndBanners();
renderHomeCards();
renderWorkspaceShell();
initEvents();
