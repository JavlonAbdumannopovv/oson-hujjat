import { todayISO } from './env.js';

const STORAGE_KEY = 'oson_hujjat_data_v1';
const MODE_KEY = 'oson_hujjat_privacy_mode'; // 'personal' | 'shared'
const THEME_KEY = 'oson_hujjat_theme';

export function createEmptyState() {
  return {
    ui: {
      activeDoc: null, // null (Home) | 'ariza' | 'obyektivka' | 'tarjimai_hol' | 'resume'
      lang: 'uz-latn', // 'uz-latn' | 'uz-cyrl' | 'ru'
      zoom: 0.85
    },
    profile: {
      fullName: '',
      hasChangedSurname: false,
      formerSurname: '',
      photoDataUrl: '', // 3:4 compressed ~40-60KB JPEG
      birthDate: '',
      birthPlace: '',
      nationality: "o'zbek",
      partyMembership: "yo'q",
      educationLevel: 'oliy',
      specialty: '',
      academicDegree: "yo'q",
      academicTitle: "yo'q",
      foreignLanguages: '',
      showMilitaryRank: false,
      militaryRank: "yo'q",
      stateAwards: "yo'q",
      deputyStatus: "yo'q",
      maritalStatus: '',
      address: '',
      phone: '',
      email: '',
      telegram: '',
      currentPosition: '',
      currentOrg: '',
      summary: '',
      skills: '',
      educations: [
        {
          id: 'edu_1',
          gradYear: '',
          institution: '',
          facultyOrMajor: '',
          studyType: 'kunduzgi',
          isCurrentStudent: false,
          currentCourse: ''
        }
      ],
      workItems: [
        {
          id: 'work_1',
          startYear: '',
          endYear: '',
          isCurrent: true,
          organizationAndRole: ''
        }
      ],
      relatives: [
        {
          id: 'rel_1',
          relation: 'Otasi',
          fullName: '',
          birthYearAndPlace: '',
          workAndRole: '',
          address: '',
          isDeceased: false,
          deceasedNote: ''
        }
      ]
    },
    ariza: {
      templateId: 'ishga_kirish',
      orgAndLeader: '',
      applicantPosition: '',
      targetPosition: '',
      startDate: todayISO(),
      endDate: '',
      daysCount: '24',
      reason: '',
      customTopicBody: '',
      docDate: todayISO(),
      useCustomHeader: false,
      customToText: '',
      customFromText: '',
      useCustomBody: false,
      customBodyText: ''
    },
    tarjimaiHol: {
      templateId: 'standart', // 'standart' | 'batafsil'
      docDate: todayISO(),
      convictionNote: "Men va yaqin qarindoshlarim sudlanmagan.",
      useCustomText: false,
      customText: ''
    },
    resume: {
      templateId: 'classic', // 'classic' | 'modern' | 'ats'
      showPhoto: true,
      desiredRole: '',
      certificates: ''
    }
  };
}

export function createDemoState(currentUi = {}) {
  const base = createEmptyState();
  base.ui = { ...base.ui, ...currentUi };
  base.profile = {
    fullName: "Karimov Jasur Anvar o'g'li",
    hasChangedSurname: false,
    formerSurname: '',
    photoDataUrl: base.profile.photoDataUrl || '',
    birthDate: '1996-04-18',
    birthPlace: "Toshkent shahri, Yunusobod tumani",
    nationality: "o'zbek",
    partyMembership: "yo'q",
    educationLevel: 'oliy',
    specialty: 'Moliya va moliyaviy texnologiyalar',
    academicDegree: "yo'q",
    academicTitle: "yo'q",
    foreignLanguages: 'rus va ingliz tillari',
    showMilitaryRank: false,
    militaryRank: "yo'q",
    stateAwards: "yo'q",
    deputyStatus: "yo'q",
    maritalStatus: 'Oilali, 2 nafar farzandi bor',
    address: "Toshkent shahri, Yunusobod tumani, 14-mavze, 22-uy, 45-xonadon",
    phone: '+998 90 123 45 67',
    email: 'jasur.karimov@example.uz',
    telegram: '@j_karimov',
    currentPosition: "Moliyaviy tahlil bo'limi bosh mutaxassisi",
    currentOrg: "«O'zsanoatqurilishbank» ATB Bosh ofisi",
    summary: "Moliyaviy tahlil, byudjetlashtirish va korporativ hisobotlarni avtomatlashtirish bo'yicha 6 yillik amaliy tajribaga ega mutaxassis.",
    skills: 'Moliyaviy tahlil, MS Excel, SQL, 1C, IFRS hisobotlari, Loyiha boshqaruvi',
    educations: [
      {
        id: 'edu_1',
        gradYear: '2018',
        institution: 'Toshkent davlat iqtisodiyot universiteti',
        facultyOrMajor: 'Moliya va soliqlar (bakalavr)',
        studyType: 'kunduzgi',
        isCurrentStudent: false,
        currentCourse: ''
      },
      {
        id: 'edu_2',
        gradYear: '2020',
        institution: 'Toshkent moliya instituti',
        facultyOrMajor: 'Korporativ moliya (magistratura)',
        studyType: 'kunduzgi',
        isCurrentStudent: false,
        currentCourse: ''
      }
    ],
    workItems: [
      {
        id: 'work_1',
        startYear: '2014',
        endYear: '2018',
        isCurrent: false,
        organizationAndRole: 'Toshkent davlat iqtisodiyot universiteti talabasi'
      },
      {
        id: 'work_2',
        startYear: '2018',
        endYear: '2021',
        isCurrent: false,
        organizationAndRole: "«Asakabank» AJ Toshkent shahar filiali kredit bo'limi yetakchi mutaxassisi"
      },
      {
        id: 'work_3',
        startYear: '2021',
        endYear: '',
        isCurrent: true,
        organizationAndRole: "«O'zsanoatqurilishbank» ATB Moliyaviy tahlil bo'limi bosh mutaxassisi"
      }
    ],
    relatives: [
      {
        id: 'rel_1',
        relation: 'Otasi',
        fullName: 'Karimov Anvar Sobirovich',
        birthYearAndPlace: '1968-yil, Toshkent shahri',
        workAndRole: "«Toshkent issiqlik markazi» DUK bosh muhandisi",
        address: "Toshkent shahri, Olmazor tumani, Beruniy ko'chasi, 18-uy",
        isDeceased: false,
        deceasedNote: ''
      },
      {
        id: 'rel_2',
        relation: 'Onasi',
        fullName: 'Karimova (Ishoqova) Nigora Rustamovna',
        birthYearAndPlace: '1971-yil, Toshkent viloyati, Chirchiq shahri',
        workAndRole: 'Toshkent shahri 112-sonli umumta’lim maktabi o‘qituvchisi',
        address: "Toshkent shahri, Olmazor tumani, Beruniy ko'chasi, 18-uy",
        isDeceased: false,
        deceasedNote: ''
      },
      {
        id: 'rel_3',
        relation: "Turmush o'rtog'i",
        fullName: 'Karimova (Aliyeva) Madina Baxtiyor qizi',
        birthYearAndPlace: "1998-yil, Farg'ona viloyati, Marg'ilon shahri",
        workAndRole: "Xususiy tibbiyot markazi shifokor-terapevti",
        address: "Toshkent shahri, Yunusobod tumani, 14-mavze, 22-uy, 45-xonadon",
        isDeceased: false,
        deceasedNote: ''
      },
      {
        id: 'rel_4',
        relation: "O'g'li",
        fullName: "Karimov Amirxon Jasur o'g'li",
        birthYearAndPlace: '2022-yil, Toshkent shahri',
        workAndRole: "Yunusobod tumani 85-sonli MTT tarbiyalanuvchisi",
        address: "Toshkent shahri, Yunusobod tumani, 14-mavze, 22-uy, 45-xonadon",
        isDeceased: false,
        deceasedNote: ''
      }
    ]
  };
  base.ariza = {
    ...base.ariza,
    templateId: 'mehnat_tatili',
    orgAndLeader: "«O'zsanoatqurilishbank» ATB Boshqaruv raisi A.S. Mirzayevga",
    applicantPosition: "Moliyaviy tahlil bo'limi bosh mutaxassisi",
    targetPosition: "Bosh mutaxassis",
    startDate: todayISO(),
    daysCount: '24',
    reason: 'oilaviy sharoitim munosabati bilan',
    docDate: todayISO()
  };
  base.resume = {
    ...base.resume,
    desiredRole: 'Moliyaviy tahlilchi / Bosh mutaxassis',
    certificates: 'ACCA Financial Accounting (F3) — 2022\nCFA Level I Candidate — 2024'
  };
  return base;
}

class Store {
  constructor() {
    this.privacyMode = sessionStorage.getItem(MODE_KEY) === 'shared' ? 'shared' : 'personal';
    this.state = this._loadInitial();
    this.listeners = new Set();
  }

  _activeStorage() {
    return this.privacyMode === 'shared' ? sessionStorage : localStorage;
  }

  _loadInitial() {
    const empty = createEmptyState();
    try {
      const raw = this._activeStorage().getItem(STORAGE_KEY);
      if (!raw) return empty;
      const parsed = JSON.parse(raw);
      return {
        ui: { ...empty.ui, ...(parsed.ui || {}) },
        profile: { ...empty.profile, ...(parsed.profile || {}) },
        ariza: { ...empty.ariza, ...(parsed.ariza || {}) },
        tarjimaiHol: { ...empty.tarjimaiHol, ...(parsed.tarjimaiHol || {}) },
        resume: { ...empty.resume, ...(parsed.resume || {}) }
      };
    } catch {
      return empty;
    }
  }

  save() {
    try {
      this._activeStorage().setItem(STORAGE_KEY, JSON.stringify(this.state));
      return true;
    } catch (err) {
      console.error('Storage quota warning:', err);
      return false;
    }
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify(reason = 'update') {
    this.save();
    this.listeners.forEach((fn) => fn(this.state, reason));
  }

  getPrivacyMode() {
    return this.privacyMode;
  }

  setPrivacyMode(mode) {
    const next = mode === 'shared' ? 'shared' : 'personal';
    if (next === this.privacyMode) return;
    if (next === 'shared') {
      // Move data from localStorage to temporary sessionStorage and wipe persistent copy
      sessionStorage.setItem(MODE_KEY, 'shared');
      localStorage.removeItem(STORAGE_KEY);
      this.privacyMode = 'shared';
      this.save();
    } else {
      sessionStorage.removeItem(MODE_KEY);
      sessionStorage.removeItem(STORAGE_KEY);
      this.privacyMode = 'personal';
      this.save();
    }
    this.listeners.forEach((fn) => fn(this.state, 'privacy'));
  }

  update(mutator, reason = 'update') {
    mutator(this.state);
    this.notify(reason);
  }

  loadDemo() {
    this.state = createDemoState(this.state.ui);
    this.notify('full');
  }

  clearAll() {
    const keepUi = { ...this.state.ui };
    this.state = createEmptyState();
    this.state.ui = keepUi;
    localStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_KEY);
    this.notify('full');
  }

  exportJsonString() {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        app: 'OsonHujjat',
        version: 1,
        data: this.state
      },
      null,
      2
    );
  }

  importJsonString(jsonText) {
    const parsed = JSON.parse(jsonText);
    const payload = parsed.data && parsed.data.profile ? parsed.data : parsed;
    if (!payload || typeof payload !== 'object' || !payload.profile) {
      throw new Error("Noto'g'ri zaxira fayli formati");
    }
    const empty = createEmptyState();
    this.state = {
      ui: { ...empty.ui, ...(payload.ui || {}), activeDoc: this.state.ui.activeDoc },
      profile: { ...empty.profile, ...(payload.profile || {}) },
      ariza: { ...empty.ariza, ...(payload.ariza || {}) },
      tarjimaiHol: { ...empty.tarjimaiHol, ...(payload.tarjimaiHol || {}) },
      resume: { ...empty.resume, ...(payload.resume || {}) }
    };
    this.notify('full');
  }
}

export const store = new Store();

export function getSavedTheme() {
  return localStorage.getItem(THEME_KEY) || 'dark';
}

export function saveTheme(theme) {
  localStorage.setItem(THEME_KEY, theme);
}
