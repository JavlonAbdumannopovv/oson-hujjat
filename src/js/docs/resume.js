import { escapeHtml } from '../env.js';
import { icons } from '../icons.js';
import { t } from '../i18n.js';
import { adaptText, formatBirthDateShort } from '../transliterate.js';
import { renderPhotoFieldHtml, bindPhotoFieldEvents } from '../photoCropper.js';

export const RESUME_TEMPLATES = [
  {
    id: 'classic',
    supportsDocx: true,
    names: {
      'uz-latn': 'Klassik (Korporativ)',
      'uz-cyrl': 'Классик (Корпоратив)',
      ru: 'Классическое'
    }
  },
  {
    id: 'modern',
    supportsDocx: false, // 2-column dark sidebar design exported as razor-sharp vector PDF
    names: {
      'uz-latn': 'Zamonaviy (2 ustunli)',
      'uz-cyrl': 'Замонавий (2 устунли)',
      ru: 'Современное (2 колонки)'
    }
  },
  {
    id: 'ats',
    supportsDocx: true,
    names: {
      'uz-latn': 'Minimalist (ATS-friendly)',
      'uz-cyrl': 'Минималист (ATS)',
      ru: 'Минималист (ATS)'
    }
  }
];

export function computeResumeContent(state) {
  const lang = state.ui.lang;
  const tr = t(lang);
  const sec = tr.doc.resumeSections;
  const d = tr.doc;
  const p = state.profile;
  const r = state.resume;

  const fullName = adaptText(p.fullName || (lang === 'ru' ? 'Каримов Жасур Анварович' : "Karimov Jasur Anvar o'g'li"), lang);
  const role = adaptText(r.desiredRole || p.currentPosition || p.specialty || '', lang);
  const summary = adaptText(p.summary || '', lang);

  const contacts = [
    p.phone ? p.phone.trim() : '',
    p.email ? p.email.trim() : '',
    p.telegram ? p.telegram.trim() : '',
    p.address ? adaptText(p.address.trim(), lang) : '',
    p.birthDate ? formatBirthDateShort(p.birthDate, lang) : ''
  ].filter(Boolean);

  const experience = (p.workItems || [])
    .filter((w) => w.organizationAndRole && w.organizationAndRole.trim())
    .slice()
    .reverse()
    .map((w) => {
      const sy = adaptText(w.startYear || '', lang);
      const ey = adaptText(w.endYear || '', lang);
      const period = w.isCurrent ? `${sy ? sy + ' — ' : ''}${d.presentShort}` : [sy, ey].filter(Boolean).join(' — ');
      return {
        title: adaptText(w.organizationAndRole.trim(), lang),
        period
      };
    });

  const education = (p.educations || [])
    .filter((e) => e.institution && e.institution.trim())
    .map((e) => {
      const inst = adaptText(e.institution.trim(), lang);
      const sub = adaptText(e.facultyOrMajor || p.specialty || '', lang);
      const st = d.studyTypes[e.studyType] || adaptText(e.studyType, lang);
      const period = e.isCurrentStudent
        ? `${adaptText(e.currentCourse || '3', lang)}-kurs (${st})`
        : `${adaptText(e.gradYear || '', lang)} (${st})`;
      return {
        institution: inst,
        major: sub,
        period
      };
    });

  const skills = (p.skills || '')
    .split(/[,;\n]+/)
    .map((s) => adaptText(s.trim(), lang))
    .filter(Boolean);

  const languages = (p.foreignLanguages || '')
    .split(/[,;\n]+/)
    .map((s) => adaptText(s.trim(), lang))
    .filter(Boolean);

  const certificates = (r.certificates || '')
    .split(/\r?\n/)
    .map((s) => adaptText(s.trim(), lang))
    .filter(Boolean);

  return {
    templateId: r.templateId || 'classic',
    showPhoto: Boolean(r.showPhoto && p.photoDataUrl && r.templateId !== 'ats'),
    photoDataUrl: p.photoDataUrl || '',
    fullName,
    role,
    summary,
    contacts,
    experience,
    education,
    skills,
    languages,
    certificates,
    labels: sec
  };
}

export function renderResumePreviewHtml(state) {
  const c = computeResumeContent(state);

  const expHtml = c.experience
    .map(
      (item) => `
      <div class="res-item">
        <div class="res-item-head">
          <span>${escapeHtml(item.title)}</span>
          <span class="res-item-period">${escapeHtml(item.period)}</span>
        </div>
      </div>
    `
    )
    .join('');

  const eduHtml = c.education
    .map(
      (item) => `
      <div class="res-item">
        <div class="res-item-head">
          <span>${escapeHtml(item.institution)}</span>
          <span class="res-item-period">${escapeHtml(item.period)}</span>
        </div>
        ${item.major ? `<div class="res-item-sub">${escapeHtml(item.major)}</div>` : ''}
      </div>
    `
    )
    .join('');

  const certHtml = c.certificates.map((line) => `<div class="res-item-sub">• ${escapeHtml(line)}</div>`).join('');

  // TEMPLATE 2: MODERN 2-COLUMN MONOCHROME
  if (c.templateId === 'modern') {
    return `
      <div class="a4-sheet resume-sheet resume-modern-sheet">
        <aside class="res-sidebar">
          ${c.showPhoto ? `<img class="res-sidebar-photo" src="${c.photoDataUrl}" alt="Photo" />` : ''}
          <div class="res-sidebar-title">${escapeHtml(c.labels.contacts)}</div>
          <ul class="res-sidebar-list">
            ${c.contacts.map((ct) => `<li>${escapeHtml(ct)}</li>`).join('')}
          </ul>

          ${
            c.skills.length > 0
              ? `
            <div class="res-sidebar-title">${escapeHtml(c.labels.skills)}</div>
            <ul class="res-sidebar-list">
              ${c.skills.map((sk) => `<li>• ${escapeHtml(sk)}</li>`).join('')}
            </ul>
          `
              : ''
          }

          ${
            c.languages.length > 0
              ? `
            <div class="res-sidebar-title">${escapeHtml(c.labels.languages)}</div>
            <ul class="res-sidebar-list">
              ${c.languages.map((lg) => `<li>${escapeHtml(lg)}</li>`).join('')}
            </ul>
          `
              : ''
          }
        </aside>

        <div class="res-main-col">
          <div style="border-bottom: 2px solid #09090b; padding-bottom: 14px; margin-bottom: 18px;">
            <div class="res-name">${escapeHtml(c.fullName)}</div>
            ${c.role ? `<div class="res-role">${escapeHtml(c.role)}</div>` : ''}
          </div>

          ${
            c.summary
              ? `
            <div class="res-section">
              <div class="res-section-title">${escapeHtml(c.labels.summary)}</div>
              <p style="font-size: 9.6pt; color: #27272a;">${escapeHtml(c.summary)}</p>
            </div>
          `
              : ''
          }

          ${
            c.experience.length > 0
              ? `
            <div class="res-section">
              <div class="res-section-title">${escapeHtml(c.labels.experience)}</div>
              ${expHtml}
            </div>
          `
              : ''
          }

          ${
            c.education.length > 0
              ? `
            <div class="res-section">
              <div class="res-section-title">${escapeHtml(c.labels.education)}</div>
              ${eduHtml}
            </div>
          `
              : ''
          }

          ${
            c.certificates.length > 0
              ? `
            <div class="res-section">
              <div class="res-section-title">${escapeHtml(c.labels.certificates)}</div>
              ${certHtml}
            </div>
          `
              : ''
          }
        </div>
      </div>
    `;
  }

  // TEMPLATE 3: MINIMALIST ATS-FRIENDLY (NO PHOTO, PURE TYPOGRAPHY)
  if (c.templateId === 'ats') {
    return `
      <div class="a4-sheet resume-sheet">
        <div style="text-align: center; border-bottom: 1px solid #09090b; padding-bottom: 14px; margin-bottom: 16px;">
          <div class="res-name" style="font-size: 18pt; text-transform: uppercase; letter-spacing: 0.03em;">${escapeHtml(c.fullName)}</div>
          ${c.role ? `<div class="res-role">${escapeHtml(c.role)}</div>` : ''}
          <div class="res-contacts-line" style="justify-content: center;">
            ${c.contacts.map((ct) => `<span>${escapeHtml(ct)}</span>`).join('<span>•</span>')}
          </div>
        </div>

        ${
          c.summary
            ? `
          <div class="res-section">
            <div class="res-section-title">${escapeHtml(c.labels.summary)}</div>
            <p style="font-size: 9.7pt;">${escapeHtml(c.summary)}</p>
          </div>
        `
            : ''
        }

        ${
          c.experience.length > 0
            ? `
          <div class="res-section">
            <div class="res-section-title">${escapeHtml(c.labels.experience)}</div>
            ${expHtml}
          </div>
        `
            : ''
        }

        ${
          c.education.length > 0
            ? `
          <div class="res-section">
            <div class="res-section-title">${escapeHtml(c.labels.education)}</div>
            ${eduHtml}
          </div>
        `
            : ''
        }

        ${
          c.skills.length > 0
            ? `
          <div class="res-section">
            <div class="res-section-title">${escapeHtml(c.labels.skills)}</div>
            <p style="font-size: 9.5pt;">${escapeHtml(c.skills.join(' • '))}</p>
          </div>
        `
            : ''
        }

        ${
          c.languages.length > 0
            ? `
          <div class="res-section">
            <div class="res-section-title">${escapeHtml(c.labels.languages)}</div>
            <p style="font-size: 9.5pt;">${escapeHtml(c.languages.join(' • '))}</p>
          </div>
        `
            : ''
        }

        ${
          c.certificates.length > 0
            ? `
          <div class="res-section">
            <div class="res-section-title">${escapeHtml(c.labels.certificates)}</div>
            ${certHtml}
          </div>
        `
            : ''
        }
      </div>
    `;
  }

  // TEMPLATE 1 (DEFAULT): CLASSIC CORPORATE MONOCHROME
  return `
    <div class="a4-sheet resume-sheet">
      <div class="res-classic-header">
        <div>
          <div class="res-name">${escapeHtml(c.fullName)}</div>
          ${c.role ? `<div class="res-role">${escapeHtml(c.role)}</div>` : ''}
          <div class="res-contacts-line">
            ${c.contacts.map((ct) => `<span>${escapeHtml(ct)}</span>`).join('<span>|</span>')}
          </div>
        </div>
        ${c.showPhoto ? `<img class="res-photo-sm" src="${c.photoDataUrl}" alt="3x4" />` : ''}
      </div>

      ${
        c.summary
          ? `
        <div class="res-section">
          <div class="res-section-title">${escapeHtml(c.labels.summary)}</div>
          <p style="font-size: 9.7pt; color: #27272a;">${escapeHtml(c.summary)}</p>
        </div>
      `
          : ''
      }

      ${
        c.experience.length > 0
          ? `
        <div class="res-section">
          <div class="res-section-title">${escapeHtml(c.labels.experience)}</div>
          ${expHtml}
        </div>
      `
          : ''
      }

      ${
        c.education.length > 0
          ? `
        <div class="res-section">
          <div class="res-section-title">${escapeHtml(c.labels.education)}</div>
          ${eduHtml}
        </div>
      `
          : ''
      }

      ${
        c.skills.length > 0
          ? `
        <div class="res-section">
          <div class="res-section-title">${escapeHtml(c.labels.skills)}</div>
          <div class="res-tags">
            ${c.skills.map((sk) => `<span class="res-tag">${escapeHtml(sk)}</span>`).join('')}
          </div>
        </div>
      `
          : ''
      }

      ${
        c.languages.length > 0
          ? `
        <div class="res-section">
          <div class="res-section-title">${escapeHtml(c.labels.languages)}</div>
          <p style="font-size: 9.6pt;">${escapeHtml(c.languages.join(', '))}</p>
        </div>
      `
          : ''
      }

      ${
        c.certificates.length > 0
          ? `
        <div class="res-section">
          <div class="res-section-title">${escapeHtml(c.labels.certificates)}</div>
          ${certHtml}
        </div>
      `
          : ''
      }
    </div>
  `;
}

export function renderResumeForm(container, store) {
  const state = store.state;
  const lang = state.ui.lang;
  const p = state.profile;
  const r = state.resume;

  const pillsHtml = RESUME_TEMPLATES.map(
    (tpl) => `
      <button type="button" class="tpl-pill ${tpl.id === r.templateId ? 'active' : ''}" data-res-tpl="${tpl.id}">
        ${escapeHtml(tpl.names[lang] || tpl.names['uz-latn'])}
      </button>
    `
  ).join('');

  const workCardsHtml = (p.workItems || [])
    .map(
      (w, idx) => `
      <div class="repeat-card">
        <div class="repeat-card-head">
          <span class="repeat-card-title">Tajriba #${idx + 1}</span>
          ${
            p.workItems.length > 1
              ? `<button type="button" class="btn btn-ghost btn-sm" data-res-rm-work="${idx}">${icons.trash}</button>`
              : ''
          }
        </div>
        <div class="field-grid">
          <div class="field">
            <label>Boshlagan yil</label>
            <input type="text" class="input" data-res-work="startYear" data-idx="${idx}" value="${escapeHtml(w.startYear)}" placeholder="2021" />
          </div>
          <div class="field">
            <label>Tugatgan yil</label>
            <input type="text" class="input" data-res-work="endYear" data-idx="${idx}" value="${escapeHtml(w.endYear)}" placeholder="2024" ${w.isCurrent ? 'disabled' : ''} />
          </div>
          <div class="field field-full">
            <label class="checkbox-row">
              <input type="checkbox" data-res-work-cur="${idx}" ${w.isCurrent ? 'checked' : ''} />
              <span>Hozirgi ish joyim (h.v.)</span>
            </label>
          </div>
          <div class="field field-full">
            <label>Kompaniya va lavozim</label>
            <input type="text" class="input" data-res-work="organizationAndRole" data-idx="${idx}" value="${escapeHtml(w.organizationAndRole)}" />
          </div>
        </div>
      </div>
    `
    )
    .join('');

  const eduCardsHtml = (p.educations || [])
    .map(
      (e, idx) => `
      <div class="repeat-card">
        <div class="repeat-card-head">
          <span class="repeat-card-title">Ta'lim #${idx + 1}</span>
          ${
            p.educations.length > 1
              ? `<button type="button" class="btn btn-ghost btn-sm" data-res-rm-edu="${idx}">${icons.trash}</button>`
              : ''
          }
        </div>
        <div class="field-grid">
          <div class="field field-full">
            <label>O'quv yurti nomi</label>
            <input type="text" class="input" data-res-edu="institution" data-idx="${idx}" value="${escapeHtml(e.institution)}" />
          </div>
          <div class="field">
            <label>Tamomlagan yili</label>
            <input type="text" class="input" data-res-edu="gradYear" data-idx="${idx}" value="${escapeHtml(e.gradYear)}" />
          </div>
          <div class="field">
            <label>Yo'nalish / Daraja</label>
            <input type="text" class="input" data-res-edu="facultyOrMajor" data-idx="${idx}" value="${escapeHtml(e.facultyOrMajor)}" />
          </div>
        </div>
      </div>
    `
    )
    .join('');

  container.innerHTML = `
    <div style="margin-bottom: 6px; font-size: 12px; font-weight: 600; color: var(--fg-muted);">Monochrome Resume shabloni</div>
    <div class="template-pills">${pillsHtml}</div>
    ${
      r.templateId === 'modern'
        ? `<p class="field-hint" style="margin-bottom: 12px;">2 ustunli grafik dizayn buzilmasligi uchun PDF (.pdf) formatda yuklab olinadi. Word (.docx) kerak bo'lsa Klassik yoki ATS shablonini tanlang.</p>`
        : ''
    }

    <div class="form-section">
      <div class="form-section-header">
        <span class="section-title-wrap">
          <span class="step-check ${p.fullName && p.phone ? 'done' : ''}">${p.fullName && p.phone ? '✓' : '1'}</span>
          <span>1. Kontaktlar va mutaxassislik</span>
        </span>
      </div>
      <div class="form-section-body">
        <div class="field-grid">
          ${
            r.templateId !== 'ats'
              ? `
            <div class="field field-full">
              <label class="checkbox-row" style="margin-bottom: 6px;">
                <input type="checkbox" id="resumeShowPhotoCheck" ${r.showPhoto ? 'checked' : ''} />
                <span>Resumeda 3x4 rasmni ko'rsatish</span>
              </label>
              ${r.showPhoto ? renderPhotoFieldHtml(p.photoDataUrl, lang) : ''}
            </div>
          `
              : ''
          }
          <div class="field field-full">
            <label>F.I.Sh.</label>
            <input type="text" class="input" data-pbind="fullName" value="${escapeHtml(p.fullName)}" placeholder="Karimov Jasur Anvar o'g'li" />
          </div>
          <div class="field field-full">
            <label>Maqsadli lavozim / Kasb sarlavhasi</label>
            <input type="text" class="input" data-rbind="desiredRole" value="${escapeHtml(r.desiredRole || p.currentPosition)}" placeholder="Moliyaviy tahlilchi / Frontend Dasturchi" />
          </div>
          <div class="field">
            <label>Telefon raqam</label>
            <input type="text" class="input" data-pbind="phone" value="${escapeHtml(p.phone)}" placeholder="+998 90 123 45 67" />
          </div>
          <div class="field">
            <label>Email</label>
            <input type="email" class="input" data-pbind="email" value="${escapeHtml(p.email)}" placeholder="ism@example.uz" />
          </div>
          <div class="field">
            <label>Telegram / LinkedIn</label>
            <input type="text" class="input" data-pbind="telegram" value="${escapeHtml(p.telegram)}" placeholder="@username" />
          </div>
          <div class="field">
            <label>Shahar / Manzil</label>
            <input type="text" class="input" data-pbind="address" value="${escapeHtml(p.address)}" placeholder="Toshkent shahri" />
          </div>
          <div class="field field-full">
            <label>O'zingiz haqingizda qisqacha (Summary)</label>
            <textarea class="textarea" rows="3" data-pbind="summary" placeholder="Tajribangiz va kuchli tomonlaringiz haqida 2-3 jumla...">${escapeHtml(p.summary)}</textarea>
          </div>
        </div>
      </div>
    </div>

    <div class="form-section">
      <div class="form-section-header">
        <span class="section-title-wrap">
          <span class="step-check ${p.skills ? 'done' : ''}">${p.skills ? '✓' : '2'}</span>
          <span>2. Ko'nikmalar, tillar va sertifikatlar</span>
        </span>
      </div>
      <div class="form-section-body">
        <div class="field-grid">
          <div class="field field-full">
            <label>Ko'nikmalar (vergul bilan ajrating)</label>
            <input type="text" class="input" data-pbind="skills" value="${escapeHtml(p.skills)}" placeholder="MS Excel, SQL, 1C, Moliyaviy tahlil" />
          </div>
          <div class="field field-full">
            <label>Tillar</label>
            <input type="text" class="input" data-pbind="foreignLanguages" value="${escapeHtml(p.foreignLanguages)}" placeholder="O'zbek (ona tili), Rus (erkin), Ingliz (B2)" />
          </div>
          <div class="field field-full">
            <label>Sertifikatlar va yutuqlar (har birini yangi qatordan)</label>
            <textarea class="textarea" rows="3" data-rbind="certificates" placeholder="IELTS 7.0 — 2024">${escapeHtml(r.certificates)}</textarea>
          </div>
        </div>
      </div>
    </div>

    <div class="form-section">
      <div class="form-section-header">
        <span class="section-title-wrap">
          <span class="step-check ${p.workItems?.some((w) => w.organizationAndRole) ? 'done' : ''}">3</span>
          <span>3. Ish tajribasi va Ta'lim (Obyektivka bilan umumiy)</span>
        </span>
      </div>
      <div class="form-section-body">
        ${workCardsHtml}
        <button type="button" class="btn btn-secondary btn-sm" id="resAddWorkBtn" style="margin-bottom: 16px;">
          ${icons.plus} <span>Tajriba qo'shish</span>
        </button>

        ${eduCardsHtml}
        <button type="button" class="btn btn-secondary btn-sm" id="resAddEduBtn">
          ${icons.plus} <span>Ta'lim qo'shish</span>
        </button>
      </div>
    </div>
  `;

  bindPhotoFieldEvents(container, store);

  container.querySelectorAll('[data-res-tpl]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.update((s) => {
        s.resume.templateId = btn.dataset.resTpl;
      }, 'full');
    });
  });

  container.querySelector('#resumeShowPhotoCheck')?.addEventListener('change', (e) => {
    store.update((s) => {
      s.resume.showPhoto = e.target.checked;
    }, 'full');
  });

  container.querySelectorAll('[data-pbind]').forEach((el) => {
    el.addEventListener('input', (e) => {
      const k = el.dataset.pbind;
      store.update((s) => {
        s.profile[k] = e.target.value;
      }, 'preview');
    });
  });

  container.querySelectorAll('[data-rbind]').forEach((el) => {
    el.addEventListener('input', (e) => {
      const k = el.dataset.rbind;
      store.update((s) => {
        s.resume[k] = e.target.value;
      }, 'preview');
    });
  });

  container.querySelectorAll('[data-res-work]').forEach((el) => {
    el.addEventListener('input', (e) => {
      const idx = Number(el.dataset.idx);
      const k = el.dataset.resWork;
      store.update((s) => {
        if (s.profile.workItems[idx]) s.profile.workItems[idx][k] = e.target.value;
      }, 'preview');
    });
  });

  container.querySelectorAll('[data-res-work-cur]').forEach((el) => {
    el.addEventListener('change', (e) => {
      const idx = Number(el.dataset.resWorkCur);
      store.update((s) => {
        if (s.profile.workItems[idx]) s.profile.workItems[idx].isCurrent = e.target.checked;
      }, 'full');
    });
  });

  container.querySelector('#resAddWorkBtn')?.addEventListener('click', () => {
    store.update((s) => {
      s.profile.workItems.push({
        id: 'work_' + Date.now(),
        startYear: '',
        endYear: '',
        isCurrent: false,
        organizationAndRole: ''
      });
    }, 'full');
  });

  container.querySelectorAll('[data-res-rm-work]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.resRmWork);
      store.update((s) => {
        s.profile.workItems.splice(idx, 1);
      }, 'full');
    });
  });

  container.querySelectorAll('[data-res-edu]').forEach((el) => {
    el.addEventListener('input', (e) => {
      const idx = Number(el.dataset.idx);
      const k = el.dataset.resEdu;
      store.update((s) => {
        if (s.profile.educations[idx]) s.profile.educations[idx][k] = e.target.value;
      }, 'preview');
    });
  });

  container.querySelector('#resAddEduBtn')?.addEventListener('click', () => {
    store.update((s) => {
      s.profile.educations.push({
        id: 'edu_' + Date.now(),
        gradYear: '',
        institution: '',
        facultyOrMajor: '',
        studyType: 'kunduzgi',
        isCurrentStudent: false,
        currentCourse: ''
      });
    }, 'full');
  });

  container.querySelectorAll('[data-res-rm-edu]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.resRmEdu);
      store.update((s) => {
        s.profile.educations.splice(idx, 1);
      }, 'full');
    });
  });
}
