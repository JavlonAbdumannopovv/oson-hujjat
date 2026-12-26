import { escapeHtml } from '../env.js';
import { t } from '../i18n.js';
import { adaptText, formatOfficialDate } from '../transliterate.js';

export const ARIZA_TEMPLATES = [
  {
    id: 'ishga_kirish',
    names: {
      'uz-latn': 'Ishga kirish',
      'uz-cyrl': 'Ишга кириш',
      ru: 'Приём на работу'
    },
    fields: ['targetPosition', 'startDate']
  },
  {
    id: 'mehnat_tatili',
    names: {
      'uz-latn': "Mehnat ta'tili",
      'uz-cyrl': 'Меҳнат таътили',
      ru: 'Трудовой отпуск'
    },
    fields: ['applicantPosition', 'startDate', 'daysCount']
  },
  {
    id: 'oz_hisobidan_tatil',
    names: {
      'uz-latn': "O'z hisobidan ta'til",
      'uz-cyrl': 'Ўз ҳисобидан таътил',
      ru: 'Отпуск без содержания'
    },
    fields: ['applicantPosition', 'startDate', 'daysCount', 'reason']
  },
  {
    id: 'ishdan_boshash',
    names: {
      'uz-latn': "Ishdan bo'shash",
      'uz-cyrl': 'Ишдан бўшаш',
      ru: 'Увольнение'
    },
    fields: ['applicantPosition', 'startDate']
  },
  {
    id: 'lavozim_ozgartirish',
    names: {
      'uz-latn': "Boshqa ishga o'tkazish",
      'uz-cyrl': 'Бошқа ишга ўтказиш',
      ru: 'Перевод на должность'
    },
    fields: ['applicantPosition', 'targetPosition', 'startDate']
  },
  {
    id: 'moddiy_yordam',
    names: {
      'uz-latn': 'Moddiy yordam',
      'uz-cyrl': 'Моддий ёрдам',
      ru: 'Материальная помощь'
    },
    fields: ['applicantPosition', 'reason']
  },
  {
    id: 'erkin_ariza',
    names: {
      'uz-latn': 'Erkin ariza',
      'uz-cyrl': 'Эркин ариза',
      ru: 'Свободная форма'
    },
    fields: ['applicantPosition', 'customTopicBody']
  }
];

function shortInitialsName(fullName, lang) {
  const clean = adaptText((fullName || '').trim(), lang);
  if (!clean) {
    return lang === 'ru' ? 'И.О. Фамилия' : lang === 'uz-cyrl' ? 'Ф.И.Ш.' : 'F.I.Sh.';
  }
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) {
    const surname = parts[0];
    const firstInitial = parts[1][0] ? `${parts[1][0]}.` : '';
    const patInitial = parts[2] && !/^(o'g'li|qizi|ўғли|қизи)$/i.test(parts[2]) ? `${parts[2][0]}.` : '';
    return `${firstInitial}${patInitial} ${surname}`.trim();
  }
  return clean;
}

function addDanSuffix(nameStr, lang) {
  if (!nameStr) return '';
  if (lang === 'ru') return `от ${nameStr}`;
  if (lang === 'uz-cyrl') {
    return /дан$/i.test(nameStr) ? nameStr : `${nameStr}дан`;
  }
  return /dan$/i.test(nameStr) ? nameStr : `${nameStr}dan`;
}

// Pure content builder shared by HTML A4 Preview, Word (.docx), and PDF (.pdf)
export function computeArizaContent(state) {
  const lang = state.ui.lang;
  const tr = t(lang);
  const a = state.ariza;
  const p = state.profile;

  const fullName = adaptText(p.fullName || (lang === 'ru' ? 'Каримов Жасур Анварович' : 'Karimov Jasur Anvar o‘g‘li'), lang);
  const toDefault = adaptText(
    a.orgAndLeader ||
      (lang === 'ru'
        ? 'Директору ООО «Ташкент Техно» А.А. Алиеву'
        : '«Toshkent Texno» MChJ direktori A.A. Aliyevga'),
    lang
  );

  const posRaw = a.applicantPosition || p.currentPosition || '';
  const posText = adaptText(posRaw, lang);
  const targetPos = adaptText(
    a.targetPosition || (lang === 'ru' ? 'ведущего специалиста' : 'yetakchi mutaxassis'),
    lang
  );
  const startFormatted = formatOfficialDate(a.startDate, lang) || (lang === 'ru' ? '___ ______ 2026 г.' : '2026-yil __-______');
  const docDateFormatted = formatOfficialDate(a.docDate, lang);
  const days = adaptText(a.daysCount || '14', lang);
  const reason = adaptText(
    a.reason || (lang === 'ru' ? 'по семейным обстоятельствам' : 'oilaviy sharoitim munosabati bilan'),
    lang
  );

  let autoFrom = '';
  if (a.templateId === 'ishga_kirish') {
    const addr = adaptText(p.address || '', lang);
    if (lang === 'ru') {
      autoFrom = addr ? `от ${fullName}, проживающего(-ей) по адресу: ${addr}` : `от ${fullName}`;
    } else if (lang === 'uz-cyrl') {
      autoFrom = addr ? `${addr}да яшовчи фуқаро ${addDanSuffix(fullName, lang)}` : `Фуқаро ${addDanSuffix(fullName, lang)}`;
    } else {
      autoFrom = addr ? `${addr}da yashovchi fuqaro ${addDanSuffix(fullName, lang)}` : `Fuqaro ${addDanSuffix(fullName, lang)}`;
    }
  } else {
    if (lang === 'ru') {
      autoFrom = posText ? `от ${posText} ${fullName}` : `от ${fullName}`;
    } else {
      autoFrom = posText ? `${posText} ${addDanSuffix(fullName, lang)}` : addDanSuffix(fullName, lang);
    }
  }

  let autoBody = '';
  switch (a.templateId) {
    case 'ishga_kirish':
      if (lang === 'ru') {
        autoBody = `Прошу Вас принять меня на работу на должность ${targetPos} с ${startFormatted}.`;
      } else if (lang === 'uz-cyrl') {
        autoBody = `Мени ${startFormatted}дан ${targetPos} лавозимига ишга қабул қилишингизни сўрайман.`;
      } else {
        autoBody = `Meni ${startFormatted}dan ${targetPos} lavozimiga ishga qabul qilishingizni so'rayman.`;
      }
      break;

    case 'mehnat_tatili':
      if (lang === 'ru') {
        autoBody = `Прошу Вас предоставить мне очередной ежегодный оплачиваемый трудовой отпуск сроком на ${days} календарных дней с ${startFormatted}.`;
      } else if (lang === 'uz-cyrl') {
        autoBody = `Менга ${startFormatted}дан бошлаб ${days} календарь кундан иборат навбатдаги йиллик меҳнат таътили беришингизни сўрайман.`;
      } else {
        autoBody = `Menga ${startFormatted}dan boshlab ${days} kalendar kundan iborat navbatdagi yillik mehnat ta'tili berishingizni so'rayman.`;
      }
      break;

    case 'oz_hisobidan_tatil':
      if (lang === 'ru') {
        autoBody = `В связи с ${reason} прошу Вас предоставить мне отпуск без сохранения заработной платы сроком на ${days} календарных дней с ${startFormatted}.`;
      } else if (lang === 'uz-cyrl') {
        autoBody = `${reason.charAt(0).toUpperCase() + reason.slice(1)} менга ${startFormatted}дан бошлаб ${days} кун муддатга иш ҳақи сақланмаган ҳолда меҳнат таътили беришингизни сўрайман.`;
      } else {
        autoBody = `${reason.charAt(0).toUpperCase() + reason.slice(1)} menga ${startFormatted}dan boshlab ${days} kun muddatga ish haqi saqlanmagan holda mehnat ta'tili berishingizni so'rayman.`;
      }
      break;

    case 'ishdan_boshash':
      if (lang === 'ru') {
        autoBody = `Прошу Вас прекратить со мной трудовой договор по собственному желанию с ${startFormatted}.`;
      } else if (lang === 'uz-cyrl') {
        autoBody = `Ўз хоҳишимга кўра мен билан тузилган меҳнат шартномасини ${startFormatted}дан бекор қилишингизни сўрайман.`;
      } else {
        autoBody = `O'z xohishimga ko'ra men bilan tuzilgan mehnat shartnomasini ${startFormatted}dan bekor qilishingizni so'rayman.`;
      }
      break;

    case 'lavozim_ozgartirish':
      if (lang === 'ru') {
        autoBody = `Прошу Вас перевести меня на должность ${targetPos} с ${startFormatted}.`;
      } else if (lang === 'uz-cyrl') {
        autoBody = `Мени ${startFormatted}дан ${targetPos} лавозимига ўтказишингизни сўрайман.`;
      } else {
        autoBody = `Meni ${startFormatted}dan ${targetPos} lavozimiga o'tkazishingizni so'rayman.`;
      }
      break;

    case 'moddiy_yordam':
      if (lang === 'ru') {
        autoBody = `В связи с ${reason} прошу Вас оказать мне единовременную материальную помощь.`;
      } else if (lang === 'uz-cyrl') {
        autoBody = `${reason.charAt(0).toUpperCase() + reason.slice(1)} менга бир марталик моддий ёрдам ажратишингизни сўрайман.`;
      } else {
        autoBody = `${reason.charAt(0).toUpperCase() + reason.slice(1)} menga bir martalik moddiy yordam ajratishingizni so'rayman.`;
      }
      break;

    case 'erkin_ariza':
    default:
      autoBody = adaptText(
        a.customTopicBody ||
          (lang === 'ru'
            ? 'Прошу Вас рассмотреть моё обращение по следующему вопросу...'
            : "Sizdan quyidagi masalada amaliy yordam berishingizni so'rayman..."),
        lang
      );
      break;
  }

  const toText = a.useCustomHeader && a.customToText.trim() ? adaptText(a.customToText, lang) : toDefault;
  const fromText = a.useCustomHeader && a.customFromText.trim() ? adaptText(a.customFromText, lang) : autoFrom;
  const bodyText = a.useCustomBody && a.customBodyText.trim() ? adaptText(a.customBodyText, lang) : autoBody;

  return {
    title: tr.doc.arizaTitle,
    toText,
    fromText,
    autoTo: toDefault,
    autoFrom,
    bodyText,
    autoBody,
    dateText: docDateFormatted,
    signName: shortInitialsName(p.fullName, lang)
  };
}

export function renderArizaPreviewHtml(state) {
  const c = computeArizaContent(state);
  return `
    <div class="a4-sheet">
      <div class="ariza-header-wrap">
        <div class="ariza-addressee-box">
          <div>${escapeHtml(c.toText)}</div>
          <div style="margin-top: 6px;">${escapeHtml(c.fromText)}</div>
        </div>
      </div>
      <div class="ariza-title">${escapeHtml(c.title)}</div>
      <div class="ariza-body">${escapeHtml(c.bodyText)}</div>
      <div class="ariza-footer">
        <div>${escapeHtml(c.dateText)}</div>
        <div>__________________ &nbsp; ${escapeHtml(c.signName)}</div>
      </div>
    </div>
  `;
}

export function renderArizaForm(container, store) {
  const state = store.state;
  const lang = state.ui.lang;
  const a = state.ariza;
  const p = state.profile;
  const tpl = ARIZA_TEMPLATES.find((item) => item.id === a.templateId) || ARIZA_TEMPLATES[0];
  const computed = computeArizaContent(state);

  const L =
    lang === 'ru'
      ? {
          tplLabel: 'Выберите шаблон заявления',
          mainSection: '1. Основные реквизиты (30 секунд)',
          toLabel: 'Кому (организация, должность и Ф.И.О. руководителя)',
          toPh: 'Директору ООО «Ташкент Техно» А.А. Алиеву',
          nameLabel: 'Ваше Ф.И.О.',
          namePh: 'Каримов Жасур Анварович',
          posLabel: 'Ваша текущая должность (отдел)',
          posPh: 'Главный специалист отдела финансов',
          addrLabel: 'Ваш адрес проживания (для приёма на работу)',
          targetPosLabel: 'На какую должность / в какой отдел',
          targetPosPh: 'Ведущий специалист',
          startDateLabel: 'Дата начала (с какого числа)',
          daysLabel: 'Количество дней отпуска',
          reasonLabel: 'Причина / основание',
          reasonPh: 'по семейным обстоятельствам',
          freeBodyLabel: 'Текст заявления',
          docDateLabel: 'Дата подписания заявления',
          fineTuneSection: '2. Точная правка шапки и текста (по желанию)',
          customHeaderToggle: 'Редактировать шапку «Кому / От кого» вручную (падежи)',
          customBodyToggle: 'Редактировать итоговый текст заявления вручную',
          resetAuto: 'Вернуть авто-текст'
        }
      : lang === 'uz-cyrl'
      ? {
          tplLabel: 'Ариза шаблонини танланг',
          mainSection: '1. Асосий маълумотлар (30 сонияда)',
          toLabel: 'Кимга (ташкилот номи, раҳбар лавозими ва Ф.И.Ш.)',
          toPh: '«Тошкент Техно» МЧЖ директори А.А. Алиевга',
          nameLabel: 'Сизнинг Ф.И.Ш.',
          namePh: 'Каримов Жасур Анвар ўғли',
          posLabel: 'Жорий лавозимингиз ва бўлим',
          posPh: 'Молия бўлими бош мутахассиси',
          addrLabel: 'Яшаш манзилингиз (ишга кириш аризаси учун)',
          targetPosLabel: 'Қайси лавозимга (бўлимга)',
          targetPosPh: 'етакчи мутахассис',
          startDateLabel: 'Сана (қайси кундан бошлаб)',
          daysLabel: 'Таътил кунлари сони',
          reasonLabel: 'Сабаби',
          reasonPh: 'оилавий шароитим муносабати билан',
          freeBodyLabel: 'Аризанинг асосий матни',
          docDateLabel: 'Ариза ёзилган сана',
          fineTuneSection: '2. Шапка ва матнни қўлда таҳрирлаш (ихтиёрий)',
          customHeaderToggle: '«Кимга / Кимдан» қисмини қўлда мослаш (келишик қўшимчалари)',
          customBodyToggle: 'Ариза матнини қўлда эркин таҳрирлаш',
          resetAuto: 'Автоматик матнга қайтариш'
        }
      : {
          tplLabel: 'Ariza shablonini tanlang',
          mainSection: "1. Asosiy ma'lumotlar (30 soniyada)",
          toLabel: 'Kimga (tashkilot nomi, rahbar lavozimi va F.I.Sh.)',
          toPh: '«Toshkent Texno» MChJ direktori A.A. Aliyevga',
          nameLabel: 'Sizning F.I.Sh.',
          namePh: "Karimov Jasur Anvar o'g'li",
          posLabel: "Joriy lavozimingiz va bo'lim",
          posPh: "Moliya bo'limi bosh mutaxassisi",
          addrLabel: 'Yashash manzilingiz (ishga kirish arizasi uchun)',
          targetPosLabel: "Qaysi lavozimga (bo'limga)",
          targetPosPh: 'yetakchi mutaxassis',
          startDateLabel: 'Sana (qaysi kundan boshlab)',
          daysLabel: "Ta'til kunlari soni",
          reasonLabel: 'Sababi',
          reasonPh: 'oilaviy sharoitim munosabati bilan',
          freeBodyLabel: 'Arizaning asosiy matni',
          docDateLabel: 'Ariza yozilgan sana',
          fineTuneSection: "2. Shapka va matnni qo'lda tahrirlash (ixtiyoriy)",
          customHeaderToggle: "«Kimga / Kimdan» qismini qo'lda moslash (kelishik qo'shimchalari)",
          customBodyToggle: "Ariza matnini qo'lda erkin tahrirlash",
          resetAuto: 'Avtomatik matnga qaytarish'
        };

  const pillsHtml = ARIZA_TEMPLATES.map(
    (item) => `
      <button type="button" class="tpl-pill ${item.id === a.templateId ? 'active' : ''}" data-tpl="${item.id}">
        ${escapeHtml(item.names[lang] || item.names['uz-latn'])}
      </button>
    `
  ).join('');

  const needField = (f) => tpl.fields.includes(f);

  container.innerHTML = `
    <div style="margin-bottom: 6px; font-size: 12px; font-weight: 600; color: var(--fg-muted);">${escapeHtml(L.tplLabel)}</div>
    <div class="template-pills">${pillsHtml}</div>

    <div class="form-section">
      <div class="form-section-header">
        <span class="section-title-wrap">
          <span class="step-check ${p.fullName && a.orgAndLeader ? 'done' : ''}">${p.fullName && a.orgAndLeader ? '✓' : '1'}</span>
          <span>${escapeHtml(L.mainSection)}</span>
        </span>
      </div>
      <div class="form-section-body">
        <div class="field-grid">
          <div class="field field-full">
            <label>${escapeHtml(L.toLabel)}</label>
            <input type="text" class="input" data-bind="ariza.orgAndLeader" placeholder="${escapeHtml(L.toPh)}" value="${escapeHtml(a.orgAndLeader)}" />
          </div>

          <div class="field field-full">
            <label>${escapeHtml(L.nameLabel)}</label>
            <input type="text" class="input" data-bind="profile.fullName" placeholder="${escapeHtml(L.namePh)}" value="${escapeHtml(p.fullName)}" />
          </div>

          ${
            a.templateId === 'ishga_kirish'
              ? `
            <div class="field field-full">
              <label>${escapeHtml(L.addrLabel)}</label>
              <input type="text" class="input" data-bind="profile.address" placeholder="Toshkent shahri, Yunusobod tumani..." value="${escapeHtml(p.address)}" />
            </div>
          `
              : ''
          }

          ${
            needField('applicantPosition')
              ? `
            <div class="field field-full">
              <label>${escapeHtml(L.posLabel)}</label>
              <input type="text" class="input" data-bind="ariza.applicantPosition" placeholder="${escapeHtml(L.posPh)}" value="${escapeHtml(a.applicantPosition || p.currentPosition)}" />
            </div>
          `
              : ''
          }

          ${
            needField('targetPosition')
              ? `
            <div class="field field-full">
              <label>${escapeHtml(L.targetPosLabel)}</label>
              <input type="text" class="input" data-bind="ariza.targetPosition" placeholder="${escapeHtml(L.targetPosPh)}" value="${escapeHtml(a.targetPosition)}" />
            </div>
          `
              : ''
          }

          ${
            needField('startDate')
              ? `
            <div class="field">
              <label>${escapeHtml(L.startDateLabel)}</label>
              <input type="date" class="input" data-bind="ariza.startDate" value="${escapeHtml(a.startDate)}" />
            </div>
          `
              : ''
          }

          ${
            needField('daysCount')
              ? `
            <div class="field">
              <label>${escapeHtml(L.daysLabel)}</label>
              <input type="number" min="1" max="365" class="input" data-bind="ariza.daysCount" value="${escapeHtml(a.daysCount)}" />
            </div>
          `
              : ''
          }

          ${
            needField('reason')
              ? `
            <div class="field field-full">
              <label>${escapeHtml(L.reasonLabel)}</label>
              <input type="text" class="input" data-bind="ariza.reason" placeholder="${escapeHtml(L.reasonPh)}" value="${escapeHtml(a.reason)}" />
            </div>
          `
              : ''
          }

          ${
            needField('customTopicBody')
              ? `
            <div class="field field-full">
              <label>${escapeHtml(L.freeBodyLabel)}</label>
              <textarea class="textarea" rows="4" data-bind="ariza.customTopicBody">${escapeHtml(a.customTopicBody)}</textarea>
            </div>
          `
              : ''
          }

          <div class="field">
            <label>${escapeHtml(L.docDateLabel)}</label>
            <input type="date" class="input" data-bind="ariza.docDate" value="${escapeHtml(a.docDate)}" />
          </div>
        </div>
      </div>
    </div>

    <div class="form-section">
      <div class="form-section-header">
        <span class="section-title-wrap">
          <span class="step-check">2</span>
          <span>${escapeHtml(L.fineTuneSection)}</span>
        </span>
      </div>
      <div class="form-section-body">
        <div style="display: flex; flex-direction: column; gap: 12px;">
          <label class="checkbox-row">
            <input type="checkbox" id="toggleCustomHeader" ${a.useCustomHeader ? 'checked' : ''} />
            <span>${escapeHtml(L.customHeaderToggle)}</span>
          </label>

          ${
            a.useCustomHeader
              ? `
            <div class="field-grid">
              <div class="field field-full">
                <label>Kimga / Кому</label>
                <textarea class="textarea" style="min-height: 60px;" data-bind="ariza.customToText">${escapeHtml(a.customToText || computed.autoTo)}</textarea>
              </div>
              <div class="field field-full">
                <label>Kimdan / От кого</label>
                <textarea class="textarea" style="min-height: 60px;" data-bind="ariza.customFromText">${escapeHtml(a.customFromText || computed.autoFrom)}</textarea>
              </div>
            </div>
          `
              : ''
          }

          <label class="checkbox-row">
            <input type="checkbox" id="toggleCustomBody" ${a.useCustomBody ? 'checked' : ''} />
            <span>${escapeHtml(L.customBodyToggle)}</span>
          </label>

          ${
            a.useCustomBody
              ? `
            <div class="field">
              <div style="display: flex; justify-content: flex-end;">
                <button type="button" class="btn btn-ghost btn-sm" id="resetArizaBodyBtn">${escapeHtml(L.resetAuto)}</button>
              </div>
              <textarea class="textarea" rows="5" data-bind="ariza.customBodyText">${escapeHtml(a.customBodyText || computed.autoBody)}</textarea>
            </div>
          `
              : ''
          }
        </div>
      </div>
    </div>
  `;

  // Template pills click
  container.querySelectorAll('[data-tpl]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.update((s) => {
        s.ariza.templateId = btn.dataset.tpl;
        s.ariza.useCustomBody = false;
      }, 'full');
    });
  });

  // Two-way input bindings without re-rendering form focus
  container.querySelectorAll('[data-bind]').forEach((input) => {
    input.addEventListener('input', (e) => {
      const [scope, key] = input.dataset.bind.split('.');
      store.update((s) => {
        s[scope][key] = e.target.value;
        if (scope === 'ariza' && key === 'applicantPosition' && !s.profile.currentPosition) {
          s.profile.currentPosition = e.target.value;
        }
      }, 'preview');
    });
  });

  container.querySelector('#toggleCustomHeader')?.addEventListener('change', (e) => {
    const checked = e.target.checked;
    const latest = computeArizaContent(store.state);
    store.update((s) => {
      s.ariza.useCustomHeader = checked;
      if (checked) {
        if (!s.ariza.customToText) s.ariza.customToText = latest.autoTo;
        if (!s.ariza.customFromText) s.ariza.customFromText = latest.autoFrom;
      }
    }, 'full');
  });

  container.querySelector('#toggleCustomBody')?.addEventListener('change', (e) => {
    const checked = e.target.checked;
    const latest = computeArizaContent(store.state);
    store.update((s) => {
      s.ariza.useCustomBody = checked;
      if (checked && !s.ariza.customBodyText) {
        s.ariza.customBodyText = latest.autoBody;
      }
    }, 'full');
  });

  container.querySelector('#resetArizaBodyBtn')?.addEventListener('click', () => {
    store.update((s) => {
      s.ariza.customBodyText = '';
      s.ariza.useCustomBody = false;
    }, 'full');
  });
}
