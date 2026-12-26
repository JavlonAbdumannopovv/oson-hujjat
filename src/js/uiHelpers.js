// Pure UI Modal & Toast helpers (decoupled from main.js to keep module graph acyclic)

export function showToast(message) {
  if (typeof document === 'undefined') return;
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 2800);
}

export function openModal({ title, bodyHtml, footerHtml }) {
  if (typeof document === 'undefined') return;
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalBody').innerHTML = bodyHtml;
  document.getElementById('modalFooter').innerHTML = footerHtml || '';
  document.getElementById('modalBackdrop').classList.remove('hidden');
}

export function closeModal() {
  if (typeof document === 'undefined') return;
  document.getElementById('modalBackdrop').classList.add('hidden');
  document.getElementById('modalBody').innerHTML = '';
  document.getElementById('modalFooter').innerHTML = '';
}
