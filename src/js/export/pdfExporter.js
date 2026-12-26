import pdfMakeModule from 'pdfmake/build/pdfmake';
import { computeArizaContent } from '../docs/ariza.js';
import { computeObyektivkaContent } from '../docs/obyektivka.js';
import { computeTarjimaiHolContent } from '../docs/tarjimaiHol.js';
import { computeResumeContent } from '../docs/resume.js';

const pdfMake = pdfMakeModule.default || pdfMakeModule;

let fontsLoadedPromise = null;

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function ensureTinosFontsLoaded() {
  if (fontsLoadedPromise) return fontsLoadedPromise;

  fontsLoadedPromise = (async () => {
    const files = [
      'Tinos-Regular.ttf',
      'Tinos-Bold.ttf',
      'Tinos-Italic.ttf',
      'Tinos-BoldItalic.ttf'
    ];

    const buffers = await Promise.all(
      files.map(async (f) => {
        const res = await fetch(`/fonts/${f}`);
        if (!res.ok) throw new Error(`Shrift yuklanmadi: ${f}`);
        return res.arrayBuffer();
      })
    );

    pdfMake.vfs = pdfMake.vfs || {};
    files.forEach((name, idx) => {
      pdfMake.vfs[name] = arrayBufferToBase64(buffers[idx]);
    });

    pdfMake.fonts = {
      Tinos: {
        normal: 'Tinos-Regular.ttf',
        bold: 'Tinos-Bold.ttf',
        italics: 'Tinos-Italic.ttf',
        bolditalics: 'Tinos-BoldItalic.ttf'
      }
    };
  })();

  try {
    await fontsLoadedPromise;
  } catch (err) {
    fontsLoadedPromise = null;
    throw err;
  }
}

// Official HR Margins in pt: [Left 30mm=85pt, Top 20mm=57pt, Right 15mm=43pt, Bottom 20mm=57pt]
const OFFICIAL_MARGINS = [85, 57, 43, 57];

function buildArizaPdfDef(state) {
  const c = computeArizaContent(state);
  const bodyBlocks = c.bodyText
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((line) => ({
      text: line.trim(),
      fontSize: 13.5,
      alignment: 'justify',
      leadingIndent: 35,
      lineHeight: 1.35,
      margin: [0, 0, 0, 8]
    }));

  return {
    pageSize: 'A4',
    pageMargins: OFFICIAL_MARGINS,
    defaultStyle: {
      font: 'Tinos',
      fontSize: 13.5,
      color: '#000000'
    },
    content: [
      {
        columns: [
          { width: '46%', text: '' },
          {
            width: '54%',
            stack: [
              { text: c.toText, lineHeight: 1.25, margin: [0, 0, 0, 6] },
              { text: c.fromText, lineHeight: 1.25 }
            ]
          }
        ],
        margin: [0, 0, 0, 28]
      },
      {
        text: c.title,
        bold: true,
        fontSize: 14,
        alignment: 'center',
        margin: [0, 0, 0, 18]
      },
      ...bodyBlocks,
      {
        columns: [
          { width: '45%', text: c.dateText },
          { width: '55%', text: `__________________   ${c.signName}`, alignment: 'right' }
        ],
        margin: [0, 32, 0, 0]
      }
    ]
  };
}

function buildObyektivkaPdfDef(state) {
  const c = computeObyektivkaContent(state);

  const photoNode = c.photoDataUrl
    ? {
        image: c.photoDataUrl,
        width: 85, // 3.0 cm
        height: 113, // 4.0 cm
        alignment: 'right'
      }
    : {
        table: {
          widths: [85],
          heights: [106],
          body: [
            [
              {
                text: c.photoPlaceholder,
                alignment: 'center',
                fontSize: 9,
                color: '#555555',
                margin: [4, 42, 4, 0]
              }
            ]
          ]
        },
        layout: {
          hLineWidth: () => 0.75,
          vLineWidth: () => 0.75,
          hLineColor: () => '#000000',
          vLineColor: () => '#000000'
        }
      };

  const pairRows = [];
  for (let i = 0; i < c.pairs.length; i += 2) {
    const left = c.pairs[i];
    const right = c.pairs[i + 1];
    pairRows.push([
      {
        stack: [{ text: left.label, bold: true }, { text: left.value }],
        margin: [0, 0, 8, 6]
      },
      right
        ? {
            stack: [{ text: right.label, bold: true }, { text: right.value }],
            margin: [6, 0, 0, 6]
          }
        : { text: '' }
    ]);
  }
  pairRows.push([
    {
      colSpan: 2,
      stack: [{ text: c.deputyPair.label, bold: true }, { text: c.deputyPair.value }],
      margin: [0, 2, 0, 8]
    },
    {}
  ]);

  const workBody = (c.workRows.length > 0 ? c.workRows : [{ period: '—', role: '—' }]).map((w) => [
    { text: w.period, margin: [0, 0, 6, 4] },
    { text: `— ${w.role}`, alignment: 'justify', margin: [0, 0, 0, 4] }
  ]);

  const relTableBody = [
    c.relCols.map((col) => ({
      text: col,
      bold: true,
      alignment: 'center',
      fontSize: 9.5,
      fillColor: '#F8F8F8',
      margin: [2, 3, 2, 3]
    })),
    ...(c.relativeRows.length > 0
      ? c.relativeRows.map((r) => [
          { text: r.relation, bold: true, alignment: 'center', fontSize: 9.5, margin: [2, 3, 2, 3] },
          { text: r.fullName, fontSize: 9.5, margin: [2, 3, 2, 3] },
          { text: r.birth, fontSize: 9.5, margin: [2, 3, 2, 3] },
          { text: r.work, fontSize: 9.5, margin: [2, 3, 2, 3] },
          { text: r.address, fontSize: 9.5, margin: [2, 3, 2, 3] }
        ])
      : [[{ text: '—', colSpan: 5, alignment: 'center' }, {}, {}, {}, {}]])
  ];

  return {
    pageSize: 'A4',
    pageMargins: [72, 46, 42, 46],
    defaultStyle: {
      font: 'Tinos',
      fontSize: 10.5,
      lineHeight: 1.18,
      color: '#000000'
    },
    content: [
      {
        columns: [
          {
            width: '*',
            stack: [
              { text: c.docTitle, bold: true, fontSize: 12.5, alignment: 'center', margin: [0, 2, 0, 4] },
              { text: c.displayName, bold: true, fontSize: 12.5, alignment: 'center', margin: [0, 0, 0, 8] },
              ...(c.currentRoleLine ? [{ text: c.currentRoleLine, fontSize: 10.5, margin: [0, 0, 8, 4] }] : [])
            ]
          },
          {
            width: 92,
            stack: [photoNode]
          }
        ],
        margin: [0, 0, 0, 10]
      },
      {
        table: {
          widths: ['50%', '50%'],
          dontBreakRows: true,
          body: pairRows
        },
        layout: 'noBorders'
      },
      {
        text: c.workTitle,
        bold: true,
        fontSize: 11.5,
        alignment: 'center',
        margin: [0, 10, 0, 8]
      },
      {
        table: {
          widths: [102, '*'],
          dontBreakRows: true,
          body: workBody
        },
        layout: 'noBorders'
      },
      {
        text: c.relativesHeading,
        bold: true,
        fontSize: 11,
        alignment: 'center',
        pageBreak: 'before',
        margin: [0, 0, 0, 10]
      },
      {
        table: {
          headerRows: 1,
          dontBreakRows: true,
          widths: ['14%', '22%', '20%', '23%', '21%'],
          body: relTableBody
        },
        layout: {
          hLineWidth: () => 0.75,
          vLineWidth: () => 0.75,
          hLineColor: () => '#000000',
          vLineColor: () => '#000000'
        }
      }
    ]
  };
}

function buildTarjimaiHolPdfDef(state) {
  const c = computeTarjimaiHolContent(state);

  const paras = c.paragraphs.map((p) => ({
    text: p,
    fontSize: 13,
    alignment: 'justify',
    leadingIndent: 35,
    lineHeight: 1.38,
    margin: [0, 0, 0, 8]
  }));

  return {
    pageSize: 'A4',
    pageMargins: OFFICIAL_MARGINS,
    defaultStyle: {
      font: 'Tinos',
      fontSize: 13,
      color: '#000000'
    },
    content: [
      {
        text: c.title,
        bold: true,
        fontSize: 14,
        alignment: 'center',
        margin: [0, 0, 0, 18]
      },
      ...paras,
      {
        columns: [
          { width: '45%', text: c.dateText },
          { width: '55%', text: `__________________   ${c.signName}`, alignment: 'right' }
        ],
        margin: [0, 28, 0, 0]
      }
    ]
  };
}

function resumePdfSectionHeader(title) {
  return {
    stack: [
      {
        text: title.toUpperCase(),
        bold: true,
        fontSize: 9.5,
        characterSpacing: 0.8,
        color: '#09090B',
        margin: [0, 10, 0, 3]
      },
      {
        canvas: [{ type: 'line', x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 0.75, lineColor: '#D4D4D8' }],
        margin: [0, 0, 0, 6]
      }
    ]
  };
}

function buildResumePdfDef(state) {
  const c = computeResumeContent(state);

  // TEMPLATE 2: MODERN 2-COLUMN MONOCHROME
  if (c.templateId === 'modern') {
    const sideStack = [];
    if (c.showPhoto && c.photoDataUrl) {
      sideStack.push({
        image: c.photoDataUrl,
        width: 96,
        height: 126,
        margin: [0, 0, 0, 14]
      });
    }

    const addSideGroup = (title, items) => {
      if (!items || items.length === 0) return;
      sideStack.push({
        text: title.toUpperCase(),
        bold: true,
        fontSize: 8.5,
        color: '#A1A1AA',
        characterSpacing: 0.8,
        margin: [0, 10, 0, 4]
      });
      items.forEach((it) => {
        sideStack.push({ text: it, fontSize: 9.2, color: '#F4F4F5', margin: [0, 0, 0, 4] });
      });
    };

    addSideGroup(c.labels.contacts, c.contacts);
    addSideGroup(
      c.labels.skills,
      c.skills.map((s) => `• ${s}`)
    );
    addSideGroup(c.labels.languages, c.languages);

    const mainStack = [
      { text: c.fullName, bold: true, fontSize: 19, color: '#09090B' },
      ...(c.role ? [{ text: c.role, fontSize: 11, color: '#3F3F46', margin: [0, 3, 0, 8] }] : []),
      {
        canvas: [{ type: 'line', x1: 0, y1: 0, x2: 330, y2: 0, lineWidth: 1.5, lineColor: '#09090B' }],
        margin: [0, 2, 0, 10]
      }
    ];

    const addMainSection = (title, nodes) => {
      mainStack.push({
        text: title.toUpperCase(),
        bold: true,
        fontSize: 9.2,
        characterSpacing: 0.7,
        margin: [0, 10, 0, 3]
      });
      mainStack.push({
        canvas: [{ type: 'line', x1: 0, y1: 0, x2: 330, y2: 0, lineWidth: 0.6, lineColor: '#D4D4D8' }],
        margin: [0, 0, 0, 6]
      });
      mainStack.push(...nodes);
    };

    if (c.summary) {
      addMainSection(c.labels.summary, [{ text: c.summary, fontSize: 9.8, lineHeight: 1.25 }]);
    }
    if (c.experience.length > 0) {
      addMainSection(
        c.labels.experience,
        c.experience.map((e) => ({
          columns: [
            { width: '*', text: e.title, bold: true, fontSize: 9.8 },
            { width: 'auto', text: e.period, fontSize: 9, color: '#52525B', alignment: 'right' }
          ],
          margin: [0, 0, 0, 6]
        }))
      );
    }
    if (c.education.length > 0) {
      addMainSection(
        c.labels.education,
        c.education.map((ed) => ({
          stack: [
            {
              columns: [
                { width: '*', text: ed.institution, bold: true, fontSize: 9.8 },
                { width: 'auto', text: ed.period, fontSize: 9, color: '#52525B', alignment: 'right' }
              ]
            },
            ...(ed.major ? [{ text: ed.major, fontSize: 9.2, color: '#3F3F46', margin: [0, 1, 0, 0] }] : [])
          ],
          margin: [0, 0, 0, 6]
        }))
      );
    }
    if (c.certificates.length > 0) {
      addMainSection(
        c.labels.certificates,
        c.certificates.map((ct) => ({ text: `• ${ct}`, fontSize: 9.5, margin: [0, 0, 0, 3] }))
      );
    }

    return {
      pageSize: 'A4',
      pageMargins: [0, 0, 0, 0],
      defaultStyle: {
        font: 'Tinos',
        fontSize: 10,
        color: '#09090B'
      },
      content: [
        {
          table: {
            widths: [185, '*'],
            heights: [841],
            body: [
              [
                {
                  fillColor: '#111113',
                  margin: [20, 28, 16, 28],
                  stack: sideStack
                },
                {
                  fillColor: '#FFFFFF',
                  margin: [24, 28, 26, 28],
                  stack: mainStack
                }
              ]
            ]
          },
          layout: 'noBorders'
        }
      ]
    };
  }

  // TEMPLATE 1 (CLASSIC) & TEMPLATE 3 (MINIMALIST ATS)
  const isAts = c.templateId === 'ats';
  const content = [];

  if (isAts || !c.showPhoto || !c.photoDataUrl) {
    content.push({
      text: c.fullName,
      bold: true,
      fontSize: 19,
      alignment: isAts ? 'center' : 'left'
    });
    if (c.role) {
      content.push({
        text: c.role,
        fontSize: 11,
        color: '#3F3F46',
        alignment: isAts ? 'center' : 'left',
        margin: [0, 3, 0, 5]
      });
    }
    if (c.contacts.length > 0) {
      content.push({
        text: c.contacts.join('  •  '),
        fontSize: 9.3,
        color: '#27272A',
        alignment: isAts ? 'center' : 'left',
        margin: [0, 0, 0, 8]
      });
    }
  } else {
    content.push({
      columns: [
        {
          width: '*',
          stack: [
            { text: c.fullName, bold: true, fontSize: 20 },
            ...(c.role ? [{ text: c.role, fontSize: 11.5, color: '#3F3F46', margin: [0, 3, 0, 6] }] : []),
            { text: c.contacts.join('  |  '), fontSize: 9.3, color: '#27272A' }
          ]
        },
        {
          width: 72,
          image: c.photoDataUrl,
          fit: [70, 94],
          alignment: 'right'
        }
      ],
      margin: [0, 0, 0, 8]
    });
  }

  content.push({
    canvas: [{ type: 'line', x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 1.4, lineColor: '#09090B' }],
    margin: [0, 2, 0, 6]
  });

  if (c.summary) {
    content.push(resumePdfSectionHeader(c.labels.summary));
    content.push({ text: c.summary, fontSize: 10, lineHeight: 1.25 });
  }

  if (c.experience.length > 0) {
    content.push(resumePdfSectionHeader(c.labels.experience));
    c.experience.forEach((exp) => {
      content.push({
        columns: [
          { width: '*', text: exp.title, bold: true, fontSize: 10 },
          { width: 'auto', text: exp.period, fontSize: 9.2, color: '#52525B', alignment: 'right' }
        ],
        margin: [0, 0, 0, 6]
      });
    });
  }

  if (c.education.length > 0) {
    content.push(resumePdfSectionHeader(c.labels.education));
    c.education.forEach((ed) => {
      content.push({
        stack: [
          {
            columns: [
              { width: '*', text: ed.institution, bold: true, fontSize: 10 },
              { width: 'auto', text: ed.period, fontSize: 9.2, color: '#52525B', alignment: 'right' }
            ]
          },
          ...(ed.major ? [{ text: ed.major, fontSize: 9.5, color: '#3F3F46', margin: [0, 1, 0, 0] }] : [])
        ],
        margin: [0, 0, 0, 6]
      });
    });
  }

  if (c.skills.length > 0) {
    content.push(resumePdfSectionHeader(c.labels.skills));
    content.push({ text: c.skills.join('  •  '), fontSize: 9.8 });
  }

  if (c.languages.length > 0) {
    content.push(resumePdfSectionHeader(c.labels.languages));
    content.push({ text: c.languages.join('  •  '), fontSize: 9.8 });
  }

  if (c.certificates.length > 0) {
    content.push(resumePdfSectionHeader(c.labels.certificates));
    c.certificates.forEach((cert) => {
      content.push({ text: `• ${cert}`, fontSize: 9.8, margin: [0, 0, 0, 3] });
    });
  }

  return {
    pageSize: 'A4',
    pageMargins: [40, 38, 40, 38],
    defaultStyle: {
      font: 'Tinos',
      fontSize: 10,
      color: '#09090B'
    },
    content
  };
}

export async function generatePdfBlob(state) {
  await ensureTinosFontsLoaded();

  const activeDoc = state.ui.activeDoc;
  let docDef;
  if (activeDoc === 'ariza') {
    docDef = buildArizaPdfDef(state);
  } else if (activeDoc === 'obyektivka') {
    docDef = buildObyektivkaPdfDef(state);
  } else if (activeDoc === 'tarjimai_hol') {
    docDef = buildTarjimaiHolPdfDef(state);
  } else {
    docDef = buildResumePdfDef(state);
  }

  return new Promise((resolve, reject) => {
    try {
      const pdfDoc = pdfMake.createPdf(docDef);
      pdfDoc.getBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('PDF fayl yaratilmadi'));
      });
    } catch (err) {
      reject(err);
    }
  });
}
