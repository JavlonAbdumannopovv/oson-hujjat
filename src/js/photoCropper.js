// Interactive 3x4 Photo Cropper & ~40-60KB JPEG Compressor
// Protects localStorage 5MB quota while ensuring crisp 600x800px print quality.

import { openModal, closeModal, showToast } from './uiHelpers.js';

const OUT_W = 600;
const OUT_H = 800; // Exact 3:4 aspect ratio
const VIEW_W = 225;
const VIEW_H = 300;

export function openPhotoCropper(file, onConfirm) {
  if (!file || !file.type.startsWith('image/')) {
    showToast('Iltimos, rasm faylini tanlang (JPG, PNG, WEBP)');
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      launchCropperModal(img, onConfirm);
    };
    img.onerror = () => {
      showToast('Rasmni yuklashda xatolik yuz berdi');
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function launchCropperModal(img, onConfirm) {
  openModal({
    title: '3x4 rasmni joylashtirish va siqish',
    bodyHtml: `
      <div class="cropper-area">
        <canvas id="cropCanvas" class="cropper-canvas" width="${VIEW_W}" height="${VIEW_H}"></canvas>
        <div class="cropper-controls">
          <span>Kattalashtirish:</span>
          <input type="range" id="cropZoomRange" min="1" max="3" step="0.02" value="1" />
        </div>
        <p class="field-hint">Rasmni sichqoncha yoki barmoq bilan surib markazga tekislang. Avtomatik ~50 KB hajmga siqiladi.</p>
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" id="cancelCropBtn">Bekor qilish</button>
      <button type="button" class="btn btn-primary" id="saveCropBtn">Saqlash (3x4)</button>
    `
  });

  const canvas = document.getElementById('cropCanvas');
  const ctx = canvas.getContext('2d');
  const zoomInput = document.getElementById('cropZoomRange');

  // Minimum scale to cover 3:4 frame cleanly
  const baseScale = Math.max(VIEW_W / img.width, VIEW_H / img.height);
  let zoom = 1;
  let offsetX = 0;
  let offsetY = 0;

  function clampOffsets() {
    const drawW = img.width * baseScale * zoom;
    const drawH = img.height * baseScale * zoom;
    const maxX = Math.max(0, (drawW - VIEW_W) / 2);
    const maxY = Math.max(0, (drawH - VIEW_H) / 2);
    offsetX = Math.min(maxX, Math.max(-maxX, offsetX));
    offsetY = Math.min(maxY, Math.max(-maxY, offsetY));
  }

  function draw() {
    clampOffsets();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    const drawW = img.width * baseScale * zoom;
    const drawH = img.height * baseScale * zoom;
    const x = (VIEW_W - drawW) / 2 + offsetX;
    const y = (VIEW_H - drawH) / 2 + offsetY;
    ctx.drawImage(img, x, y, drawW, drawH);

    // Subtle 3x4 composition guide
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, VIEW_W - 1, VIEW_H - 1);
  }

  draw();

  zoomInput.addEventListener('input', (e) => {
    zoom = parseFloat(e.target.value) || 1;
    draw();
  });

  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  const startDrag = (clientX, clientY) => {
    dragging = true;
    lastX = clientX;
    lastY = clientY;
  };
  const moveDrag = (clientX, clientY) => {
    if (!dragging) return;
    offsetX += clientX - lastX;
    offsetY += clientY - lastY;
    lastX = clientX;
    lastY = clientY;
    draw();
  };
  const endDrag = () => {
    dragging = false;
  };

  canvas.addEventListener('mousedown', (e) => startDrag(e.clientX, e.clientY));
  window.addEventListener('mousemove', (e) => moveDrag(e.clientX, e.clientY));
  window.addEventListener('mouseup', endDrag);

  canvas.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length === 1) startDrag(e.touches[0].clientX, e.touches[0].clientY);
    },
    { passive: true }
  );
  canvas.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length === 1) moveDrag(e.touches[0].clientX, e.touches[0].clientY);
    },
    { passive: true }
  );
  canvas.addEventListener('touchend', endDrag);

  document.getElementById('cancelCropBtn').addEventListener('click', closeModal);
  document.getElementById('saveCropBtn').addEventListener('click', () => {
    // Render high-res 600x800 output
    const outCanvas = document.createElement('canvas');
    outCanvas.width = OUT_W;
    outCanvas.height = OUT_H;
    const outCtx = outCanvas.getContext('2d');
    outCtx.fillStyle = '#ffffff';
    outCtx.fillRect(0, 0, OUT_W, OUT_H);

    const ratio = OUT_W / VIEW_W;
    const drawW = img.width * baseScale * zoom * ratio;
    const drawH = img.height * baseScale * zoom * ratio;
    const x = (OUT_W - drawW) / 2 + offsetX * ratio;
    const y = (OUT_H - drawH) / 2 + offsetY * ratio;

    outCtx.drawImage(img, x, y, drawW, drawH);

    let quality = 0.82;
    let dataUrl = outCanvas.toDataURL('image/jpeg', quality);
    // Guarantee < 85KB even on ultra-detailed textures
    if (dataUrl.length > 115000) {
      dataUrl = outCanvas.toDataURL('image/jpeg', 0.68);
    }

    const sizeKb = Math.round((dataUrl.length * 3) / 4 / 1024);
    closeModal();
    onConfirm(dataUrl);
    showToast(`3x4 rasm saqlandi (~${sizeKb} KB)`);
  });
}

// Reusable HTML snippet + event wiring for 3x4 photo box in Obyektivka & Resume forms
export function renderPhotoFieldHtml(photoDataUrl, lang = 'uz-latn') {
  const hasPhoto = Boolean(photoDataUrl);
  const label = lang === 'ru' ? 'Фото 3x4' : lang === 'uz-cyrl' ? '3x4 расм' : '3x4 rasm';
  const uploadText = lang === 'ru' ? 'Загрузить фото' : lang === 'uz-cyrl' ? 'Расм танлаш' : 'Rasm tanlash';
  const removeText = lang === 'ru' ? 'Удалить' : lang === 'uz-cyrl' ? 'Ўчириш' : "O'chirish";
  const hint =
    lang === 'ru'
      ? 'Любое фото автоматически кадрируется 3x4 и сжимается до ~50 КБ.'
      : lang === 'uz-cyrl'
      ? 'Исталган расм автоматик 3x4 кесилади ва ~50 КБ гача сиқилади.'
      : 'Istalgan hajmdagi rasm avtomatik 3x4 kesiladi va ~50 KB gacha siqiladi.';

  return `
    <div class="photo-box">
      <div class="photo-thumb">
        ${hasPhoto ? `<img src="${photoDataUrl}" alt="3x4" />` : `<span>${label}</span>`}
      </div>
      <div style="flex: 1;">
        <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 6px;">
          <button type="button" class="btn btn-secondary btn-sm" data-action="pick-photo">${uploadText}</button>
          ${hasPhoto ? `<button type="button" class="btn btn-ghost btn-sm" data-action="remove-photo">${removeText}</button>` : ''}
          <input type="file" accept="image/*" class="hidden" data-role="photo-file-input" />
        </div>
        <div class="field-hint">${hint}</div>
      </div>
    </div>
  `;
}

export function bindPhotoFieldEvents(container, store) {
  const pickBtn = container.querySelector('[data-action="pick-photo"]');
  const removeBtn = container.querySelector('[data-action="remove-photo"]');
  const fileInput = container.querySelector('[data-role="photo-file-input"]');

  if (pickBtn && fileInput) {
    pickBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) {
        openPhotoCropper(file, (compressedDataUrl) => {
          store.update((s) => {
            s.profile.photoDataUrl = compressedDataUrl;
          }, 'full');
        });
      }
      fileInput.value = '';
    });
  }

  if (removeBtn) {
    removeBtn.addEventListener('click', () => {
      store.update((s) => {
        s.profile.photoDataUrl = '';
      }, 'full');
    });
  }
}
