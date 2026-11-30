import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Header,
  Footer,
  ImageRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  AlignmentType,
  UnderlineType,
  HeadingLevel,
  TableOfContents,
  PageNumber,
  TabStopType,
  LeaderType,
  VerticalAlign,
} from "docx";

const FONT_SERIF = "Times New Roman";
const SIZE_BODY = 24; // 12pt
const SIZE_HEADING = 26; // 13pt
const SIZE_TITLE = 28; // 14pt
const SIZE_HEADER_MAIN = 22; // 11pt
const SIZE_HEADER_SUB = 20; // 10pt

/**
 * Formatea un número en pesos chilenos (ej: $4.550)
 */
export function formatCLP(value) {
  const num = Number(value) || 0;
  return `$${num.toLocaleString("es-CL")}`;
}

/**
 * Carga /logo-impch.png como Uint8Array para insertarlo en el encabezado Word
 */
async function fetchLogoBytes() {
  try {
    const res = await fetch("/logo-impch.png");
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    return new Uint8Array(buf);
  } catch (err) {
    console.warn("No se pudo cargar /logo-impch.png para el Word:", err);
    return null;
  }
}

/**
 * Convierte un texto multilínea en párrafos con viñetas o texto normal
 */
function buildMultilineParagraphs(text, { bullet = false, justified = true } = {}) {
  if (!text || !String(text).trim()) return [];
  const lines = String(text)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  return lines.map(
    (line) =>
      new Paragraph({
        alignment: justified ? AlignmentType.JUSTIFIED : AlignmentType.LEFT,
        ...(bullet ? { bullet: { level: 0 } } : {}),
        spacing: { after: 80, line: 276 },
        children: [
          new TextRun({
            text: line.replace(/^[-•*]\s*/, ""),
            font: FONT_SERIF,
            size: SIZE_BODY,
            color: "000000",
          }),
        ],
      })
  );
}

/**
 * Crea una línea de índice formal con puntos guía (dot leader) hacia el número de página estimado,
 * además del campo TOC dinámico de Microsoft Word.
 */
function createTocEntryParagraph(label, pageNum, indentLevel = 0) {
  const leftIndent = indentLevel === 0 ? 0 : indentLevel === 1 ? 360 : 720;
  const isMain = indentLevel === 0;

  return new Paragraph({
    indent: { left: leftIndent },
    spacing: { after: 90, line: 260 },
    tabStops: [
      {
        type: TabStopType.RIGHT,
        position: 9020,
        leader: LeaderType.DOT,
      },
    ],
    children: [
      new TextRun({
        text: `${label}\t`,
        font: FONT_SERIF,
        size: SIZE_BODY,
        bold: isMain,
        color: "000000",
      }),
      new TextRun({
        text: String(pageNum),
        font: FONT_SERIF,
        size: SIZE_BODY,
        bold: isMain,
        color: "000000",
      }),
    ],
  });
}

/**
 * Construye el encabezado institucional que se repite en todas las páginas del documento Word:
 * [Logo Oficial IMPCH] | IGLESIA METODISTA PENTECOSTAL DE CHILE
 *                      | Personalidad Jurídica de Derecho Público
 *                      | Registro N°00043 del Ministerio de Justicia del 03/01/2001
 *                      | Iglesia Villa Pulmahue
 */
function createInstitutionalHeader(logoBytes) {
  const noBorder = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };

  return new Header({
    children: [
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: {
          top: noBorder,
          bottom: noBorder,
          left: noBorder,
          right: noBorder,
          insideHorizontal: noBorder,
          insideVertical: noBorder,
        },
        rows: [
          new TableRow({
            children: [
              // Celda Izquierda: Logo Oficial + Línea Vertical Divisoria Derecha
              new TableCell({
                width: { size: 22, type: WidthType.PERCENTAGE },
                verticalAlign: VerticalAlign.CENTER,
                margins: { right: 200, top: 60, bottom: 60 },
                borders: {
                  top: noBorder,
                  bottom: noBorder,
                  left: noBorder,
                  right: {
                    style: BorderStyle.SINGLE,
                    size: 12,
                    color: "1B2A47",
                  },
                },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: logoBytes
                      ? [
                          new ImageRun({
                            data: logoBytes,
                            transformation: {
                              width: 78,
                              height: 86,
                            },
                            type: "png",
                          }),
                        ]
                      : [
                          new TextRun({
                            text: "IMPCH",
                            font: FONT_SERIF,
                            bold: true,
                            size: SIZE_HEADER_MAIN,
                          }),
                        ],
                  }),
                ],
              }),

              // Celda Derecha: Texto Institucional Formal
              new TableCell({
                width: { size: 78, type: WidthType.PERCENTAGE },
                verticalAlign: VerticalAlign.CENTER,
                margins: { left: 260, top: 60, bottom: 60 },
                borders: {
                  top: noBorder,
                  bottom: noBorder,
                  left: noBorder,
                  right: noBorder,
                },
                children: [
                  new Paragraph({
                    spacing: { after: 30 },
                    children: [
                      new TextRun({
                        text: "IGLESIA METODISTA PENTECOSTAL DE CHILE",
                        font: FONT_SERIF,
                        bold: true,
                        size: SIZE_HEADER_MAIN,
                        color: "000000",
                      }),
                    ],
                  }),
                  new Paragraph({
                    spacing: { after: 20 },
                    children: [
                      new TextRun({
                        text: "Personalidad Jurídica de Derecho Público",
                        font: FONT_SERIF,
                        size: SIZE_HEADER_SUB,
                        color: "000000",
                      }),
                    ],
                  }),
                  new Paragraph({
                    spacing: { after: 20 },
                    children: [
                      new TextRun({
                        text: "Registro N°00043 del Ministerio de Justicia del 03/01/2001",
                        font: FONT_SERIF,
                        size: SIZE_HEADER_SUB,
                        color: "000000",
                      }),
                    ],
                  }),
                  new Paragraph({
                    spacing: { after: 0 },
                    children: [
                      new TextRun({
                        text: "Iglesia Villa Pulmahue",
                        font: FONT_SERIF,
                        size: SIZE_HEADER_SUB,
                        color: "000000",
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 200 },
        children: [],
      }),
    ],
  });
}

/**
 * Pie de página con numeración automática de páginas
 */
function createInstitutionalFooter() {
  return new Footer({
    children: [
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [
          new TextRun({
            children: [PageNumber.CURRENT],
            font: FONT_SERIF,
            size: 20,
            color: "000000",
          }),
        ],
      }),
    ],
  });
}

/**
 * Calcula las entradas de la Tabla de Contenido (Contenido) con numeración estimada de páginas
 * para tanto la Vista Previa como el índice con línea de puntos en el Word.
 */
export function buildTocEntries(reportData) {
  const entries = [];
  const semestreLabel = (reportData.semestre || "SEGUNDO SEMESTRE").toUpperCase();
  const anioLabel = reportData.anio || new Date().getFullYear();

  // I. ACTIVIDADES ESPIRITUALES
  entries.push({
    label: "I. ACTIVIDADES ESPIRITUALES",
    page: 1,
    level: 0,
  });
  entries.push({
    label: `RESUMEN ACTIVIDADES REALIZADAS ${semestreLabel} ${anioLabel}`,
    page: 1,
    level: 1,
  });

  const espirituales = Array.isArray(reportData.actividadesEspirituales)
    ? reportData.actividadesEspirituales
    : [];

  espirituales.forEach((act, idx) => {
    const estimatedPage = idx < 1 ? 1 : 2 + Math.floor((idx - 1) / 3);
    entries.push({
      label: (act.titulo || `ACTIVIDAD ESPIRITUAL ${idx + 1}`).toUpperCase(),
      page: estimatedPage,
      level: 2,
    });
  });

  const lastEspPage =
    espirituales.length > 1 ? 2 + Math.floor((espirituales.length - 1) / 3) : 2;

  // II. ACTIVIDADES MATERIALES
  entries.push({
    label: "II. ACTIVIDADES MATERIALES",
    page: lastEspPage,
    level: 0,
  });

  // III. BENEFICIOS (SÓLO SI CORRESPONDE)
  if (reportData.incluirBeneficios !== false) {
    entries.push({
      label: "III. BENEFICIOS (SÓLO SI CORRESPONDE)",
      page: lastEspPage,
      level: 0,
    });
  }

  // IV. RESUMEN TESORERÍA INTERNA
  entries.push({
    label: "IV. RESUMEN TESORERÍA INTERNA",
    page: lastEspPage,
    level: 0,
  });

  const ofrendas = Array.isArray(reportData.ofrendas) ? reportData.ofrendas : [];
  if (ofrendas.length > 0) {
    entries.push({
      label: "OFRENDAS",
      page: lastEspPage,
      level: 1,
    });
    ofrendas.forEach((ofr, idx) => {
      entries.push({
        label: (ofr.actividad || `ENSAYO DE CORO – ${ofr.fecha || idx + 1}`).toUpperCase(),
        page: lastEspPage,
        level: 2,
      });
    });
  }

  // V. OTRAS ACTIVIDADES (SÓLO SI CORRESPONDE)
  const nextPage = lastEspPage + 1;
  if (reportData.incluirOtrasActividades !== false) {
    entries.push({
      label: "V. OTRAS ACTIVIDADES (SÓLO SI CORRESPONDE)",
      page: nextPage,
      level: 0,
    });
    const otras = Array.isArray(reportData.otrasActividades)
      ? reportData.otrasActividades
      : [];
    if (otras.length > 0) {
      entries.push({
        label: (reportData.subtituloOtrasActividades || "ACTIVIDADES POR REALIZARSE").toUpperCase(),
        page: nextPage,
        level: 1,
      });
      otras.forEach((ot, idx) => {
        entries.push({
          label: (ot.titulo || `ACTIVIDAD ${idx + 1}`).toUpperCase(),
          page: nextPage,
          level: 2,
        });
      });
    }
  }

  return entries;
}

/**
 * Genera y descarga el archivo Word (.docx) con formato A4 formal idéntico al informe de referencia.
 */
export async function generateAndDownloadInformeWord(reportData) {
  const logoBytes = await fetchLogoBytes();

  const departamentoUpper = (
    reportData.departamento || "CORO INSTRUMENTAL"
  ).toUpperCase();
  const anioUpper = String(reportData.anio || new Date().getFullYear()).toUpperCase();
  const semestreUpper = (
    reportData.semestre || "SEGUNDO SEMESTRE"
  ).toUpperCase();

  const children = [];

  // =========================================================================
  // 1. TÍTULO PRINCIPAL CENTRADO ("INFORME" / "[DEPARTAMENTO] AÑO [AÑO]")
  // =========================================================================
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 60 },
      children: [
        new TextRun({
          text: "INFORME",
          font: FONT_SERIF,
          bold: true,
          size: SIZE_TITLE,
          color: "000000",
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 320 },
      children: [
        new TextRun({
          text: `${departamentoUpper} AÑO ${anioUpper}`,
          font: FONT_SERIF,
          bold: true,
          size: SIZE_TITLE,
          color: "000000",
        }),
      ],
    })
  );

  // =========================================================================
  // 2. TABLA DE CONTENIDO ("Contenido") CON PUNTOS GUÍA Y PÁGINAS
  // =========================================================================
  children.push(
    new Paragraph({
      spacing: { before: 120, after: 160 },
      children: [
        new TextRun({
          text: "Contenido",
          font: FONT_SERIF,
          bold: true,
          size: SIZE_HEADING,
          color: "000000",
        }),
      ],
    })
  );

  const tocEntries = buildTocEntries(reportData);
  tocEntries.forEach((entry) => {
    children.push(createTocEntryParagraph(entry.label, entry.page, entry.level));
  });

  // También incluimos soporte para actualización dinámica de campos en Word si el usuario pulsa F9
  if (reportData.usarCampoTocWord) {
    children.push(
      new TableOfContents("Contenido", {
        hyperlink: true,
        headingStyleRange: "1-3",
      })
    );
  }

  children.push(
    new Paragraph({
      spacing: { after: 320 },
      children: [],
    })
  );

  // =========================================================================
  // 3. SECCIÓN I. ACTIVIDADES ESPIRITUALES
  // =========================================================================
  children.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 240, after: 160 },
      children: [
        new TextRun({
          text: "I. ACTIVIDADES ESPIRITUALES",
          font: FONT_SERIF,
          bold: true,
          size: SIZE_HEADING,
          color: "000000",
        }),
      ],
    }),
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 220 },
      children: [
        new TextRun({
          text: `RESUMEN ACTIVIDADES REALIZADAS ${semestreUpper} ${anioUpper}`,
          font: FONT_SERIF,
          bold: true,
          underline: { type: UnderlineType.SINGLE, color: "000000" },
          size: SIZE_BODY,
          color: "000000",
        }),
      ],
    })
  );

  const espirituales = Array.isArray(reportData.actividadesEspirituales)
    ? reportData.actividadesEspirituales
    : [];

  if (espirituales.length === 0) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 240 },
        children: [
          new TextRun({
            text: "SIN ACTIVIDADES REGISTRADAS",
            font: FONT_SERIF,
            size: SIZE_BODY,
            color: "000000",
          }),
        ],
      })
    );
  } else {
    espirituales.forEach((act) => {
      // Título de cada actividad centrado y subrayado (ej. ENSAYO DE CORO – 28 DE JUNIO)
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_3,
          alignment: AlignmentType.CENTER,
          spacing: { before: 220, after: 140 },
          children: [
            new TextRun({
              text: (act.titulo || "ENSAYO DE CORO").toUpperCase(),
              font: FONT_SERIF,
              bold: true,
              underline: { type: UnderlineType.SINGLE, color: "000000" },
              size: SIZE_BODY,
              color: "000000",
            }),
          ],
        })
      );

      if (act.fecha) {
        children.push(
          new Paragraph({
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: `Fecha: ${act.fecha}`,
                font: FONT_SERIF,
                size: SIZE_BODY,
                color: "000000",
              }),
            ],
          })
        );
      }

      if (act.hora) {
        children.push(
          new Paragraph({
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: `Hora: ${act.hora}`,
                font: FONT_SERIF,
                size: SIZE_BODY,
                color: "000000",
              }),
            ],
          })
        );
      }

      if (act.predicador) {
        children.push(
          new Paragraph({
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: `Predicador / Responsable: ${act.predicador}`,
                font: FONT_SERIF,
                size: SIZE_BODY,
                color: "000000",
              }),
            ],
          })
        );
      }

      if (act.palabra) {
        children.push(
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { after: 80 },
            children: [
              new TextRun({
                text: `Palabra de Dios: ${act.palabra}`,
                font: FONT_SERIF,
                size: SIZE_BODY,
                color: "000000",
              }),
            ],
          })
        );
      }

      if (act.textoBiblico) {
        buildMultilineParagraphs(act.textoBiblico, {
          bullet: false,
          justified: true,
        }).forEach((p) => children.push(p));
      }

      if (act.oracionInicio) {
        children.push(
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { after: 80 },
            children: [
              new TextRun({
                text: act.oracionInicio,
                font: FONT_SERIF,
                size: SIZE_BODY,
                color: "000000",
              }),
            ],
          })
        );
      }

      if (act.desarrollo) {
        buildMultilineParagraphs(act.desarrollo, {
          bullet: false,
          justified: true,
        }).forEach((p) => children.push(p));
      }

      if (act.himnos) {
        children.push(
          new Paragraph({
            spacing: { before: 60, after: 60 },
            children: [
              new TextRun({
                text: "Himnos interpretados / preparados:",
                font: FONT_SERIF,
                size: SIZE_BODY,
                color: "000000",
              }),
            ],
          })
        );
        buildMultilineParagraphs(act.himnos, {
          bullet: true,
          justified: false,
        }).forEach((p) => children.push(p));
      }

      if (act.alabanzas) {
        children.push(
          new Paragraph({
            spacing: { before: 60, after: 60 },
            children: [
              new TextRun({
                text: "Se ensayan / cantan las alabanzas:",
                font: FONT_SERIF,
                size: SIZE_BODY,
                color: "000000",
              }),
            ],
          })
        );
        buildMultilineParagraphs(act.alabanzas, {
          bullet: true,
          justified: false,
        }).forEach((p) => children.push(p));
      }

      if (act.participantes) {
        children.push(
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: `Participantes / Asistencia: ${act.participantes}`,
                font: FONT_SERIF,
                size: SIZE_BODY,
                color: "000000",
              }),
            ],
          })
        );
      }

      if (act.oracionTermino) {
        children.push(
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { after: 80 },
            children: [
              new TextRun({
                text: act.oracionTermino,
                font: FONT_SERIF,
                size: SIZE_BODY,
                color: "000000",
              }),
            ],
          })
        );
      }

      if (act.observaciones) {
        buildMultilineParagraphs(act.observaciones, {
          bullet: false,
          justified: true,
        }).forEach((p) => children.push(p));
      }

      children.push(
        new Paragraph({
          spacing: { after: 120 },
          children: [],
        })
      );
    });
  }

  // =========================================================================
  // 4. SECCIÓN II. ACTIVIDADES MATERIALES
  // =========================================================================
  children.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 260, after: 140 },
      children: [
        new TextRun({
          text: "II. ACTIVIDADES MATERIALES",
          font: FONT_SERIF,
          bold: true,
          size: SIZE_HEADING,
          color: "000000",
        }),
      ],
    })
  );

  const materiales = Array.isArray(reportData.actividadesMateriales)
    ? reportData.actividadesMateriales
    : [];

  if (reportData.sinActividadesMateriales || materiales.length === 0) {
    children.push(
      new Paragraph({
        spacing: { after: 200 },
        children: [
          new TextRun({
            text: "SIN ACTIVIDADES",
            font: FONT_SERIF,
            size: SIZE_BODY,
            color: "000000",
          }),
        ],
      })
    );
  } else {
    materiales.forEach((mat) => {
      children.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 160, after: 100 },
          children: [
            new TextRun({
              text: (mat.nombre || "ACTIVIDAD MATERIAL").toUpperCase(),
              font: FONT_SERIF,
              bold: true,
              underline: { type: UnderlineType.SINGLE, color: "000000" },
              size: SIZE_BODY,
              color: "000000",
            }),
          ],
        })
      );

      if (mat.fecha) {
        children.push(
          new Paragraph({
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: `Fecha: ${mat.fecha}`,
                font: FONT_SERIF,
                size: SIZE_BODY,
                color: "000000",
              }),
            ],
          })
        );
      }

      if (mat.descripcion) {
        buildMultilineParagraphs(mat.descripcion).forEach((p) => children.push(p));
      }

      if (mat.materiales) {
        children.push(
          new Paragraph({
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: `Materiales utilizados: ${mat.materiales}`,
                font: FONT_SERIF,
                size: SIZE_BODY,
                color: "000000",
              }),
            ],
          })
        );
      }

      if (Number(mat.gastos) > 0) {
        children.push(
          new Paragraph({
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: `Gastos asociados: ${formatCLP(mat.gastos)}`,
                font: FONT_SERIF,
                size: SIZE_BODY,
                color: "000000",
              }),
            ],
          })
        );
      }

      if (mat.observaciones) {
        buildMultilineParagraphs(mat.observaciones).forEach((p) => children.push(p));
      }
    });
  }

  // =========================================================================
  // 5. SECCIÓN III. BENEFICIOS (SÓLO SI CORRESPONDE)
  // =========================================================================
  if (reportData.incluirBeneficios !== false) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 260, after: 140 },
        children: [
          new TextRun({
            text: "III. BENEFICIOS (SÓLO SI CORRESPONDE)",
            font: FONT_SERIF,
            bold: true,
            size: SIZE_HEADING,
            color: "000000",
          }),
        ],
      })
    );

    const beneficios = Array.isArray(reportData.beneficios) ? reportData.beneficios : [];
    if (beneficios.length === 0) {
      children.push(
        new Paragraph({
          spacing: { after: 180 },
          children: [
            new TextRun({
              text: "SIN BENEFICIOS REGISTRADOS",
              font: FONT_SERIF,
              size: SIZE_BODY,
              color: "000000",
            }),
          ],
        })
      );
    } else {
      beneficios.forEach((ben) => {
        children.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 140, after: 80 },
            children: [
              new TextRun({
                text: (ben.descripcion || "BENEFICIO").toUpperCase(),
                font: FONT_SERIF,
                bold: true,
                underline: { type: UnderlineType.SINGLE, color: "000000" },
                size: SIZE_BODY,
                color: "000000",
              }),
            ],
          })
        );
        if (ben.fecha) {
          children.push(
            new Paragraph({
              spacing: { after: 60 },
              children: [
                new TextRun({
                  text: `Fecha: ${ben.fecha}`,
                  font: FONT_SERIF,
                  size: SIZE_BODY,
                  color: "000000",
                }),
              ],
            })
          );
        }
        if (Number(ben.monto) > 0) {
          children.push(
            new Paragraph({
              spacing: { after: 60 },
              children: [
                new TextRun({
                  text: `Monto obtenido: ${formatCLP(ben.monto)}.`,
                  font: FONT_SERIF,
                  size: SIZE_BODY,
                  color: "000000",
                }),
              ],
            })
          );
        }
        if (ben.observaciones) {
          buildMultilineParagraphs(ben.observaciones).forEach((p) => children.push(p));
        }
      });
    }
  }

  // =========================================================================
  // 6. SECCIÓN IV. RESUMEN TESORERÍA INTERNA
  // =========================================================================
  children.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 260, after: 140 },
      children: [
        new TextRun({
          text: "IV. RESUMEN TESORERÍA INTERNA",
          font: FONT_SERIF,
          bold: true,
          size: SIZE_HEADING,
          color: "000000",
        }),
      ],
    }),
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      alignment: AlignmentType.CENTER,
      spacing: { before: 100, after: 180 },
      children: [
        new TextRun({
          text: "OFRENDAS",
          font: FONT_SERIF,
          bold: true,
          underline: { type: UnderlineType.SINGLE, color: "000000" },
          size: SIZE_BODY,
          color: "000000",
        }),
      ],
    })
  );

  const ofrendas = Array.isArray(reportData.ofrendas) ? reportData.ofrendas : [];
  const gastosTesoreria = Array.isArray(reportData.gastosTesoreria)
    ? reportData.gastosTesoreria
    : [];

  const totalOfrendas = ofrendas.reduce((acc, item) => acc + (Number(item.monto) || 0), 0);
  const totalGastos = gastosTesoreria.reduce(
    (acc, item) => acc + (Number(item.monto) || 0),
    0
  );
  const saldoFinal = totalOfrendas - totalGastos;

  if (ofrendas.length === 0) {
    children.push(
      new Paragraph({
        spacing: { after: 140 },
        children: [
          new TextRun({
            text: "Sin ofrendas registradas en el período.",
            font: FONT_SERIF,
            size: SIZE_BODY,
            color: "000000",
          }),
        ],
      })
    );
  } else {
    ofrendas.forEach((ofr) => {
      const tituloOfr = (
        ofr.actividad || `ENSAYO DE CORO – ${ofr.fecha || ""}`
      ).toUpperCase();

      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_3,
          alignment: AlignmentType.CENTER,
          spacing: { before: 160, after: 100 },
          children: [
            new TextRun({
              text: tituloOfr,
              font: FONT_SERIF,
              bold: true,
              underline: { type: UnderlineType.SINGLE, color: "000000" },
              size: SIZE_BODY,
              color: "000000",
            }),
          ],
        }),
        new Paragraph({
          spacing: { after: 120 },
          children: [
            new TextRun({
              text:
                ofr.detalle ||
                `La ofrenda recibida de este día es ${formatCLP(ofr.monto)}.`,
              font: FONT_SERIF,
              size: SIZE_BODY,
              color: "000000",
            }),
          ],
        })
      );
    });
  }

  children.push(
    new Paragraph({
      spacing: { before: 140, after: gastosTesoreria.length > 0 ? 120 : 220 },
      children: [
        new TextRun({
          text: `TOTAL DE OFRENDAS = ${formatCLP(totalOfrendas)}`,
          font: FONT_SERIF,
          bold: true,
          size: SIZE_BODY,
          color: "000000",
        }),
      ],
    })
  );

  if (gastosTesoreria.length > 0) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 160, after: 120 },
        children: [
          new TextRun({
            text: "GASTOS / EGRESOS",
            font: FONT_SERIF,
            bold: true,
            underline: { type: UnderlineType.SINGLE, color: "000000" },
            size: SIZE_BODY,
            color: "000000",
          }),
        ],
      })
    );

    gastosTesoreria.forEach((g) => {
      children.push(
        new Paragraph({
          spacing: { after: 80 },
          children: [
            new TextRun({
              text: `${g.concepto || "Gasto"}${g.fecha ? ` (${g.fecha})` : ""}: ${formatCLP(
                g.monto
              )}.`,
              font: FONT_SERIF,
              size: SIZE_BODY,
              color: "000000",
            }),
          ],
        })
      );
    });

    children.push(
      new Paragraph({
        spacing: { before: 100, after: 80 },
        children: [
          new TextRun({
            text: `TOTAL DE GASTOS = ${formatCLP(totalGastos)}`,
            font: FONT_SERIF,
            bold: true,
            size: SIZE_BODY,
            color: "000000",
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 220 },
        children: [
          new TextRun({
            text: `SALDO FINAL EN TESORERÍA = ${formatCLP(saldoFinal)}`,
            font: FONT_SERIF,
            bold: true,
            size: SIZE_BODY,
            color: "000000",
          }),
        ],
      })
    );
  }

  // =========================================================================
  // 7. SECCIÓN V. OTRAS ACTIVIDADES (SÓLO SI CORRESPONDE)
  // =========================================================================
  if (reportData.incluirOtrasActividades !== false) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 260, after: 140 },
        children: [
          new TextRun({
            text: "V. OTRAS ACTIVIDADES (SÓLO SI CORRESPONDE)",
            font: FONT_SERIF,
            bold: true,
            size: SIZE_HEADING,
            color: "000000",
          }),
        ],
      })
    );

    const otras = Array.isArray(reportData.otrasActividades)
      ? reportData.otrasActividades
      : [];

    if (otras.length === 0) {
      children.push(
        new Paragraph({
          spacing: { after: 200 },
          children: [
            new TextRun({
              text: "SIN OTRAS ACTIVIDADES REGISTRADAS",
              font: FONT_SERIF,
              size: SIZE_BODY,
              color: "000000",
            }),
          ],
        })
      );
    } else {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          alignment: AlignmentType.CENTER,
          spacing: { before: 100, after: 180 },
          children: [
            new TextRun({
              text: (
                reportData.subtituloOtrasActividades || "ACTIVIDADES POR REALIZARSE"
              ).toUpperCase(),
              font: FONT_SERIF,
              bold: true,
              underline: { type: UnderlineType.SINGLE, color: "000000" },
              size: SIZE_BODY,
              color: "000000",
            }),
          ],
        })
      );

      otras.forEach((ot) => {
        children.push(
          new Paragraph({
            heading: HeadingLevel.HEADING_3,
            alignment: AlignmentType.CENTER,
            spacing: { before: 200, after: 120 },
            children: [
              new TextRun({
                text: (ot.titulo || "ACTIVIDAD").toUpperCase(),
                font: FONT_SERIF,
                bold: true,
                underline: { type: UnderlineType.SINGLE, color: "000000" },
                size: SIZE_BODY,
                color: "000000",
              }),
            ],
          })
        );

        if (ot.fecha) {
          children.push(
            new Paragraph({
              spacing: { after: 60 },
              children: [
                new TextRun({
                  text: `Fecha: ${ot.fecha}`,
                  font: FONT_SERIF,
                  size: SIZE_BODY,
                  color: "000000",
                }),
              ],
            })
          );
        }

        if (ot.hora) {
          children.push(
            new Paragraph({
              spacing: { after: 60 },
              children: [
                new TextRun({
                  text: `Hora: ${ot.hora}`,
                  font: FONT_SERIF,
                  size: SIZE_BODY,
                  color: "000000",
                }),
              ],
            })
          );
        }

        if (ot.proposito) {
          children.push(
            new Paragraph({
              alignment: AlignmentType.JUSTIFIED,
              spacing: { after: 80 },
              children: [
                new TextRun({
                  text: `Propósito: ${ot.proposito}`,
                  font: FONT_SERIF,
                  size: SIZE_BODY,
                  color: "000000",
                }),
              ],
            })
          );
        }

        if (ot.descripcion) {
          buildMultilineParagraphs(ot.descripcion).forEach((p) => children.push(p));
        }

        if (ot.invitados) {
          children.push(
            new Paragraph({
              spacing: { before: 80, after: 60 },
              children: [
                new TextRun({
                  text: "Departamentos o iglesias invitadas:",
                  font: FONT_SERIF,
                  size: SIZE_BODY,
                  color: "000000",
                }),
              ],
            })
          );
          buildMultilineParagraphs(ot.invitados, {
            bullet: true,
            justified: false,
          }).forEach((p) => children.push(p));
        }

        if (ot.ordenServicio) {
          children.push(
            new Paragraph({
              spacing: { before: 80, after: 60 },
              children: [
                new TextRun({
                  text: "Orden del servicio (REFERENCIA):",
                  font: FONT_SERIF,
                  underline: { type: UnderlineType.SINGLE, color: "000000" },
                  size: SIZE_BODY,
                  color: "000000",
                }),
              ],
            })
          );
          buildMultilineParagraphs(ot.ordenServicio, {
            bullet: true,
            justified: false,
          }).forEach((p) => children.push(p));
        }

        if (ot.observaciones) {
          buildMultilineParagraphs(ot.observaciones, {
            bullet: false,
            justified: true,
          }).forEach((p) => children.push(p));
        }
      });
    }
  }

  // =========================================================================
  // 8. BLOQUE DE FIRMAS AL FINAL DEL DOCUMENTO
  //    FIRMA                             FIRMA
  //    TESORERO                          JEFE INSTITUCIÓN
  //    (SÓLO SI CORRESPONDE)
  // =========================================================================
  const noBorder = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };

  children.push(
    new Paragraph({
      spacing: { before: 720, after: 200 },
      children: [],
    }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: {
        top: noBorder,
        bottom: noBorder,
        left: noBorder,
        right: noBorder,
        insideHorizontal: noBorder,
        insideVertical: noBorder,
      },
      rows: [
        new TableRow({
          children: [
            // Columna Izquierda: FIRMA TESORERO
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              borders: {
                top: noBorder,
                bottom: noBorder,
                left: noBorder,
                right: noBorder,
              },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 80 },
                  children: [
                    new TextRun({
                      text: "___________________________",
                      font: FONT_SERIF,
                      size: SIZE_BODY,
                      color: "000000",
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 40 },
                  children: [
                    new TextRun({
                      text: "FIRMA",
                      font: FONT_SERIF,
                      bold: true,
                      size: SIZE_BODY,
                      color: "000000",
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 40 },
                  children: [
                    new TextRun({
                      text: (reportData.cargoFirmaIzquierda || "TESORERO").toUpperCase(),
                      font: FONT_SERIF,
                      bold: true,
                      size: SIZE_BODY,
                      color: "000000",
                    }),
                  ],
                }),
                ...(reportData.nombreFirmaIzquierda
                  ? [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 40 },
                        children: [
                          new TextRun({
                            text: reportData.nombreFirmaIzquierda,
                            font: FONT_SERIF,
                            size: SIZE_HEADER_SUB,
                            color: "000000",
                          }),
                        ],
                      }),
                    ]
                  : []),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: "(SÓLO SI CORRESPONDE)",
                      font: FONT_SERIF,
                      size: 18,
                      color: "000000",
                    }),
                  ],
                }),
              ],
            }),

            // Columna Derecha: FIRMA JEFE INSTITUCIÓN
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              borders: {
                top: noBorder,
                bottom: noBorder,
                left: noBorder,
                right: noBorder,
              },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 80 },
                  children: [
                    new TextRun({
                      text: "___________________________",
                      font: FONT_SERIF,
                      size: SIZE_BODY,
                      color: "000000",
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 40 },
                  children: [
                    new TextRun({
                      text: "FIRMA",
                      font: FONT_SERIF,
                      bold: true,
                      size: SIZE_BODY,
                      color: "000000",
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 40 },
                  children: [
                    new TextRun({
                      text: (
                        reportData.cargoFirmaDerecha || "JEFE INSTITUCIÓN"
                      ).toUpperCase(),
                      font: FONT_SERIF,
                      bold: true,
                      size: SIZE_BODY,
                      color: "000000",
                    }),
                  ],
                }),
                ...(reportData.nombreFirmaDerecha
                  ? [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 40 },
                        children: [
                          new TextRun({
                            text: reportData.nombreFirmaDerecha,
                            font: FONT_SERIF,
                            size: SIZE_HEADER_SUB,
                            color: "000000",
                          }),
                        ],
                      }),
                    ]
                  : []),
              ],
            }),
          ],
        }),
      ],
    })
  );

  // Construimos el Documento Word A4 con márgenes formales
  const doc = new Document({
    features: {
      updateFields: true,
    },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 11906, // A4 (210mm)
              height: 16838, // A4 (297mm)
            },
            margin: {
              top: 1440, // 2.54 cm
              right: 1440,
              bottom: 1440,
              left: 1440,
              header: 720,
              footer: 720,
            },
          },
        },
        headers: {
          default: createInstitutionalHeader(logoBytes),
        },
        footers: {
          default: createInstitutionalFooter(),
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const safeDept = departamentoUpper
    .replace(/[^A-Z0-9ÁÉÍÓÚÑ\s_-]/gi, "")
    .trim()
    .replace(/\s+/g, "_");
  const safeSem = semestreUpper
    .replace(/[^A-Z0-9ÁÉÍÓÚÑ\s_-]/gi, "")
    .trim()
    .replace(/\s+/g, "_");

  const fileName = `Informe_${safeDept}_${anioUpper}_${safeSem}.docx`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 4000);

  return fileName;
}

