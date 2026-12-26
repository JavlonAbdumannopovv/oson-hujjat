import { escapeHtml } from '../env.js';
import { t } from '../i18n.js';
import { adaptText, formatOfficialDate } from '../transliterate.js';
import { formatPersonDisplayName, localizeRelation } from './obyektivka.js';

export const TARJIMAI_HOL_TEMPLATES = [
  {
    id: 'standart',
    names: {
      'uz-latn': 'Rasmiy-standart',
      'uz-cyrl': 'Расмий-стандарт',
      ru: 'Официальный стандарт'
    }
  },
  {
    id: 'batafsil',
    names: {
      'uz-latn': 'Kengaytirilgan (Batafsil)',
      'uz-cyrl': 'Кенгайтирилган (Батафсил)',
      ru: 'Расширенный (С семьёй)'
    }
  }
];

function shortSignName(fullName, lang) {
  const clean = adaptText((fullName || '').trim(), lang);
  if (!clean) return lang === 'ru' ? 'И.О. Фамилия' : 'F.I.Sh.';
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) {
    const first = parts[1][0] ? `${parts[1][0]}.` : '';
    const pat = parts[2] && !/^(o'g'li|qizi|ўғли|қизи)$/i.test(parts[2]) ? `${parts[2][0]}.` : '';
    return `${first}${pat} ${parts[0]}`.trim();
  }
  return clean;
}

export function computeTarjimaiHolContent(state) {
  const lang = state.ui.lang;
  const tr = t(lang);
  const p = state.profile;
  const th = state.tarjimaiHol;

  const fullName = formatPersonDisplayName(p, lang);
  const bDate = formatOfficialDate(p.birthDate, lang) || (lang === 'ru' ? '___ ______ ____ г.' : '____-yil __-______');
  const bPlace = adaptText(p.birthPlace || (lang === 'ru' ? 'г. Ташкент' : 'Toshkent shahri'), lang);
  const nat = adaptText(p.nationality || (lang === 'ru' ? 'узбек' : "o'zbek"), lang);

  const paragraphs = [];

  // Paragraph 1: Birth & Nationality
  if (lang === 'ru') {
    paragraphs.push(`Я, ${fullName}, родился(-ась) ${bDate} в ${bPlace}. Национальность — ${nat}.`);
  } else if (lang === 'uz-cyrl') {
    paragraphs.push(`Мен, ${fullName}, ${bDate}да ${bPlace}да туғилганман. Миллатим — ${nat}.`);
  } else {
    paragraphs.push(`Men, ${fullName}, ${bDate}da ${bPlace}da tug'ilganman. Millatim — ${nat}.`);
  }

  // Paragraph 2: Education
  const edus = (p.educations || []).filter((e) => e.institution && e.institution.trim());
  if (edus.length > 0) {
    const sentences = edus.map((e) => {
      const inst = adaptText(e.institution.trim(), lang);
      const major = adaptText(e.facultyOrMajor || p.specialty || '', lang);
      const yr = adaptText(e.gradYear || '', lang);
      if (e.isCurrentStudent) {
        const course = adaptText(e.currentCourse || '3', lang);
        if (lang === 'ru') return `В настоящее время являюсь студентом ${course}-курса (${inst}).`;
        if (lang === 'uz-cyrl') return `Ҳозирги вақтда ${inst}нинг ${course}-босқич талабасиман.`;
        return `Hozirgi vaqtda ${inst}ning ${course}-bosqich talabasiman.`;
      }
      if (lang === 'ru') {
        return `В ${yr || '____'} году окончил(а) ${inst}${major ? ' по направлению «' + major + '»' : ''}.`;
      }
      if (lang === 'uz-cyrl') {
        return `${yr ? yr + ' йилда ' : ''}${inst}ни${major ? ' «' + major + '» йўналиши бўйича' : ''} тамомлаганман.`;
      }
      return `${yr ? yr + '-yilda ' : ''}${inst}ni${major ? ' «' + major + "» yo'nalishi bo'yicha" : ''} tamomlaganman.`;
    });
    paragraphs.push(sentences.join(' '));
  }

  // Paragraph 3: Work experience
  const works = (p.workItems || []).filter((w) => w.organizationAndRole && w.organizationAndRole.trim());
  if (works.length > 0) {
    const workSentences = works.map((w) => {
      const role = adaptText(w.organizationAndRole.trim(), lang);
      const sy = adaptText(w.startYear || '', lang);
      const ey = adaptText(w.endYear || '', lang);
      if (w.isCurrent) {
        if (lang === 'ru') return `С ${sy || '____'} года по настоящее время работаю в качестве: ${role}.`;
        if (lang === 'uz-cyrl') return `${sy ? sy + ' йилдан' : 'Ҳозиргача'} ҳозирги вақтга қадар ${role} лавозимида фаолият юритиб келмоқдаман.`;
        return `${sy ? sy + '-yildan' : 'Hozirgacha'} hozirgi vaqtga qadar ${role} sifatida faoliyat yuritib kelmoqdaman.`;
      }
      if (lang === 'ru') return `В ${sy}–${ey} гг. — ${role}.`;
      if (lang === 'uz-cyrl') return `${sy}–${ey} йилларда ${role} бўлиб ишлаганман (таҳсил олганман).`;
      return `${sy}–${ey}-yillarda ${role} bo'lib ishlaganman (tahsil olganman).`;
    });
    paragraphs.push(workSentences.join(' '));
  }

  // Paragraph 4 (Extended template): Family members from Unified Profile
  if (th.templateId === 'batafsil') {
    const rels = (p.relatives || []).filter((r) => r.fullName && r.fullName.trim());
    if (rels.length > 0) {
      const relLines = rels.map((r) => {
        const relLabel = localizeRelation(r.relation, lang);
        const rName = adaptText(r.fullName.trim(), lang);
        const rBirth = adaptText(r.birthYearAndPlace || '', lang);
        if (r.isDeceased) {
          const dNote = adaptText(r.deceasedNote || (lang === 'ru' ? 'скончался(-ась)' : 'vafot etgan'), lang);
          return `${relLabel} — ${rName}${rBirth ? ' (' + rBirth + ')' : ''}, ${dNote}.`;
        }
        const rWork = adaptText(r.workAndRole || '', lang);
        return `${relLabel} — ${rName}${rBirth ? ', ' + rBirth : ''}${rWork ? ', ' + rWork : ''}.`;
      });
      const intro =
        lang === 'ru'
          ? 'Сведения о близких родственниках: '
          : lang === 'uz-cyrl'
          ? 'Оила аъзоларим ва яқин қариндошларим ҳақида маълумот: '
          : "Oila a'zolarim va yaqin qarindoshlarim haqida ma'lumot: ";
      paragraphs.push(intro + relLines.join(' '));
    }

    if (th.convictionNote && th.convictionNote.trim()) {
      paragraphs.push(adaptText(th.convictionNote.trim(), lang));
    }
  }

  // Final Paragraph: Marital status & Residential address
  const marital = adaptText(p.maritalStatus || '', lang);
  const addr = adaptText(p.address || '', lang);
  if (marital || addr) {
    if (lang === 'ru') {
      paragraphs.push(
        `${marital ? 'Семейное положение: ' + marital + '. ' : ''}${addr ? 'Проживаю по адресу: ' + addr + '.' : ''}`.trim()
      );
    } else if (lang === 'uz-cyrl') {
      paragraphs.push(
        `${marital ? 'Оилавий аҳволим: ' + marital + '. ' : ''}${addr ? 'Ҳозирда доимий яшаш манзилим: ' + addr + '.' : ''}`.trim()
      );
    } else {
      paragraphs.push(
        `${marital ? 'Oilaviy ahvolim: ' + marital + '. ' : ''}${addr ? 'Hozirda doimiy yashash manzilim: ' + addr + '.' : ''}`.trim()
      );
    }
  }

  const autoFullText = paragraphs.join('\n\n');
  const finalParagraphs =
    th.useCustomText && th.customText.trim()
      ? adaptText(th.customText, lang)
          .split(/\n{2,}|\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean)
      : paragraphs;

  return {
    title: tr.doc.tarjimaiHol,
    paragraphs: finalParagraphs,
    autoFullText,
    dateText: formatOfficialDate(th.docDate, lang),
    signName: shortSignName(p.fullName, lang)
  };
}

export function renderTarjimaiHolPreviewHtml(state) {
  const c = computeTarjimaiHolContent(state);
  const parasHtml = c.paragraphs.map((para) => `<p class="th-paragraph">${escapeHtml(para)}</p>`).join('');

  return `
    <div class="a4-sheet">
      <div class="th-title">${escapeHtml(c.title)}</div>
      <div>${parasHtml}</div>
      <div class="ariza-footer" style="margin-top: 36px;">
        <div>${escapeHtml(c.dateText)}</div>
        <div>__________________ &nbsp; ${escapeHtml(c.signName)}</div>
      </div>
    </div>
  `;
}

export function renderTarjimaiHolForm(container, store) {
  const state = store.state;
  const lang = state.ui.lang;
  const p = state.profile;
  const th = state.tarjimaiHol;
  const computed = computeTarjimaiHolContent(state);

  const pillsHtml = TARJIMAI_HOL_TEMPLATES.map(
    (tpl) => `
      <button type="button" class="tpl-pill ${tpl.id === th.templateId ? 'active' : ''}" data-th-tpl="${tpl.id}">
        ${escapeHtml(tpl.names[lang] || tpl.names['uz-latn'])}
      </button>
    `
  ).join('');

  container.innerHTML = `
    <div style="margin-bottom: 6px; font-size: 12px; font-weight: 600; color: var(--fg-muted);">Tarjimai hol shabloni</div>
    <div class="template-pills">${pillsHtml}</div>

    <div class="form-section">
      <div class="form-section-header">
        <span class="section-title-wrap">
          <span class="step-check ${p.fullName && p.birthDate ? 'done' : ''}">${p.fullName && p.birthDate ? '✓' : '1'}</span>
          <span>1. Asosiy shaxsiy va oilaviy ma'lumotlar</span>
        </span>
      </div>
      <div class="form-section-body">
        <p class="field-hint" style="margin-bottom: 12px;">
          Obyektivkada kiritgan ta'lim, ish staji va qarindoshlar ma'lumoti Tarjimai holga avtomatik yig'iladi.
        </p>
        <div class="field-grid">
          <div class="field field-full">
            <label>F.I.Sh.</label>
            <input type="text" class="input" data-pbind="fullName" placeholder="Karimov Jasur Anvar o'g'li" value="${escapeHtml(p.fullName)}" />
          </div>
          <div class="field">
            <label>Tug'ilgan sanasi</label>
            <input type="date" class="input" data-pbind="birthDate" value="${escapeHtml(p.birthDate)}" />
          </div>
          <div class="field">
            <label>Millati</label>
            <input type="text" class="input" data-pbind="nationality" value="${escapeHtml(p.nationality)}" />
          </div>
          <div class="field field-full">
            <label>Tug'ilgan joyi</label>
            <input type="text" class="input" data-pbind="birthPlace" placeholder="Toshkent shahri, Yunusobod tumani" value="${escapeHtml(p.birthPlace)}" />
          </div>
          <div class="field field-full">
            <label>Oilaviy ahvoli</label>
            <input type="text" class="input" data-pbind="maritalStatus" placeholder="Oilali, 2 nafar farzandi bor (yoki Bo'ydoq)" value="${escapeHtml(p.maritalStatus)}" />
          </div>
          <div class="field field-full">
            <label>Doimiy yashash manzili</label>
            <input type="text" class="input" data-pbind="address" placeholder="Toshkent shahri, Yunusobod tumani..." value="${escapeHtml(p.address)}" />
          </div>
          ${
            th.templateId === 'batafsil'
              ? `
            <div class="field field-full">
              <label>Qo'shimcha qayd (sudlanmaganlik va b.)</label>
              <input type="text" class="input" data-thbind="convictionNote" value="${escapeHtml(th.convictionNote)}" />
            </div>
          `
              : ''
          }
          <div class="field">
            <label>Hujjat sanasi</label>
            <input type="date" class="input" data-thbind="docDate" value="${escapeHtml(th.docDate)}" />
          </div>
        </div>
      </div>
    </div>

    <div class="form-section">
      <div class="form-section-header">
        <span class="section-title-wrap">
          <span class="step-check">2</span>
          <span>2. Tayyor matnni qo'lda sayqallash (ixtiyoriy)</span>
        </span>
      </div>
      <div class="form-section-body">
        <label class="checkbox-row" style="margin-bottom: 10px;">
          <input type="checkbox" id="toggleThCustom" ${th.useCustomText ? 'checked' : ''} />
          <span>Avtomatik yig'ilgan matnni qo'lda erkin tahrirlash</span>
        </label>
        ${
          th.useCustomText
            ? `
          <div class="field">
            <div style="display: flex; justify-content: flex-end;">
              <button type="button" class="btn btn-ghost btn-sm" id="resetThAutoBtn">Avtomatik matnga qaytarish</button>
            </div>
            <textarea class="textarea" rows="10" data-thbind="customText">${escapeHtml(th.customText || computed.autoFullText)}</textarea>
          </div>
        `
            : ''
        }
      </div>
    </div>
  `;

  container.querySelectorAll('[data-th-tpl]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.update((s) => {
        s.tarjimaiHol.templateId = btn.dataset.thTpl;
        s.tarjimaiHol.useCustomText = false;
      }, 'full');
    });
  });

  container.querySelectorAll('[data-pbind]').forEach((el) => {
    el.addEventListener('input', (e) => {
      const k = el.dataset.pbind;
      store.update((s) => {
        s.profile[k] = e.target.value;
      }, 'preview');
    });
  });

  container.querySelectorAll('[data-thbind]').forEach((el) => {
    el.addEventListener('input', (e) => {
      const k = el.dataset.thbind;
      store.update((s) => {
        s.tarjimaiHol[k] = e.target.value;
      }, 'preview');
    });
  });

  container.querySelector('#toggleThCustom')?.addEventListener('change', (e) => {
    const checked = e.target.checked;
    const latest = computeTarjimaiHolContent(store.state);
    store.update((s) => {
      s.tarjimaiHol.useCustomText = checked;
      if (checked && !s.tarjimaiHol.customText) {
        s.tarjimaiHol.customText = latest.autoFullText;
      }
    }, 'full');
  });

  container.querySelector('#resetThAutoBtn')?.addEventListener('click', () => {
    store.update((s) => {
      s.tarjimaiHol.customText = '';
      s.tarjimaiHol.useCustomText = false;
    }, 'full');
  });
}
