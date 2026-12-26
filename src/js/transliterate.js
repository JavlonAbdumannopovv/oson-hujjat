// Smart Uzbek Latin <-> Cyrillic Transliterator + Official Date Formatter
// Handles all 6 apostrophe variants, word-initial E/Ye, tutuq belgisi (ъ), and official dictionary exceptions.

const APOSTROPHE_REGEX = /['‘’`ʻʼ´ʹ]/g;

const LAT_TO_CYR_EXCEPTIONS = {
  ishoq: 'исҳоқ',
  ishoqov: 'исҳоқов',
  ishoqova: 'исҳоқова',
  "is'hoq": 'исҳоқ',
  "is'hoqov": 'исҳоқов',
  "is'hoqova": 'исҳоқова',
  yanvar: 'январь',
  fevral: 'февраль',
  aprel: 'апрель',
  iyun: 'июнь',
  iyul: 'июль',
  sentabr: 'сентябрь',
  sentyabr: 'сентябрь',
  oktabr: 'октябрь',
  oktyabr: 'октябрь',
  noyabr: 'ноябрь',
  dekabr: 'декабрь',
  obyekt: 'объект',
  "ob'ekt": 'объект',
  "ob'yekt": 'объект',
  subyekt: 'субъект',
  "sub'ekt": 'субъект',
  "sub'yekt": 'субъект',
  byudjet: 'бюджет',
  budjet: 'бюджет',
  fakultet: 'факультет',
  kompyuter: 'компьютер',
  rejissyor: 'режиссёр',
  प्याज: ''
};
delete LAT_TO_CYR_EXCEPTIONS['प्याज'];

const CYR_TO_LAT_EXCEPTIONS = {
  сентябрь: 'sentabr',
  октябрь: 'oktabr',
  ноябрь: 'noyabr',
  декабрь: 'dekabr',
  январь: 'yanvar',
  февраль: 'fevral',
  апрель: 'aprel',
  июнь: 'iyun',
  июль: 'iyul',
  объект: 'obyekt',
  субъект: 'subyekt',
  бюджет: 'byudjet',
  факультет: 'fakultet',
  компьютер: 'kompyuter'
};

export function normalizeApostrophes(text) {
  if (!text) return '';
  return String(text).replace(APOSTROPHE_REGEX, "'");
}

function matchCase(source, target) {
  if (!source || !target) return target;
  if (source === source.toUpperCase() && source !== source.toLowerCase()) {
    return target.toUpperCase();
  }
  const first = source[0];
  if (first === first.toUpperCase() && first !== first.toLowerCase()) {
    return target[0].toUpperCase() + target.slice(1);
  }
  return target;
}

const LAT_VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);

function transliterateWordLatToCyr(rawWord) {
  const norm = normalizeApostrophes(rawWord);
  const lower = norm.toLowerCase();

  // Check exact exception or stem prefix (e.g. sentabrda -> сентябрда, fakulteti -> факультети)
  if (LAT_TO_CYR_EXCEPTIONS[lower]) {
    return matchCase(norm, LAT_TO_CYR_EXCEPTIONS[lower]);
  }
  for (const [key, val] of Object.entries(LAT_TO_CYR_EXCEPTIONS)) {
    if (key.length >= 5 && lower.startsWith(key)) {
      const rest = norm.slice(key.length);
      const baseCyr = val.endsWith('ь') && rest.length > 0 && !/^[аеёиоуўэюяaeiou]/i.test(rest)
        ? val.slice(0, -1)
        : val;
      return matchCase(norm.slice(0, key.length), baseCyr) + transliterateWordLatToCyr(rest);
    }
  }

  let out = '';
  const len = norm.length;
  let i = 0;

  while (i < len) {
    const ch = norm[i];
    const next = norm[i + 1] || '';
    const pair = (ch + next).toLowerCase();
    const isUpper = ch === ch.toUpperCase() && ch !== ch.toLowerCase();
    const nextIsUpper = next && next === next.toUpperCase() && next !== next.toLowerCase();
    const allCapsContext = isUpper && (nextIsUpper || len === 2);

    // o' and g'
    if (pair === "o'") {
      out += isUpper ? 'Ў' : 'ў';
      i += 2;
      continue;
    }
    if (pair === "g'") {
      out += isUpper ? 'Ғ' : 'ғ';
      i += 2;
      continue;
    }
    // sh, ch
    if (pair === 'sh') {
      // Avoid sh across s'h
      out += isUpper ? 'Ш' : 'ш';
      i += 2;
      continue;
    }
    if (pair === 'ch') {
      out += isUpper ? 'Ч' : 'ч';
      i += 2;
      continue;
    }
    // yo', yo, yu, ya, ye
    if (pair === 'yo' && norm[i + 2] !== "'") {
      out += isUpper ? 'Ё' : 'ё';
      i += 2;
      continue;
    }
    if (pair === 'yu') {
      out += isUpper ? 'Ю' : 'ю';
      i += 2;
      continue;
    }
    if (pair === 'ya') {
      out += isUpper ? 'Я' : 'я';
      i += 2;
      continue;
    }
    if (pair === 'ye') {
      out += isUpper ? 'Е' : 'е';
      i += 2;
      continue;
    }
    if (pair === 'ts') {
      out += isUpper ? 'Ц' : 'ц';
      i += 2;
      continue;
    }
    if (pair === "s'h") {
      out += isUpper ? 'С' : 'с';
      i += 2;
      continue;
    }

    // Apostrophe as tutuq belgisi (ъ): ma'lumot, ta'lim, e'lon, mas'ul
    if (ch === "'") {
      if (i > 0 && i < len - 1) {
        const prevChar = norm[i - 1];
        const prevUpper = prevChar === prevChar.toUpperCase() && prevChar !== prevChar.toLowerCase();
        out += prevUpper && nextIsUpper ? 'Ъ' : 'ъ';
      }
      i += 1;
      continue;
    }

    const low = ch.toLowerCase();
    let mapped = ch;
    if (low === 'e') {
      // Word-initial or after apostrophe/vowel -> Э, otherwise Е
      const prevLow = i > 0 ? norm[i - 1].toLowerCase() : '';
      const useE = i === 0 || prevLow === "'" || LAT_VOWELS.has(prevLow);
      mapped = useE ? 'э' : 'е';
    } else {
      const singleMap = {
        a: 'а', b: 'б', d: 'д', f: 'ф', g: 'г', h: 'ҳ', i: 'и',
        j: 'ж', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п',
        q: 'қ', r: 'р', s: 'с', t: 'т', u: 'у', v: 'в', x: 'х',
        y: 'й', z: 'з', c: 'ц', w: 'в'
      };
      if (singleMap[low]) mapped = singleMap[low];
    }

    if (isUpper && mapped !== ch) {
      mapped = allCapsContext ? mapped.toUpperCase() : mapped[0].toUpperCase() + mapped.slice(1);
    }
    out += mapped;
    i += 1;
  }

  return out;
}

export function latinToCyrillic(text) {
  if (!text) return '';
  const norm = normalizeApostrophes(text)
    .replace(/\bh\.v\./gi, (m) => (m[0] === 'H' ? 'Ҳ.в.' : 'ҳ.в.'))
    .replace(/\byy\./gi, (m) => (m[0] === 'Y' ? 'Йй.' : 'йй.'))
    .replace(/(\d{4})-yil\b/gi, '$1 йил');

  return norm.replace(/[A-Za-z'‘’`ʻʼ´ʹ]+/g, (word) => {
    if (word === "'") return word;
    return transliterateWordLatToCyr(word);
  });
}

const CYR_VOWELS = new Set(['а', 'е', 'ё', 'и', 'о', 'у', 'ў', 'э', 'ю', 'я']);

export function cyrillicToLatin(text) {
  if (!text) return '';
  const replacedAbbr = String(text)
    .replace(/ҳ\.в\./gi, (m) => (m[0] === 'Ҳ' ? 'H.v.' : 'h.v.'))
    .replace(/йй\./gi, (m) => (m[0] === 'Й' ? 'Yy.' : 'yy.'));

  return replacedAbbr.replace(/[А-Яа-яЁёЎўҚқҒғҲҳ]+/g, (word) => {
    const lowWord = word.toLowerCase();
    if (CYR_TO_LAT_EXCEPTIONS[lowWord]) {
      return matchCase(word, CYR_TO_LAT_EXCEPTIONS[lowWord]);
    }

    let out = '';
    for (let i = 0; i < word.length; i++) {
      const ch = word[i];
      const low = ch.toLowerCase();
      const isUpper = ch === ch.toUpperCase() && ch !== ch.toLowerCase();
      const nextCh = word[i + 1] || '';
      const nextUpper = nextCh && nextCh === nextCh.toUpperCase() && nextCh !== nextCh.toLowerCase();
      const prevLow = i > 0 ? word[i - 1].toLowerCase() : '';

      let mapped = ch;
      if (low === 'е') {
        const useYe = i === 0 || CYR_VOWELS.has(prevLow) || prevLow === 'ъ' || prevLow === 'ь';
        mapped = useYe ? 'ye' : 'e';
      } else if (low === 'ц') {
        mapped = i === 0 || !CYR_VOWELS.has(prevLow) ? 's' : 'ts';
      } else if (low === 'ъ') {
        mapped = "'";
      } else if (low === 'ь') {
        mapped = '';
      } else {
        const map = {
          а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ё: 'yo', ж: 'j', з: 'z',
          и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p',
          р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ч: 'ch', ш: 'sh',
          щ: 'sh', ы: 'i', э: 'e', ю: 'yu', я: 'ya', ў: "o'", қ: 'q', ғ: "g'", ҳ: 'h'
        };
        if (map[low] !== undefined) mapped = map[low];
      }

      if (isUpper && mapped.length > 0) {
        mapped = nextUpper || word.length === 1
          ? mapped.toUpperCase()
          : mapped[0].toUpperCase() + mapped.slice(1);
      }
      out += mapped;
    }
    return out;
  });
}

export function detectScript(text) {
  if (!text) return 'latn';
  const cyrCount = (String(text).match(/[А-Яа-яЁёЎўҚқҒғҲҳ]/g) || []).length;
  const latCount = (String(text).match(/[A-Za-z]/g) || []).length;
  return cyrCount > latCount ? 'cyrl' : 'latn';
}

// Formats user-entered Uzbek text to match current UI language script (uz-latn vs uz-cyrl)
// Note: Does not alter emails, handles, or URLs.
export function adaptText(text, lang) {
  if (!text) return '';
  const str = String(text);
  if (/^(@|https?:\/\/|\S+@\S+\.\S+)/i.test(str.trim())) {
    return str;
  }
  if (lang === 'uz-cyrl') {
    return latinToCyrillic(str);
  }
  if (lang === 'uz-latn') {
    // If user typed in Cyrillic while viewing Latin, convert smoothly
    if (/[А-Яа-яЁёЎўҚқҒғҲҳ]/.test(str)) {
      return cyrillicToLatin(str);
    }
    return str;
  }
  return str;
}

const MONTHS = {
  'uz-latn': ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'],
  'uz-cyrl': ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'],
  ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']
};

export function formatOfficialDate(isoOrStr, lang = 'uz-latn') {
  if (!isoOrStr) return '';
  const match = String(isoOrStr).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return adaptText(isoOrStr, lang);
  const year = match[1];
  const monthIdx = parseInt(match[2], 10) - 1;
  const day = parseInt(match[3], 10);
  const mList = MONTHS[lang] || MONTHS['uz-latn'];
  const monthName = mList[monthIdx] || '';

  if (lang === 'ru') {
    return `${day} ${monthName} ${year} г.`;
  }
  if (lang === 'uz-cyrl') {
    return `${year} йил ${day} ${monthName}`;
  }
  return `${year}-yil ${day}-${monthName}`;
}

export function formatBirthDateShort(isoOrStr, lang = 'uz-latn') {
  if (!isoOrStr) return '';
  const match = String(isoOrStr).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return adaptText(isoOrStr, lang);
  return `${match[3]}.${match[2]}.${match[1]}`;
}

// Recursively converts profile/ariza/tarjimaiHol/resume strings between Latin and Cyrillic
const SKIP_KEYS = new Set([
  'id', 'templateId', 'photoDataUrl', 'email', 'telegram', 'phone',
  'birthDate', 'startDate', 'endDate', 'docDate', 'lang', 'activeDoc', 'educationLevel', 'studyType'
]);

export function convertObjectScript(obj, targetScript = 'cyrl') {
  if (!obj || typeof obj !== 'object') return;
  const fn = targetScript === 'cyrl' ? latinToCyrillic : cyrillicToLatin;

  for (const key of Object.keys(obj)) {
    if (SKIP_KEYS.has(key)) continue;
    const val = obj[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      obj[key] = fn(val);
    } else if (Array.isArray(val)) {
      val.forEach((item) => convertObjectScript(item, targetScript));
    } else if (val && typeof val === 'object') {
      convertObjectScript(val, targetScript);
    }
  }
}
