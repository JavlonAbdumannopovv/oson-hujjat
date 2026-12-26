import { isTelegramWebView, canShareFiles } from '../env.js';
import { openModal, closeModal, showToast } from '../uiHelpers.js';

function buildFileSlug(state, ext) {
  const docType = state.ui.activeDoc || 'hujjat';
  const rawName = (state.profile.fullName || '')
    .trim()
    .replace(/['‘’`ʻʼ]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);

  const prefixMap = {
    ariza: `Ariza_${state.ariza.templateId}`,
    obyektivka: 'Obyektivka',
    tarjimai_hol: 'Tarjimai_hol',
    resume: `Resume_${state.resume.templateId}`
  };

  const base = prefixMap[docType] || 'Hujjat';
  return `${base}${rawName ? '_' + rawName : ''}.${ext}`;
}

async function saveOrShareBlob(blob, filename, mimeType) {
  // Telegram In-App WebView fallback via Web Share API when available
  if (isTelegramWebView() && canShareFiles()) {
    try {
      const file = new File([blob], filename, { type: mimeType });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: filename
        });
        return true;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return false;
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return true;
}

function showPostDownloadPrivacyPrompt(store, filename) {
  const hasPersonalData = Boolean(
    store.state.profile.fullName ||
      store.state.profile.photoDataUrl ||
      store.state.profile.relatives?.some((r) => r.fullName)
  );
  if (!hasPersonalData) return;

  openModal({
    title: 'Hujjat tayyor va yuklab olindi',
    bodyHtml: `
      <p style="margin-bottom: 10px;"><b>${filename}</b> qurilmangizga saqlandi.</p>
      <p style="font-size: 13px; color: var(--fg-muted);">
        Agar <b>ishxona, kutubxona yoki kompyuterxonadagi begona kompyuterda</b> ishlayotgan bo'lsangiz, shaxsiy va oilaviy ma'lumotlaringiz qolib ketmasligi uchun hoziroq xotirani tozalab ketishingiz mumkin.
      </p>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" id="keepDataAfterExportBtn">Ma'lumotlarni qoldirish</button>
      <button type="button" class="btn btn-primary" id="wipeDataAfterExportBtn">Xotirani tozalash</button>
    `
  });

  document.getElementById('keepDataAfterExportBtn')?.addEventListener('click', closeModal);
  document.getElementById('wipeDataAfterExportBtn')?.addEventListener('click', () => {
    store.clearAll();
    closeModal();
    showToast("Barcha ma'lumotlar qurilmadan o'chirildi");
  });
}

export async function exportDocument(format, store, triggerBtn) {
  const state = store.state;
  if (!state.ui.activeDoc) return;

  const originalHtml = triggerBtn ? triggerBtn.innerHTML : '';
  if (triggerBtn) {
    triggerBtn.disabled = true;
    triggerBtn.textContent = 'Tayyorlanmoqda...';
  }

  try {
    let blob;
    let filename;
    let mime;

    if (format === 'docx') {
      const { generateDocxBlob } = await import('./docxExporter.js');
      blob = await generateDocxBlob(state);
      filename = buildFileSlug(state, 'docx');
      mime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    } else {
      const { generatePdfBlob } = await import('./pdfExporter.js');
      blob = await generatePdfBlob(state);
      filename = buildFileSlug(state, 'pdf');
      mime = 'application/pdf';
    }

    const ok = await saveOrShareBlob(blob, filename, mime);
    if (ok) {
      showPostDownloadPrivacyPrompt(store, filename);
    }
  } catch (err) {
    console.error('Export error:', err);
    showToast('Faylni yig‘ishda xatolik: ' + (err.message || 'qayta urinib ko‘ring'));
  } finally {
    if (triggerBtn) {
      triggerBtn.disabled = false;
      triggerBtn.innerHTML = originalHtml;
    }
  }
}
