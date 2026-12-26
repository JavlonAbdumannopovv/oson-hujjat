import { escapeHtml } from '../env.js';
import { icons } from '../icons.js';
import { t } from '../i18n.js';
import { adaptText, formatBirthDateShort } from '../transliterate.js';
import { renderPhotoFieldHtml, bindPhotoFieldEvents } from '../photoCropper.js';
import { showToast } from '../uiHelpers.js';

// Remember open accordion sections across re-renders
const openWizardSteps = new Set(['step1', 'step4']);

export const RELATION_TYPES = [
  { uz: 'Otasi', cyr: 'Отаси', ru: 'Отец' },
  { uz: 'Onasi', cyr: 'Онаси', ru: 'Мать' },
  { uz: "Turmush o'rtog'i", cyr: 'Турмуш ўртоғи', ru: 'Супруг(а)' },
  { uz: "O'g'li", cyr: 'Ўғли', ru: 'Сын' },
  { uz: 'Qizi', cyr: 'Қизи', ru: 'Дочь' },
  { uz: 'Akasi', cyr: 'Акаси', ru: 'Старший брат' },
  { uz: 'Ukasi', cyr: 'Укаси', ru: 'Младший брат' },
  { uz: 'Opasi', cyr: 'Опаси', ru: 'Старшая сестра' },
  { uz: 'Singlisi', cyr: 'Синглиси', ru: 'Младшая сестра' },
  { uz: 'Qaynotasi', cyr: 'Қайнотаси', ru: 'Тесть / Свёкор' },
  { uz: 'Qaynonasi', cyr: 'Қайнонаси', ru: 'Тёща / Свекровь' }
];

export function localizeRelation(rawRel, lang) {
  if (!rawRel) return '';
  const found = RELATION_TYPES.find(
    (r) =>
      r.uz.toLowerCase() === rawRel.toLowerCase() ||
      r.cyr.toLowerCase() === rawRel.toLowerCase() ||
      r.ru.toLowerCase() === rawRel.toLowerCase()
  );
  if (found) {
    if (lang === 'ru') return found.ru;
    if (lang === 'uz-cyrl') return found.cyr;
    return found.uz;
  }
  return adaptText(rawRel, lang);
}

export function formatPersonDisplayName(profile, lang) {
  const rawName = (profile.fullName || '').trim();
  if (!rawName) {
    return lang === 'ru' ? 'Каримов Жасур Анварович' : adaptText("Karimov Jasur Anvar o'g'li", lang);
  }
  const adapted = adaptText(rawName, lang);
  if (profile.hasChangedSurname && profile.formerSurname && profile.formerSurname.trim()) {
    const former = adaptText(profile.formerSurname.trim(), lang);
    const parts = adapted.split(/\s+/);
    return `${parts[0]} (${former}) ${parts.slice(1).join(' ')}`.trim();
  }
  return adapted;
}

// Pure content builder shared by HTML A4 Preview, Word (.docx), and PDF (.pdf)
export function computeObyektivkaContent(state) {
  const lang = state.ui.lang;
  const tr = t(lang);
  const d = tr.doc;
  const p = state.profile;

  const displayName = formatPersonDisplayName(p, lang);

  // Current role line under full name
  let currentRoleLine = '';
  if (p.currentOrg || p.currentPosition) {
    const org = adaptText(p.currentOrg, lang);
    const pos = adaptText(p.currentPosition, lang);
    currentRoleLine = [org, pos].filter(Boolean).join(' ');
  } else {
    const currentWork = (p.workItems || []).find((w) => w.isCurrent && w.organizationAndRole);
    if (currentWork) {
      const prefix =
        lang === 'ru'
          ? currentWork.startYear
            ? `С ${currentWork.startYear} г.: `
            : ''
          : lang === 'uz-cyrl'
          ? currentWork.startYear
            ? `${currentWork.startYear} йилдан: `
            : ''
          : currentWork.startYear
          ? `${currentWork.startYear}-yildan: `
          : '';
      currentRoleLine = prefix + adaptText(currentWork.organizationAndRole, lang);
    }
  }

  // Graduated institutions list (supports multiple OTMs + current student)
  const eduLines = (p.educations || [])
    .filter((e) => e.institution && e.institution.trim())
    .map((e) => {
      const inst = adaptText(e.institution.trim(), lang);
      const stType = d.studyTypes[e.studyType] || adaptText(e.studyType, lang);
      if (e.isCurrentStudent) {
        const course = adaptText(e.currentCourse || '3', lang);
        if (lang === 'ru') return `${inst} (${stType}, студент ${course}-курса)`;
        if (lang === 'uz-cyrl') return `${inst} (${stType}, ҳозирда ${course}-босқич талабаси)`;
        return `${inst} (${stType}, hozirda ${course}-bosqich talabasi)`;
      }
      const yr = adaptText(e.gradYear || '', lang);
      if (lang === 'ru') {
        return `${yr ? yr + ' г. ' : ''}${inst} (${stType})`;
      }
      if (lang === 'uz-cyrl') {
        return `${yr ? yr + ' й. ' : ''}${inst} (${stType})`;
      }
      return `${yr ? yr + ' y. ' : ''}${inst} (${stType})`;
    });

  const graduatedText =
    eduLines.length > 0
      ? eduLines.join(', ')
      : lang === 'ru'
      ? 'не указано'
      : adaptText('kiritilmagan', lang);

  const eduLevelText = d.eduLevels[p.educationLevel] || adaptText(p.educationLevel || 'oliy', lang);
  const defaultNo = lang === 'ru' ? 'нет' : lang === 'uz-cyrl' ? 'йўқ' : "yo'q";

  const pairs = [
    { label: d.birthYear, value: formatBirthDateShort(p.birthDate, lang) || '—' },
    { label: d.birthPlace, value: adaptText(p.birthPlace, lang) || '—' },
    { label: d.nationality, value: adaptText(p.nationality, lang) || '—' },
    { label: d.party, value: adaptText(p.partyMembership, lang) || defaultNo },
    { label: d.education, value: eduLevelText },
    { label: d.graduated, value: graduatedText },
    { label: d.specialty, value: adaptText(p.specialty, lang) || defaultNo },
    { label: d.degree, value: adaptText(p.academicDegree, lang) || defaultNo },
    { label: d.title, value: adaptText(p.academicTitle, lang) || defaultNo },
    { label: d.languages, value: adaptText(p.foreignLanguages, lang) || defaultNo }
  ];

  if (p.showMilitaryRank) {
    pairs.push({ label: d.military, value: adaptText(p.militaryRank, lang) || defaultNo });
  }
  pairs.push({ label: d.awards, value: adaptText(p.stateAwards, lang) || defaultNo });

  const deputyPair = {
    label: d.deputy,
    value: adaptText(p.deputyStatus, lang) || defaultNo
  };

  // Work history rows
  const workRows = (p.workItems || [])
    .filter((w) => w.startYear || w.organizationAndRole)
    .map((w) => {
      const s = adaptText(w.startYear || '', lang);
      const e = adaptText(w.endYear || '', lang);
      let period = '';
      if (w.isCurrent) {
        period = s ? `${s} ${d.yearShort} - ${d.presentShort}` : d.presentShort;
      } else if (s && e) {
        period = `${s}-${e} ${d.yearsShort}`;
      } else {
        period = s || e;
      }
      return {
        period,
        role: adaptText(w.organizationAndRole, lang)
      };
    });

  // Relatives heading & rows
  let relativesHeading = '';
  if (lang === 'ru') {
    relativesHeading = `СВЕДЕНИЯ\nо близких родственниках (${displayName})`;
  } else {
    relativesHeading = `${displayName}${d.relativesHeadingSuffix}`;
  }

  const relativeRows = (p.relatives || [])
    .filter((r) => r.fullName || r.relation)
    .map((r) => {
      let workCol = adaptText(r.workAndRole, lang) || '—';
      let addrCol = adaptText(r.address, lang) || '—';

      if (r.isDeceased) {
        const note = adaptText(
          r.deceasedNote ||
            (lang === 'ru' ? 'Скончался(-ась)' : lang === 'uz-cyrl' ? 'Вафот этган' : 'Vafot etgan'),
          lang
        );
        workCol = r.workAndRole ? `${note} (${adaptText(r.workAndRole, lang)})` : note;
        addrCol = '—';
      }

      return {
        relation: localizeRelation(r.relation, lang),
        fullName: adaptText(r.fullName, lang) || '—',
        birth: adaptText(r.birthYearAndPlace, lang) || '—',
        work: workCol,
        address: addrCol
      };
    });

  return {
    docTitle: d.malumotnoma,
    displayName,
    currentRoleLine,
    photoDataUrl: p.photoDataUrl || '',
    photoPlaceholder: d.photoPlaceholder,
    pairs,
    deputyPair,
    workTitle: d.workHistory,
    workRows,
    relativesHeading,
    relCols: [d.relCol1, d.relCol2, d.relCol3, d.relCol4, d.relCol5],
    relativeRows
  };
}

export function renderObyektivkaPreviewHtml(state) {
  const c = computeObyektivkaContent(state);

  const pairsHtml = c.pairs
    .map(
      (item) => `
      <div class="oby-field-block">
        <strong>${escapeHtml(item.label)}</strong>
        <span>${escapeHtml(item.value)}</span>
      </div>
    `
    )
    .join('');

  const workHtml =
    c.workRows.length > 0
      ? c.workRows
          .map(
            (w) => `
          <div class="oby-work-row">
            <div>${escapeHtml(w.period)}</div>
            <div>— ${escapeHtml(w.role)}</div>
          </div>
        `
          )
          .join('')
      : `<div style="font-size: 10.5pt; color: #555;">—</div>`;

  const relRowsHtml =
    c.relativeRows.length > 0
      ? c.relativeRows
          .map(
            (r) => `
          <tr>
            <td>${escapeHtml(r.relation)}</td>
            <td>${escapeHtml(r.fullName)}</td>
            <td>${escapeHtml(r.birth)}</td>
            <td>${escapeHtml(r.work)}</td>
            <td>${escapeHtml(r.address)}</td>
          </tr>
        `
          )
          .join('')
      : `
        <tr>
          <td colspan="5" style="text-align: center; font-weight: 400; color: #666;">—</td>
        </tr>
      `;

  return `
    <!-- Page 1: Ma'lumotnoma & Mehnat faoliyati -->
    <div class="a4-sheet oby-sheet">
      <div class="oby-top-grid">
        <div class="oby-heading-center">
          <div class="oby-doc-label">${escapeHtml(c.docTitle)}</div>
          <div class="oby-fullname">${escapeHtml(c.displayName)}</div>
          ${c.currentRoleLine ? `<div class="oby-current-role">${escapeHtml(c.currentRoleLine)}</div>` : ''}
        </div>
        <div class="oby-photo-frame">
          ${c.photoDataUrl ? `<img src="${c.photoDataUrl}" alt="3x4" />` : `<span>${escapeHtml(c.photoPlaceholder)}</span>`}
        </div>
      </div>

      <div class="oby-pairs-grid">
        ${pairsHtml}
        <div class="oby-field-block oby-field-full">
          <strong>${escapeHtml(c.deputyPair.label)}</strong>
          <span>${escapeHtml(c.deputyPair.value)}</span>
        </div>
      </div>

      <div class="oby-work-title">${escapeHtml(c.workTitle)}</div>
      <div>${workHtml}</div>
    </div>

    <!-- Page 2: Yaqin qarindoshlari jadvali -->
    <div class="a4-sheet oby-sheet">
      <div class="oby-relatives-title">${escapeHtml(c.relativesHeading).replace(/\n/g, '<br/>')}</div>
      <table class="oby-table">
        <thead>
          <tr>
            <th style="width: 14%;">${escapeHtml(c.relCols[0])}</th>
            <th style="width: 22%;">${escapeHtml(c.relCols[1])}</th>
            <th style="width: 20%;">${escapeHtml(c.relCols[2])}</th>
            <th style="width: 23%;">${escapeHtml(c.relCols[3])}</th>
            <th style="width: 21%;">${escapeHtml(c.relCols[4])}</th>
          </tr>
        </thead>
        <tbody>
          ${relRowsHtml}
        </tbody>
      </table>
    </div>
  `;
}

export function renderObyektivkaForm(container, store) {
  const state = store.state;
  const lang = state.ui.lang;
  const p = state.profile;
  const tr = t(lang);

  const step1Done = Boolean(p.fullName && p.birthDate && p.birthPlace);
  const step2Done = Boolean(p.educationLevel && p.educations?.some((e) => e.institution));
  const step3Done = Boolean(p.workItems?.some((w) => w.organizationAndRole));
  const step4Done = Boolean(p.relatives?.some((r) => r.fullName));

  const isOpen = (id) => openWizardSteps.has(id);

  const eduCardsHtml = (p.educations || [])
    .map(
      (edu, idx) => `
      <div class="repeat-card" data-edu-idx="${idx}">
        <div class="repeat-card-head">
          <span class="repeat-card-title">OTM / Ta'lim #${idx + 1}</span>
          ${
            p.educations.length > 1
              ? `<button type="button" class="btn btn-ghost btn-sm" data-remove-edu="${idx}">${icons.trash}</button>`
              : ''
          }
        </div>
        <div class="field-grid">
          <div class="field field-full">
            <label>Ta'lim muassasasi nomi</label>
            <input type="text" class="input" data-edu-field="institution" data-idx="${idx}" placeholder="Toshkent davlat iqtisodiyot universiteti" value="${escapeHtml(edu.institution)}" />
          </div>
          <div class="field">
            <label>Ta'lim shakli</label>
            <select class="select" data-edu-field="studyType" data-idx="${idx}">
              <option value="kunduzgi" ${edu.studyType === 'kunduzgi' ? 'selected' : ''}>${escapeHtml(tr.doc.studyTypes.kunduzgi)}</option>
              <option value="sirtqi" ${edu.studyType === 'sirtqi' ? 'selected' : ''}>${escapeHtml(tr.doc.studyTypes.sirtqi)}</option>
              <option value="kechki" ${edu.studyType === 'kechki' ? 'selected' : ''}>${escapeHtml(tr.doc.studyTypes.kechki)}</option>
              <option value="masofaviy" ${edu.studyType === 'masofaviy' ? 'selected' : ''}>${escapeHtml(tr.doc.studyTypes.masofaviy)}</option>
            </select>
          </div>
          <div class="field">
            <label>${edu.isCurrentStudent ? 'Bosqich (kurs)' : 'Tamomlagan yili'}</label>
            ${
              edu.isCurrentStudent
                ? `<input type="text" class="input" data-edu-field="currentCourse" data-idx="${idx}" placeholder="3" value="${escapeHtml(edu.currentCourse)}" />`
                : `<input type="text" class="input" data-edu-field="gradYear" data-idx="${idx}" placeholder="2020" value="${escapeHtml(edu.gradYear)}" />`
            }
          </div>
          <div class="field field-full">
            <label>Yo'nalish / Mutaxassislik (Resume va Tarjimai hol uchun ham)</label>
            <input type="text" class="input" data-edu-field="facultyOrMajor" data-idx="${idx}" placeholder="Moliya va soliqlar (bakalavr)" value="${escapeHtml(edu.facultyOrMajor)}" />
          </div>
          <div class="field field-full">
            <label class="checkbox-row">
              <input type="checkbox" data-edu-check="isCurrentStudent" data-idx="${idx}" ${edu.isCurrentStudent ? 'checked' : ''} />
              <span>Hozirda talaba (o'qish davom etmoqda)</span>
            </label>
          </div>
        </div>
      </div>
    `
    )
    .join('');

  const workCardsHtml = (p.workItems || [])
    .map(
      (w, idx) => `
      <div class="repeat-card" data-work-idx="${idx}">
        <div class="repeat-card-head">
          <span class="repeat-card-title">Mehnat faoliyati #${idx + 1}</span>
          ${
            p.workItems.length > 1
              ? `<button type="button" class="btn btn-ghost btn-sm" data-remove-work="${idx}">${icons.trash}</button>`
              : ''
          }
        </div>
        <div class="field-grid">
          <div class="field">
            <label>Boshlagan yili</label>
            <input type="text" class="input" data-work-field="startYear" data-idx="${idx}" placeholder="2021" value="${escapeHtml(w.startYear)}" />
          </div>
          <div class="field">
            <label>Tugatgan yili</label>
            <input type="text" class="input" data-work-field="endYear" data-idx="${idx}" placeholder="2024" value="${escapeHtml(w.endYear)}" ${w.isCurrent ? 'disabled' : ''} />
          </div>
          <div class="field field-full">
            <label class="checkbox-row">
              <input type="checkbox" data-work-check="isCurrent" data-idx="${idx}" ${w.isCurrent ? 'checked' : ''} />
              <span>Hozirgi vaqtgacha (h.v.) shu yerda ishlayman</span>
            </label>
          </div>
          <div class="field field-full">
            <label>Tashkilot nomi va lavozim (to'liq)</label>
            <input type="text" class="input" data-work-field="organizationAndRole" data-idx="${idx}" placeholder="«O'zsanoatqurilishbank» ATB bosh mutaxassisi" value="${escapeHtml(w.organizationAndRole)}" />
          </div>
        </div>
      </div>
    `
    )
    .join('');

  const relCardsHtml = (p.relatives || [])
    .map((r, idx) => {
      const relOptions = RELATION_TYPES.map(
        (rt) =>
          `<option value="${escapeHtml(rt.uz)}" ${rt.uz.toLowerCase() === (r.relation || '').toLowerCase() ? 'selected' : ''}>${escapeHtml(
            localizeRelation(rt.uz, lang)
          )}</option>`
      ).join('');

      return `
        <div class="repeat-card" data-rel-idx="${idx}">
          <div class="repeat-card-head">
            <span class="repeat-card-title">${escapeHtml(localizeRelation(r.relation || 'Qarindosh', lang))} #${idx + 1}</span>
            <div class="repeat-card-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-copy-addr="${idx}" title="Oldingi manzilni nusxalash">
                ${icons.copy} <span>Manzilni nusxalash</span>
              </button>
              ${
                p.relatives.length > 1
                  ? `<button type="button" class="btn btn-ghost btn-sm" data-remove-rel="${idx}">${icons.trash}</button>`
                  : ''
              }
            </div>
          </div>
          <div class="field-grid">
            <div class="field">
              <label>Qarindoshligi</label>
              <select class="select" data-rel-field="relation" data-idx="${idx}">
                ${relOptions}
              </select>
            </div>
            <div class="field">
              <label>F.I.Sh. (familiya o'zgargan bo'lsa qavsda)</label>
              <input type="text" class="input" data-rel-field="fullName" data-idx="${idx}" placeholder="Karimov Anvar Sobirovich" value="${escapeHtml(r.fullName)}" />
            </div>
            <div class="field field-full">
              <label>Tug'ilgan yili va joyi</label>
              <input type="text" class="input" data-rel-field="birthYearAndPlace" data-idx="${idx}" placeholder="1968-yil, Toshkent shahri" value="${escapeHtml(r.birthYearAndPlace)}" />
            </div>
            <div class="field field-full">
              <label class="checkbox-row">
                <input type="checkbox" data-rel-check="isDeceased" data-idx="${idx}" ${r.isDeceased ? 'checked' : ''} />
                <span>Vafot etgan (kadrlar standarti bo'yicha rasmiylashtirish)</span>
              </label>
            </div>
            ${
              r.isDeceased
                ? `
              <div class="field field-full">
                <label>Vafot etgan yili va qisqa izoh</label>
                <input type="text" class="input" data-rel-field="deceasedNote" data-idx="${idx}" placeholder="2019-yilda vafot etgan" value="${escapeHtml(r.deceasedNote)}" />
              </div>
              <div class="field field-full">
                <label>So'nggi ish joyi / holati (ixtiyoriy)</label>
                <input type="text" class="input" data-rel-field="workAndRole" data-idx="${idx}" placeholder="nafaqada bo'lgan" value="${escapeHtml(r.workAndRole)}" />
              </div>
            `
                : `
              <div class="field field-full">
                <label>Ish joyi va lavozimi (nafaqada/uy bekasi/talaba bo'lsa ko'rsating)</label>
                <input type="text" class="input" data-rel-field="workAndRole" data-idx="${idx}" placeholder="112-sonli maktab o'qituvchisi" value="${escapeHtml(r.workAndRole)}" />
              </div>
              <div class="field field-full">
                <label>Turar joyi (doimiy yashash manzili)</label>
                <input type="text" class="input" data-rel-field="address" data-idx="${idx}" placeholder="Toshkent shahri, Olmazor tumani..." value="${escapeHtml(r.address)}" />
              </div>
            `
            }
          </div>
        </div>
      `;
    })
    .join('');

  container.innerHTML = `
    <!-- WIZARD STEP 1: PERSONAL & 3x4 PHOTO -->
    <div class="form-section ${isOpen('step1') ? '' : 'collapsed'}" data-wizard="step1">
      <button type="button" class="form-section-header" data-toggle-wizard="step1">
        <span class="section-title-wrap">
          <span class="step-check ${step1Done ? 'done' : ''}">${step1Done ? '✓' : '1'}</span>
          <span>1. Shaxsiy ma'lumotlar va 3x4 rasm</span>
        </span>
        <span class="ctrl-icon">${icons.chevronDown}</span>
      </button>
      <div class="form-section-body">
        <div class="field-grid">
          <div class="field field-full">
            ${renderPhotoFieldHtml(p.photoDataUrl, lang)}
          </div>
          <div class="field field-full">
            <label>Familiyasi, ismi va otasining ismi</label>
            <input type="text" class="input" data-pbind="fullName" placeholder="Karimov Jasur Anvar o'g'li" value="${escapeHtml(p.fullName)}" />
          </div>
          <div class="field field-full">
            <label class="checkbox-row">
              <input type="checkbox" id="changedSurnameCheck" ${p.hasChangedSurname ? 'checked' : ''} />
              <span>Familiyam o'zgargan (qizlik / avvalgi familiyani qavsda ko'rsatish)</span>
            </label>
          </div>
          ${
            p.hasChangedSurname
              ? `
            <div class="field field-full">
              <label>Avvalgi (qizlik) familiyasi</label>
              <input type="text" class="input" data-pbind="formerSurname" placeholder="Aliyeva" value="${escapeHtml(p.formerSurname)}" />
            </div>
          `
              : ''
          }
          <div class="field">
            <label>Tug'ilgan sanasi</label>
            <input type="date" class="input" data-pbind="birthDate" value="${escapeHtml(p.birthDate)}" />
          </div>
          <div class="field">
            <label>Millati</label>
            <input type="text" class="input" data-pbind="nationality" placeholder="o'zbek" value="${escapeHtml(p.nationality)}" />
          </div>
          <div class="field field-full">
            <label>Tug'ilgan joyi (viloyat, shahar/tuman)</label>
            <input type="text" class="input" data-pbind="birthPlace" placeholder="Toshkent shahri, Yunusobod tumani" value="${escapeHtml(p.birthPlace)}" />
          </div>
          <div class="field">
            <label>Hozirgi ish tashkiloti</label>
            <input type="text" class="input" data-pbind="currentOrg" placeholder="«O'zsanoatqurilishbank» ATB" value="${escapeHtml(p.currentOrg)}" />
          </div>
          <div class="field">
            <label>Hozirgi lavozimi (qachondan)</label>
            <input type="text" class="input" data-pbind="currentPosition" placeholder="2021-yildan bosh mutaxassis" value="${escapeHtml(p.currentPosition)}" />
          </div>
          <div class="field field-full">
            <label>Yashash manzilingiz (nusxalash va boshqa hujjatlar uchun)</label>
            <input type="text" class="input" data-pbind="address" placeholder="Toshkent shahri, Yunusobod tumani, 14-mavze..." value="${escapeHtml(p.address)}" />
          </div>
        </div>
      </div>
    </div>

    <!-- WIZARD STEP 2: EDUCATION, TITLES & AWARDS -->
    <div class="form-section ${isOpen('step2') ? '' : 'collapsed'}" data-wizard="step2">
      <button type="button" class="form-section-header" data-toggle-wizard="step2">
        <span class="section-title-wrap">
          <span class="step-check ${step2Done ? 'done' : ''}">${step2Done ? '✓' : '2'}</span>
          <span>2. Ta'lim, OTM va rasmiy unvonlar</span>
        </span>
        <span class="ctrl-icon">${icons.chevronDown}</span>
      </button>
      <div class="form-section-body">
        <div class="field-grid" style="margin-bottom: 14px;">
          <div class="field">
            <label>Ma'lumoti darajasi</label>
            <select class="select" data-pbind="educationLevel">
              <option value="oliy" ${p.educationLevel === 'oliy' ? 'selected' : ''}>${escapeHtml(tr.doc.eduLevels.oliy)}</option>
              <option value="magistr" ${p.educationLevel === 'magistr' ? 'selected' : ''}>${escapeHtml(tr.doc.eduLevels.magistr)}</option>
              <option value="tugallanmagan_oliy" ${p.educationLevel === 'tugallanmagan_oliy' ? 'selected' : ''}>${escapeHtml(tr.doc.eduLevels.tugallanmagan_oliy)}</option>
              <option value="orta_maxsus" ${p.educationLevel === 'orta_maxsus' ? 'selected' : ''}>${escapeHtml(tr.doc.eduLevels.orta_maxsus)}</option>
              <option value="orta" ${p.educationLevel === 'orta' ? 'selected' : ''}>${escapeHtml(tr.doc.eduLevels.orta)}</option>
            </select>
          </div>
          <div class="field">
            <label>Partiyaviyligi</label>
            <input type="text" class="input" data-pbind="partyMembership" placeholder="yo'q (yoki O'zLiDeP a'zosi)" value="${escapeHtml(p.partyMembership)}" />
          </div>
          <div class="field field-full">
            <label>Diplom bo'yicha mutaxassisligi</label>
            <input type="text" class="input" data-pbind="specialty" placeholder="Moliya va moliyaviy texnologiyalar" value="${escapeHtml(p.specialty)}" />
          </div>
        </div>

        ${eduCardsHtml}
        <button type="button" class="btn btn-secondary btn-sm" id="addEduBtn" style="margin-bottom: 14px;">
          ${icons.plus} <span>Yana OTM qo'shish (Magistratura / 2-mutaxassislik)</span>
        </button>

        <div class="field-grid">
          <div class="field">
            <label>Ilmiy darajasi</label>
            <input type="text" class="input" data-pbind="academicDegree" value="${escapeHtml(p.academicDegree)}" />
          </div>
          <div class="field">
            <label>Ilmiy unvoni</label>
            <input type="text" class="input" data-pbind="academicTitle" value="${escapeHtml(p.academicTitle)}" />
          </div>
          <div class="field field-full">
            <label>Qaysi chet tillarini biladi</label>
            <input type="text" class="input" data-pbind="foreignLanguages" placeholder="rus va ingliz tillari" value="${escapeHtml(p.foreignLanguages)}" />
          </div>
          <div class="field field-full">
            <label class="checkbox-row">
              <input type="checkbox" id="showMilitaryCheck" ${p.showMilitaryRank ? 'checked' : ''} />
              <span>Harbiy (maxsus) unvoni bandini qo'shish</span>
            </label>
          </div>
          ${
            p.showMilitaryRank
              ? `
            <div class="field field-full">
              <label>Harbiy (maxsus) unvoni</label>
              <input type="text" class="input" data-pbind="militaryRank" value="${escapeHtml(p.militaryRank)}" />
            </div>
          `
              : ''
          }
          <div class="field field-full">
            <label>Davlat mukofotlari bilan taqdirlanganmi</label>
            <input type="text" class="input" data-pbind="stateAwards" value="${escapeHtml(p.stateAwards)}" />
          </div>
          <div class="field field-full">
            <label>Xalq deputatlari Kengashi deputatimi</label>
            <input type="text" class="input" data-pbind="deputyStatus" value="${escapeHtml(p.deputyStatus)}" />
          </div>
        </div>
      </div>
    </div>

    <!-- WIZARD STEP 3: WORK HISTORY -->
    <div class="form-section ${isOpen('step3') ? '' : 'collapsed'}" data-wizard="step3">
      <button type="button" class="form-section-header" data-toggle-wizard="step3">
        <span class="section-title-wrap">
          <span class="step-check ${step3Done ? 'done' : ''}">${step3Done ? '✓' : '3'}</span>
          <span>3. Mehnat faoliyati (${p.workItems?.length || 0})</span>
        </span>
        <span class="ctrl-icon">${icons.chevronDown}</span>
      </button>
      <div class="form-section-body">
        ${workCardsHtml}
        <button type="button" class="btn btn-secondary btn-sm" id="addWorkBtn">
          ${icons.plus} <span>Ish joyi / o'qish davri qo'shish</span>
        </button>
      </div>
    </div>

    <!-- WIZARD STEP 4: RELATIVES TABLE -->
    <div class="form-section ${isOpen('step4') ? '' : 'collapsed'}" data-wizard="step4">
      <button type="button" class="form-section-header" data-toggle-wizard="step4">
        <span class="section-title-wrap">
          <span class="step-check ${step4Done ? 'done' : ''}">${step4Done ? '✓' : '4'}</span>
          <span>4. Yaqin qarindoshlari jadvali (${p.relatives?.length || 0})</span>
        </span>
        <span class="ctrl-icon">${icons.chevronDown}</span>
      </button>
      <div class="form-section-body">
        ${relCardsHtml}
        <button type="button" class="btn btn-secondary btn-sm" id="addRelBtn">
          ${icons.plus} <span>Qarindosh qo'shish</span>
        </button>
      </div>
    </div>
  `;

  // Bind 3x4 photo field
  bindPhotoFieldEvents(container, store);

  // Accordion Wizard headers
  container.querySelectorAll('[data-toggle-wizard]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.toggleWizard;
      const section = container.querySelector(`[data-wizard="${id}"]`);
      if (openWizardSteps.has(id)) {
        openWizardSteps.delete(id);
        section.classList.add('collapsed');
      } else {
        openWizardSteps.add(id);
        section.classList.remove('collapsed');
      }
    });
  });

  // Simple profile fields
  container.querySelectorAll('[data-pbind]').forEach((el) => {
    const evt = el.tagName === 'SELECT' ? 'change' : 'input';
    el.addEventListener(evt, (e) => {
      const key = el.dataset.pbind;
      store.update((s) => {
        s.profile[key] = e.target.value;
      }, 'preview');
    });
  });

  container.querySelector('#changedSurnameCheck')?.addEventListener('change', (e) => {
    store.update((s) => {
      s.profile.hasChangedSurname = e.target.checked;
    }, 'full');
  });

  container.querySelector('#showMilitaryCheck')?.addEventListener('change', (e) => {
    store.update((s) => {
      s.profile.showMilitaryRank = e.target.checked;
    }, 'full');
  });

  // Education list handlers
  container.querySelectorAll('[data-edu-field]').forEach((el) => {
    const evt = el.tagName === 'SELECT' ? 'change' : 'input';
    el.addEventListener(evt, (e) => {
      const idx = Number(el.dataset.idx);
      const field = el.dataset.eduField;
      store.update((s) => {
        if (s.profile.educations[idx]) s.profile.educations[idx][field] = e.target.value;
      }, 'preview');
    });
  });

  container.querySelectorAll('[data-edu-check]').forEach((el) => {
    el.addEventListener('change', (e) => {
      const idx = Number(el.dataset.idx);
      store.update((s) => {
        if (s.profile.educations[idx]) s.profile.educations[idx].isCurrentStudent = e.target.checked;
      }, 'full');
    });
  });

  container.querySelector('#addEduBtn')?.addEventListener('click', () => {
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

  container.querySelectorAll('[data-remove-edu]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.removeEdu);
      store.update((s) => {
        s.profile.educations.splice(idx, 1);
      }, 'full');
    });
  });

  // Work items handlers
  container.querySelectorAll('[data-work-field]').forEach((el) => {
    el.addEventListener('input', (e) => {
      const idx = Number(el.dataset.idx);
      const field = el.dataset.workField;
      store.update((s) => {
        if (s.profile.workItems[idx]) s.profile.workItems[idx][field] = e.target.value;
      }, 'preview');
    });
  });

  container.querySelectorAll('[data-work-check]').forEach((el) => {
    el.addEventListener('change', (e) => {
      const idx = Number(el.dataset.idx);
      store.update((s) => {
        if (s.profile.workItems[idx]) s.profile.workItems[idx].isCurrent = e.target.checked;
      }, 'full');
    });
  });

  container.querySelector('#addWorkBtn')?.addEventListener('click', () => {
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

  container.querySelectorAll('[data-remove-work]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.removeWork);
      store.update((s) => {
        s.profile.workItems.splice(idx, 1);
      }, 'full');
    });
  });

  // Relatives handlers
  container.querySelectorAll('[data-rel-field]').forEach((el) => {
    const evt = el.tagName === 'SELECT' ? 'change' : 'input';
    el.addEventListener(evt, (e) => {
      const idx = Number(el.dataset.idx);
      const field = el.dataset.relField;
      store.update((s) => {
        if (s.profile.relatives[idx]) s.profile.relatives[idx][field] = e.target.value;
      }, field === 'relation' ? 'full' : 'preview');
    });
  });

  container.querySelectorAll('[data-rel-check]').forEach((el) => {
    el.addEventListener('change', (e) => {
      const idx = Number(el.dataset.idx);
      store.update((s) => {
        if (s.profile.relatives[idx]) s.profile.relatives[idx].isDeceased = e.target.checked;
      }, 'full');
    });
  });

  // 1-Click Copy Address from previous relative (or user's own address)
  container.querySelectorAll('[data-copy-addr]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.copyAddr);
      const rels = store.state.profile.relatives;
      let sourceAddr = '';
      for (let i = idx - 1; i >= 0; i--) {
        if (rels[i] && !rels[i].isDeceased && rels[i].address && rels[i].address.trim()) {
          sourceAddr = rels[i].address.trim();
          break;
        }
      }
      if (!sourceAddr && store.state.profile.address) {
        sourceAddr = store.state.profile.address.trim();
      }
      if (!sourceAddr) {
        showToast('Nusxalash uchun oldingi qarindosh yoki o‘z manzilingizni kiriting');
        return;
      }
      store.update((s) => {
        if (s.profile.relatives[idx]) {
          s.profile.relatives[idx].isDeceased = false;
          s.profile.relatives[idx].address = sourceAddr;
        }
      }, 'full');
      showToast('Manzil nusxalandi');
    });
  });

  container.querySelector('#addRelBtn')?.addEventListener('click', () => {
    store.update((s) => {
      s.profile.relatives.push({
        id: 'rel_' + Date.now(),
        relation: 'Ukasi',
        fullName: '',
        birthYearAndPlace: '',
        workAndRole: '',
        address: '',
        isDeceased: false,
        deceasedNote: ''
      });
    }, 'full');
  });

  container.querySelectorAll('[data-remove-rel]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.removeRel);
      store.update((s) => {
        s.profile.relatives.splice(idx, 1);
      }, 'full');
    });
  });
}
