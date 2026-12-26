import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
  BorderStyle,
  ImageRun,
  PageBreak,
  VerticalAlign,
  convertMillimetersToTwip
} from 'docx';

import { computeArizaContent } from '../docs/ariza.js';
import { computeObyektivkaContent } from '../docs/obyektivka.js';
import { computeTarjimaiHolContent } from '../docs/tarjimaiHol.js';
import { computeResumeContent } from '../docs/resume.js';

const NO_BORDER = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const NO_BORDERS = {
  top: NO_BORDER,
  bottom: NO_BORDER,
  left: NO_BORDER,
  right: NO_BORDER,
  insideHorizontal: NO_BORDER,
  insideVertical: NO_BORDER
};

const SOLID_BORDER = { style: BorderStyle.SINGLE, size: 6, color: '000000' };
const SOLID_BORDERS = {
  top: SOLID_BORDER,
  bottom: SOLID_BORDER,
  left: SOLID_BORDER,
  right: SOLID_BORDER,
  insideHorizontal: SOLID_BORDER,
  insideVertical: SOLID_BORDER
};

function dataUrlToBytes(dataUrl) {
  if (!dataUrl || !dataUrl.includes(',')) return null;
  const base64 = dataUrl.split(',')[1];
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

// Official HR Margins: 30mm Left (deloga tikish), 15mm Right, 20mm Top/Bottom
const OFFICIAL_PAGE_PROPS = {
  page: {
    margin: {
      top: convertMillimetersToTwip(20),
      bottom: convertMillimetersToTwip(20),
      left: convertMillimetersToTwip(30),
      right: convertMillimetersToTwip(15)
    }
  }
};

function signatureTable(dateText, signName, font = 'Times New Roman', size = 28) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: NO_BORDERS,
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: 45, type: WidthType.PERCENTAGE },
            borders: NO_BORDERS,
            children: [
              new Paragraph({
                children: [new TextRun({ text: dateText, font, size })]
              })
            ]
          }),
          new TableCell({
            width: { size: 55, type: WidthType.PERCENTAGE },
            borders: NO_BORDERS,
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [new TextRun({ text: `__________________   ${signName}`, font, size })]
              })
            ]
          })
        ]
      })
    ]
  });
}

function buildArizaDoc(state) {
  const c = computeArizaContent(state);
  const font = 'Times New Roman';
  const size = 28; // 14pt

  const bodyParas = c.bodyText
    .split(/\r?\n/)
    .filter((line) => line.trim())
    .map(
      (line) =>
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          indent: { firstLine: convertMillimetersToTwip(12.5) },
          spacing: { after: 140, line: 340 },
          children: [new TextRun({ text: line.trim(), font, size })]
        })
    );

  return new Document({
    sections: [
      {
        properties: OFFICIAL_PAGE_PROPS,
        children: [
          new Paragraph({
            indent: { left: convertMillimetersToTwip(80) },
            spacing: { after: 100, line: 300 },
            children: [new TextRun({ text: c.toText, font, size })]
          }),
          new Paragraph({
            indent: { left: convertMillimetersToTwip(80) },
            spacing: { after: 560, line: 300 },
            children: [new TextRun({ text: c.fromText, font, size })]
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 360 },
            children: [new TextRun({ text: c.title, font, size, bold: true })]
          }),
          ...bodyParas,
          new Paragraph({ spacing: { before: 480 }, children: [] }),
          signatureTable(c.dateText, c.signName, font, size)
        ]
      }
    ]
  });
}

function buildObyektivkaDoc(state) {
  const c = computeObyektivkaContent(state);
  const font = 'Times New Roman';
  const photoBytes = dataUrlToBytes(c.photoDataUrl);

  const photoCellChildren = photoBytes
    ? [
        new Paragraph({
          alignment: AlignmentType.RIGHT,
          children: [
            new ImageRun({
              type: 'jpg',
              data: photoBytes,
              transformation: { width: 113, height: 151 } // 3cm x 4cm
            })
          ]
        })
      ]
    : [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 500, after: 500 },
          children: [new TextRun({ text: c.photoPlaceholder, font, size: 18, color: '555555' })]
        })
      ];

  const topHeaderTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: NO_BORDERS,
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: 77, type: WidthType.PERCENTAGE },
            borders: NO_BORDERS,
            verticalAlign: VerticalAlign.TOP,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 100 },
                children: [new TextRun({ text: c.docTitle, font, size: 26, bold: true })]
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 140 },
                children: [new TextRun({ text: c.displayName, font, size: 26, bold: true })]
              }),
              ...(c.currentRoleLine
                ? [
                    new Paragraph({
                      spacing: { after: 100 },
                      children: [new TextRun({ text: c.currentRoleLine, font, size: 22 })]
                    })
                  ]
                : [])
            ]
          }),
          new TableCell({
            width: { size: 23, type: WidthType.PERCENTAGE },
            borders: photoBytes ? NO_BORDERS : SOLID_BORDERS,
            verticalAlign: VerticalAlign.CENTER,
            children: photoCellChildren
          })
        ]
      })
    ]
  });

  // Build 2-column grid of official attribute pairs
  const pairRows = [];
  for (let i = 0; i < c.pairs.length; i += 2) {
    const left = c.pairs[i];
    const right = c.pairs[i + 1];
    pairRows.push(
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: 50, type: WidthType.PERCENTAGE },
            borders: NO_BORDERS,
            margins: { bottom: 100, right: 120 },
            children: [
              new Paragraph({
                children: [new TextRun({ text: left.label, font, size: 22, bold: true })]
              }),
              new Paragraph({
                children: [new TextRun({ text: left.value, font, size: 22 })]
              })
            ]
          }),
          new TableCell({
            width: { size: 50, type: WidthType.PERCENTAGE },
            borders: NO_BORDERS,
            margins: { bottom: 100, left: 80 },
            children: right
              ? [
                  new Paragraph({
                    children: [new TextRun({ text: right.label, font, size: 22, bold: true })]
                  }),
                  new Paragraph({
                    children: [new TextRun({ text: right.value, font, size: 22 })]
                  })
                ]
              : [new Paragraph({ children: [] })]
          })
        ]
      })
    );
  }

  // Full-width deputy row
  pairRows.push(
    new TableRow({
      cantSplit: true,
      children: [
        new TableCell({
          columnSpan: 2,
          borders: NO_BORDERS,
          margins: { top: 40, bottom: 120 },
          children: [
            new Paragraph({
              children: [new TextRun({ text: c.deputyPair.label, font, size: 22, bold: true })]
            }),
            new Paragraph({
              children: [new TextRun({ text: c.deputyPair.value, font, size: 22 })]
            })
          ]
        })
      ]
    })
  );

  const pairsTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: NO_BORDERS,
    rows: pairRows
  });

  // Work History table
  const workTableRows = (c.workRows.length > 0 ? c.workRows : [{ period: '—', role: '—' }]).map(
    (w) =>
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: 24, type: WidthType.PERCENTAGE },
            borders: NO_BORDERS,
            margins: { bottom: 70, right: 80 },
            children: [new Paragraph({ children: [new TextRun({ text: w.period, font, size: 22 })] })]
          }),
          new TableCell({
            width: { size: 76, type: WidthType.PERCENTAGE },
            borders: NO_BORDERS,
            margins: { bottom: 70 },
            children: [
              new Paragraph({
                alignment: AlignmentType.JUSTIFIED,
                children: [new TextRun({ text: `— ${w.role}`, font, size: 22 })]
              })
            ]
          })
        ]
      })
  );

  // Page 2: Relatives Table (with tableHeader: true & cantSplit: true)
  const colWidths = [14, 22, 20, 23, 21];
  const headerRow = new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: c.relCols.map(
      (colTitle, idx) =>
        new TableCell({
          width: { size: colWidths[idx], type: WidthType.PERCENTAGE },
          borders: SOLID_BORDERS,
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 80, bottom: 80, left: 80, right: 80 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: colTitle, font, size: 20, bold: true })]
            })
          ]
        })
    )
  });

  const dataRows = (
    c.relativeRows.length > 0
      ? c.relativeRows
      : [{ relation: '—', fullName: '—', birth: '—', work: '—', address: '—' }]
  ).map(
    (r) =>
      new TableRow({
        cantSplit: true,
        children: [r.relation, r.fullName, r.birth, r.work, r.address].map(
          (val, idx) =>
            new TableCell({
              width: { size: colWidths[idx], type: WidthType.PERCENTAGE },
              borders: SOLID_BORDERS,
              margins: { top: 70, bottom: 70, left: 80, right: 80 },
              children: [
                new Paragraph({
                  alignment: idx === 0 ? AlignmentType.CENTER : AlignmentType.LEFT,
                  children: [new TextRun({ text: val, font, size: 20, bold: idx === 0 })]
                })
              ]
            })
        )
      })
  );

  const relativesHeadingParas = c.relativesHeading.split('\n').map(
    (line, idx) =>
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: idx === c.relativesHeading.split('\n').length - 1 ? 200 : 40 },
        children: [
          ...(idx === 0 ? [new PageBreak()] : []),
          new TextRun({ text: line, font, size: 23, bold: true })
        ]
      })
  );

  return new Document({
    sections: [
      {
        properties: OFFICIAL_PAGE_PROPS,
        children: [
          topHeaderTable,
          new Paragraph({ spacing: { after: 120 }, children: [] }),
          pairsTable,
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 200, after: 160 },
            children: [new TextRun({ text: c.workTitle, font, size: 24, bold: true })]
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: NO_BORDERS,
            rows: workTableRows
          }),
          ...relativesHeadingParas,
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: SOLID_BORDERS,
            rows: [headerRow, ...dataRows]
          })
        ]
      }
    ]
  });
}

function buildTarjimaiHolDoc(state) {
  const c = computeTarjimaiHolContent(state);
  const font = 'Times New Roman';
  const size = 27; // 13.5pt

  const paras = c.paragraphs.map(
    (p) =>
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: { firstLine: convertMillimetersToTwip(12.5) },
        spacing: { after: 140, line: 340 },
        children: [new TextRun({ text: p, font, size })]
      })
  );

  return new Document({
    sections: [
      {
        properties: OFFICIAL_PAGE_PROPS,
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 340 },
            children: [new TextRun({ text: c.title, font, size: 28, bold: true })]
          }),
          ...paras,
          new Paragraph({ spacing: { before: 420 }, children: [] }),
          signatureTable(c.dateText, c.signName, font, size)
        ]
      }
    ]
  });
}

function resumeSectionHeading(title, font = 'Arial') {
  return new Paragraph({
    spacing: { before: 240, after: 110 },
    border: {
      bottom: { color: '18181B', space: 3, style: BorderStyle.SINGLE, size: 6 }
    },
    children: [new TextRun({ text: title.toUpperCase(), font, size: 19, bold: true })]
  });
}

function buildResumeDoc(state) {
  const c = computeResumeContent(state);
  const font = 'Arial';
  const isAts = c.templateId === 'ats';
  const photoBytes = c.showPhoto ? dataUrlToBytes(c.photoDataUrl) : null;

  const children = [];

  if (isAts || !photoBytes) {
    children.push(
      new Paragraph({
        alignment: isAts ? AlignmentType.CENTER : AlignmentType.LEFT,
        spacing: { after: 60 },
        children: [new TextRun({ text: c.fullName, font, size: 36, bold: true })]
      })
    );
    if (c.role) {
      children.push(
        new Paragraph({
          alignment: isAts ? AlignmentType.CENTER : AlignmentType.LEFT,
          spacing: { after: 80 },
          children: [new TextRun({ text: c.role, font, size: 22, color: '3F3F46' })]
        })
      );
    }
    if (c.contacts.length > 0) {
      children.push(
        new Paragraph({
          alignment: isAts ? AlignmentType.CENTER : AlignmentType.LEFT,
          spacing: { after: 160 },
          border: {
            bottom: { color: '09090B', space: 6, style: BorderStyle.SINGLE, size: 12 }
          },
          children: [new TextRun({ text: c.contacts.join('  •  '), font, size: 18, color: '27272A' })]
        })
      );
    }
  } else {
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: { ...NO_BORDERS, bottom: { style: BorderStyle.SINGLE, size: 12, color: '09090B' } },
        rows: [
          new TableRow({
            cantSplit: true,
            children: [
              new TableCell({
                width: { size: 80, type: WidthType.PERCENTAGE },
                borders: NO_BORDERS,
                margins: { bottom: 140 },
                children: [
                  new Paragraph({
                    spacing: { after: 60 },
                    children: [new TextRun({ text: c.fullName, font, size: 36, bold: true })]
                  }),
                  ...(c.role
                    ? [
                        new Paragraph({
                          spacing: { after: 80 },
                          children: [new TextRun({ text: c.role, font, size: 22, color: '3F3F46' })]
                        })
                      ]
                    : []),
                  new Paragraph({
                    children: [new TextRun({ text: c.contacts.join('  |  '), font, size: 18, color: '27272A' })]
                  })
                ]
              }),
              new TableCell({
                width: { size: 20, type: WidthType.PERCENTAGE },
                borders: NO_BORDERS,
                margins: { bottom: 140 },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    children: [
                      new ImageRun({
                        type: 'jpg',
                        data: photoBytes,
                        transformation: { width: 82, height: 108 }
                      })
                    ]
                  })
                ]
              })
            ]
          })
        ]
      })
    );
  }

  if (c.summary) {
    children.push(resumeSectionHeading(c.labels.summary, font));
    children.push(
      new Paragraph({
        spacing: { after: 80 },
        children: [new TextRun({ text: c.summary, font, size: 20 })]
      })
    );
  }

  if (c.experience.length > 0) {
    children.push(resumeSectionHeading(c.labels.experience, font));
    c.experience.forEach((exp) => {
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          borders: NO_BORDERS,
          rows: [
            new TableRow({
              cantSplit: true,
              children: [
                new TableCell({
                  width: { size: 75, type: WidthType.PERCENTAGE },
                  borders: NO_BORDERS,
                  margins: { bottom: 80 },
                  children: [new Paragraph({ children: [new TextRun({ text: exp.title, font, size: 20, bold: true })] })]
                }),
                new TableCell({
                  width: { size: 25, type: WidthType.PERCENTAGE },
                  borders: NO_BORDERS,
                  margins: { bottom: 80 },
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.RIGHT,
                      children: [new TextRun({ text: exp.period, font, size: 18, color: '52525B' })]
                    })
                  ]
                })
              ]
            })
          ]
        })
      );
    });
  }

  if (c.education.length > 0) {
    children.push(resumeSectionHeading(c.labels.education, font));
    c.education.forEach((ed) => {
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          borders: NO_BORDERS,
          rows: [
            new TableRow({
              cantSplit: true,
              children: [
                new TableCell({
                  width: { size: 75, type: WidthType.PERCENTAGE },
                  borders: NO_BORDERS,
                  margins: { bottom: 80 },
                  children: [
                    new Paragraph({ children: [new TextRun({ text: ed.institution, font, size: 20, bold: true })] }),
                    ...(ed.major
                      ? [new Paragraph({ children: [new TextRun({ text: ed.major, font, size: 19, color: '3F3F46' })] })]
                      : [])
                  ]
                }),
                new TableCell({
                  width: { size: 25, type: WidthType.PERCENTAGE },
                  borders: NO_BORDERS,
                  margins: { bottom: 80 },
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.RIGHT,
                      children: [new TextRun({ text: ed.period, font, size: 18, color: '52525B' })]
                    })
                  ]
                })
              ]
            })
          ]
        })
      );
    });
  }

  if (c.skills.length > 0) {
    children.push(resumeSectionHeading(c.labels.skills, font));
    children.push(
      new Paragraph({
        spacing: { after: 80 },
        children: [new TextRun({ text: c.skills.join('  •  '), font, size: 19 })]
      })
    );
  }

  if (c.languages.length > 0) {
    children.push(resumeSectionHeading(c.labels.languages, font));
    children.push(
      new Paragraph({
        spacing: { after: 80 },
        children: [new TextRun({ text: c.languages.join('  •  '), font, size: 19 })]
      })
    );
  }

  if (c.certificates.length > 0) {
    children.push(resumeSectionHeading(c.labels.certificates, font));
    c.certificates.forEach((cert) => {
      children.push(
        new Paragraph({
          spacing: { after: 50 },
          children: [new TextRun({ text: `• ${cert}`, font, size: 19 })]
        })
      );
    });
  }

  return new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: convertMillimetersToTwip(18),
              bottom: convertMillimetersToTwip(18),
              left: convertMillimetersToTwip(18),
              right: convertMillimetersToTwip(18)
            }
          }
        },
        children
      }
    ]
  });
}

export async function generateDocxBlob(state) {
  const activeDoc = state.ui.activeDoc;
  let doc;
  if (activeDoc === 'ariza') {
    doc = buildArizaDoc(state);
  } else if (activeDoc === 'obyektivka') {
    doc = buildObyektivkaDoc(state);
  } else if (activeDoc === 'tarjimai_hol') {
    doc = buildTarjimaiHolDoc(state);
  } else {
    doc = buildResumeDoc(state);
  }
  return Packer.toBlob(doc);
}
