import React, { useState, useEffect, useMemo } from "react";
import {
  collection,
  doc,
  setDoc,
  getDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../../firebase";
import {
  FileText,
  Download,
  Save,
  Eye,
  Edit3,
  Plus,
  Trash2,
  RefreshCw,
  X,
} from "lucide-react";
import {
  formatFullDateLabel,
  DEFAULT_REHEARSAL_TIME,
} from "./coroUtils";
import {
  generateAndDownloadInformeWord,
  buildTocEntries,
  formatCLP,
} from "./informeWordBuilder";

const EMPTY_SPIRITUAL = {
  id: "",
  titulo: "",
  fecha: "",
  hora: "",
  predicador: "",
  palabra: "",
  textoBiblico: "",
  oracionInicio: "",
  desarrollo: "",
  himnos: "",
  alabanzas: "",
  participantes: "",
  oracionTermino: "",
  observaciones: "",
};

const EMPTY_MATERIAL = {
  id: "",
  nombre: "",
  fecha: "",
  descripcion: "",
  materiales: "",
  gastos: "",
  observaciones: "",
};

const EMPTY_BENEFICIO = {
  id: "",
  descripcion: "",
  fecha: "",
  monto: "",
  observaciones: "",
};

const EMPTY_OFRENDA = {
  id: "",
  actividad: "",
  fecha: "",
  monto: "",
  detalle: "",
};

const EMPTY_GASTO = {
  id: "",
  concepto: "",
  fecha: "",
  monto: "",
};

const EMPTY_OTRA_ACTIVIDAD = {
  id: "",
  titulo: "",
  fecha: "por confirmar",
  hora: "por confirmar",
  proposito: "",
  descripcion: "",
  invitados: "",
  ordenServicio: "",
  observaciones: "",
};

export default function InformeSemestralGenerator() {
  const currentYear = new Date().getFullYear();

  // Modo: 'editar' | 'vista_previa'
  const [viewMode, setViewMode] = useState("editar");

  // Datos reales desde Firestore (Ensayos y Programaciones de Cultos)
  const [ensayosDB, setEnsayosDB] = useState([]);
  const [programacionesDB, setProgramacionesDB] = useState([]);

  // Rango de fechas para importar desde el sistema
  const [importDesde, setImportDesde] = useState(`${currentYear}-01-01`);
  const [importHasta, setImportHasta] = useState(`${currentYear}-12-31`);

  // Estado general del Informe Semestral
  const [reportData, setReportData] = useState({
    departamento: "CORO INSTRUMENTAL",
    anio: String(currentYear),
    semestre: "SEGUNDO SEMESTRE",
    actividadesEspirituales: [],
    sinActividadesMateriales: true,
    actividadesMateriales: [],
    incluirBeneficios: true,
    beneficios: [],
    ofrendas: [],
    gastosTesoreria: [],
    incluirOtrasActividades: true,
    subtituloOtrasActividades: "ACTIVIDADES POR REALIZARSE",
    otrasActividades: [],
    cargoFirmaIzquierda: "TESORERO",
    nombreFirmaIzquierda: "",
    cargoFirmaDerecha: "JEFE INSTITUCIÓN",
    nombreFirmaDerecha: "",
  });

  const [generating, setGenerating] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  // Suscripción a ensayos y programaciones de cultos para vinculación automática
  useEffect(() => {
    const unsubEnsayos = onSnapshot(
      query(collection(db, "coro_ensayos"), orderBy("fecha", "asc")),
      (snap) => {
        setEnsayosDB(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => console.error("Error cargando ensayos para informe:", err)
    );

    const unsubProgs = onSnapshot(
      query(collection(db, "coro_programaciones"), orderBy("fecha", "asc")),
      (snap) => {
        setProgramacionesDB(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => console.error("Error cargando cultos para informe:", err)
    );

    return () => {
      unsubEnsayos();
      unsubProgs();
    };
  }, []);

  // Cargar último borrador guardado en Firestore si existe
  useEffect(() => {
    async function loadSavedDraft() {
      try {
        const snap = await getDoc(doc(db, "coro_informes", "borrador_actual"));
        if (snap.exists()) {
          const data = snap.data();
          setReportData((prev) => ({
            ...prev,
            ...data,
          }));
        }
      } catch (err) {
        console.warn("No se pudo cargar borrador previo de informe:", err);
      }
    }
    loadSavedDraft();
  }, []);

  const showTempFeedback = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback({ type: "", text: "" }), 5000);
  };

  // Vinculación con los datos reales del sitio web (Ensayos, Devocionales, Himnos, Alabanzas, Asistencias)
  // Sin inventar datos que no estén registrados.
  const handleImportFromSystem = () => {
    const filteredEnsayos = ensayosDB.filter((e) => {
      const f = e.fecha || "";
      if (importDesde && f < importDesde) return false;
      if (importHasta && f > importHasta) return false;
      return true;
    });

    const filteredCultos = programacionesDB.filter((p) => {
      const f = p.fecha || "";
      if (importDesde && f < importDesde) return false;
      if (importHasta && f > importHasta) return false;
      return true;
    });

    if (filteredEnsayos.length === 0 && filteredCultos.length === 0) {
      showTempFeedback(
        "error",
        "No se encontraron ensayos ni cultos registrados en el rango de fechas seleccionado."
      );
      return;
    }

    const importedActivities = [];

    filteredEnsayos.forEach((ensayo) => {
      const fechaLabel = formatFullDateLabel(ensayo.fecha);
      const himnosLines = Array.isArray(ensayo.himnos)
        ? ensayo.himnos
            .map(
              (h) =>
                `${h.numero ? `Himno N.º ${h.numero} - ` : ""}${h.titulo || ""}${
                  h.observaciones ? ` (${h.observaciones})` : ""
                }`
            )
            .filter(Boolean)
            .join("\n")
        : "";

      const alabanzasLines = Array.isArray(ensayo.alabanzas)
        ? ensayo.alabanzas
            .map(
              (a) =>
                `${a.titulo || ""}${a.responsable ? ` · Solista/Resp: ${a.responsable}` : ""}${
                  a.observaciones ? ` (${a.observaciones})` : ""
                }`
            )
            .filter(Boolean)
            .join("\n")
        : "";

      const presentes =
        ensayo.presentesCount ??
        (Array.isArray(ensayo.registros)
          ? ensayo.registros.filter((r) => r.presente).length
          : 0);
      const total =
        ensayo.totalCoristas ??
        (Array.isArray(ensayo.registros) ? ensayo.registros.length : 0);

      importedActivities.push({
        id: `esp_ens_${ensayo.id}`,
        titulo: `ENSAYO DE CORO – ${fechaLabel.toUpperCase()}`,
        fecha: fechaLabel,
        hora: ensayo.hora || DEFAULT_REHEARSAL_TIME,
        predicador:
          ensayo.devocionalEncargado || ensayo.devocional?.encargado || "",
        palabra:
          ensayo.devocionalTema ||
          ensayo.devocionalCita ||
          ensayo.devocional?.tema ||
          ensayo.devocional?.cita ||
          "",
        textoBiblico: "",
        oracionInicio: "",
        desarrollo:
          ensayo.devocionalObservaciones ||
          ensayo.devocionalMensaje ||
          ensayo.devocional?.observaciones ||
          ensayo.devocional?.mensaje ||
          "",
        himnos: himnosLines,
        alabanzas: alabanzasLines,
        participantes:
          total > 0
            ? `${presentes} coristas presentes de ${total} convocados (${
                ensayo.porcentajeAsistencia ?? Math.round((presentes / total) * 100)
              }% de asistencia).`
            : "",
        oracionTermino: "",
        observaciones: ensayo.observaciones || "",
      });
    });

    filteredCultos.forEach((culto) => {
      const fechaLabel = formatFullDateLabel(culto.fecha);
      const himnosLines = Array.isArray(culto.himnos)
        ? culto.himnos
            .map(
              (h) =>
                `${h.numero ? `Himno N.º ${h.numero} - ` : ""}${h.titulo || ""}`
            )
            .filter(Boolean)
            .join("\n")
        : "";

      const alabanzasLines = Array.isArray(culto.alabanzas)
        ? culto.alabanzas
            .map(
              (a) =>
                `${a.titulo || ""}${a.responsable ? ` (${a.responsable})` : ""}`
            )
            .filter(Boolean)
            .join("\n")
        : "";

      importedActivities.push({
        id: `esp_cul_${culto.id}`,
        titulo: `${(culto.tipoCulto || "CULTO GENERAL").toUpperCase()} – ${fechaLabel.toUpperCase()}`,
        fecha: fechaLabel,
        hora: "",
        predicador: "",
        palabra: "",
        textoBiblico: "",
        oracionInicio: "",
        desarrollo: "",
        himnos: himnosLines,
        alabanzas: alabanzasLines,
        participantes: "",
        oracionTermino: "",
        observaciones: culto.observaciones || "",
      });
    });

    setReportData((prev) => ({
      ...prev,
      actividadesEspirituales: importedActivities,
    }));

    showTempFeedback(
      "success",
      `Se recuperaron ${filteredEnsayos.length} ensayos y ${filteredCultos.length} programaciones de cultos desde la base de datos. Puede revisar y editar cada registro antes de generar el Word.`
    );
  };

  // Guardar borrador en Firestore
  const handleSaveDraft = async () => {
    setSavingDraft(true);
    try {
      await setDoc(
        doc(db, "coro_informes", "borrador_actual"),
        {
          ...reportData,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      showTempFeedback("success", "Borrador del informe guardado correctamente.");
    } catch (err) {
      console.error("Error guardando borrador:", err);
      showTempFeedback("error", "No se pudo guardar el borrador del informe.");
    } finally {
      setSavingDraft(false);
    }
  };

  // Generar y descargar el archivo .docx
  const handleGenerateWord = async () => {
    setGenerating(true);
    try {
      const fileName = await generateAndDownloadInformeWord(reportData);
      showTempFeedback(
        "success",
        `Documento Word «${fileName}» generado y descargado correctamente.`
      );
    } catch (err) {
      console.error("Error generando documento Word:", err);
      showTempFeedback(
        "error",
        "Ocurrió un error al construir el archivo Word (.docx)."
      );
    } finally {
      setGenerating(false);
    }
  };

  // Helpers para manipular arreglos del formulario
  const addListItem = (listKey, template) => {
    setReportData((prev) => ({
      ...prev,
      [listKey]: [
        ...(prev[listKey] || []),
        { ...template, id: `${listKey}_${Date.now()}` },
      ],
    }));
  };

  const updateListItem = (listKey, index, field, value) => {
    setReportData((prev) => ({
      ...prev,
      [listKey]: prev[listKey].map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      ),
    }));
  };

  const removeListItem = (listKey, index) => {
    setReportData((prev) => ({
      ...prev,
      [listKey]: prev[listKey].filter((_, i) => i !== index),
    }));
  };

  // Cálculos automáticos de Tesorería Interna
  const totalOfrendas = useMemo(
    () =>
      (reportData.ofrendas || []).reduce(
        (acc, item) => acc + (Number(item.monto) || 0),
        0
      ),
    [reportData.ofrendas]
  );

  const totalGastos = useMemo(
    () =>
      (reportData.gastosTesoreria || []).reduce(
        (acc, item) => acc + (Number(item.monto) || 0),
        0
      ),
    [reportData.gastosTesoreria]
  );

  const saldoFinal = totalOfrendas - totalGastos;
  const tocEntries = useMemo(() => buildTocEntries(reportData), [reportData]);

  return (
    <div className="space-y-6">
      {/* Barra Superior de Acciones del Generador */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 sm:p-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#2A5FA0]">
            Documento Institucional · Formato Oficial Word (.docx)
          </span>
          <h2 className="text-lg sm:text-xl font-bold text-[#1B2A47] mt-0.5 flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#2A5FA0]" />
            <span>Generador de Informes Semestrales</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Genera el informe oficial en formato A4 con el encabezado institucional de IMPCH Villa
            Pulmahue, índice con puntos guía, secciones en numeración romana, tesorería y firmas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() =>
              setViewMode((prev) => (prev === "editar" ? "vista_previa" : "editar"))
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#F1F5FA] hover:bg-[#1B2A47] text-[#1B2A47] hover:text-white border border-[#2A5FA0]/25 text-xs font-semibold transition-colors"
          >
            {viewMode === "editar" ? (
              <>
                <Eye className="w-4 h-4" />
                <span>Vista Previa del Documento</span>
              </>
            ) : (
              <>
                <Edit3 className="w-4 h-4" />
                <span>Editar Información</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleSaveDraft}
            disabled={savingDraft}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white hover:bg-slate-50 text-[#1B2A47] border border-slate-300 text-xs font-semibold transition-colors disabled:opacity-50"
          >
            <Save className="w-4 h-4 text-[#2A5FA0]" />
            <span>{savingDraft ? "Guardando..." : "Guardar Borrador"}</span>
          </button>

          <button
            type="button"
            onClick={handleGenerateWord}
            disabled={generating}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs font-bold uppercase tracking-wider shadow-xs transition-colors disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>
              {generating ? "Generando Word..." : "GENERAR INFORME WORD"}
            </span>
          </button>
        </div>
      </div>

      {feedback.text && (
        <div
          className={`px-4 py-3 rounded-lg text-xs sm:text-sm font-medium border flex items-center justify-between ${
            feedback.type === "error"
              ? "bg-red-50 text-red-700 border-red-200"
              : "bg-[#F1F5FA] text-[#1B2A47] border-[#2A5FA0]/30"
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback({ type: "", text: "" })}
            className="text-slate-400 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {viewMode === "editar" ? (
        /* =====================================================================
           MODO EDICIÓN: FORMULARIO ESTRUCTURADO POR SECCIONES ROMANAS (I a V)
           ===================================================================== */
        <div className="space-y-6">
          {/* Bloque de Vinculación con Datos del Sitio Web (Ensayos y Cultos en Firestore) */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#1B2A47]">
                  Datos Generales y Recuperación desde el Sistema
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Seleccione el período para importar automáticamente los ensayos, devocionales,
                  himnos, alabanzas y asistencias registradas en la plataforma.
                </p>
              </div>

              <div className="flex flex-wrap items-end gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Desde
                  </label>
                  <input
                    type="date"
                    value={importDesde}
                    onChange={(e) => setImportDesde(e.target.value)}
                    className="px-3 py-1.5 text-xs bg-[#F8FAFC] border border-slate-300 rounded-lg text-[#1B2A47] font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Hasta
                  </label>
                  <input
                    type="date"
                    value={importHasta}
                    onChange={(e) => setImportHasta(e.target.value)}
                    className="px-3 py-1.5 text-xs bg-[#F8FAFC] border border-slate-300 rounded-lg text-[#1B2A47] font-semibold"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleImportFromSystem}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2A5FA0] hover:bg-[#1B2A47] text-white text-xs font-semibold transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Cargar Ensayos y Cultos del Período</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                  Nombre del Departamento
                </label>
                <input
                  type="text"
                  value={reportData.departamento}
                  onChange={(e) =>
                    setReportData({ ...reportData, departamento: e.target.value })
                  }
                  placeholder="Ej. CORO INSTRUMENTAL / CORO JUVENIL"
                  className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-lg text-[#1B2A47] font-semibold focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                />
              </div>

              <div className="w-full sm:w-44">
                <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                  Año del Informe
                </label>
                <input
                  type="text"
                  value={reportData.anio}
                  onChange={(e) =>
                    setReportData({ ...reportData, anio: e.target.value })
                  }
                  placeholder="Ej. 2026"
                  className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-lg text-[#1B2A47] font-semibold focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                />
              </div>

              <div className="w-full sm:w-64">
                <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                  Semestre / Período
                </label>
                <select
                  value={reportData.semestre}
                  onChange={(e) =>
                    setReportData({ ...reportData, semestre: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-lg text-[#1B2A47] font-semibold focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                >
                  <option value="PRIMER SEMESTRE">PRIMER SEMESTRE</option>
                  <option value="SEGUNDO SEMESTRE">SEGUNDO SEMESTRE</option>
                  <option value="ANUAL">ANUAL</option>
                </select>
              </div>
            </div>
          </div>

          {/* SECCIÓN I. ACTIVIDADES ESPIRITUALES */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#1B2A47]">
                  I. ACTIVIDADES ESPIRITUALES ({reportData.actividadesEspirituales.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Resumen de ensayos, cultos y actividades espirituales realizadas en el semestre.
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  addListItem("actividadesEspirituales", {
                    ...EMPTY_SPIRITUAL,
                    titulo: "ENSAYO DE CORO – ",
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs font-semibold transition-colors self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar Actividad Espiritual</span>
              </button>
            </div>

            {reportData.actividadesEspirituales.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center bg-[#F8FAFC] rounded-lg border border-dashed border-slate-200">
                No hay actividades espirituales agregadas. Pulse «Cargar Ensayos y Cultos del
                Período» arriba o «Agregar Actividad Espiritual».
              </p>
            ) : (
              <div className="space-y-4">
                {reportData.actividadesEspirituales.map((act, idx) => (
                  <div
                    key={act.id || idx}
                    className="p-4 sm:p-5 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-3.5"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#2A5FA0]">
                        Actividad Espiritual #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          removeListItem("actividadesEspirituales", idx)
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Quitar</span>
                      </button>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <div className="flex-1">
                        <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                          Nombre / Título de la Actividad (Centrado y subrayado en el Word)
                        </label>
                        <input
                          type="text"
                          value={act.titulo}
                          onChange={(e) =>
                            updateListItem(
                              "actividadesEspirituales",
                              idx,
                              "titulo",
                              e.target.value
                            )
                          }
                          placeholder="Ej. ENSAYO DE CORO – SÁBADO 28 DE NOVIEMBRE"
                          className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg text-[#1B2A47] font-bold"
                        />
                      </div>

                      <div className="w-full sm:w-44">
                        <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                          Fecha
                        </label>
                        <input
                          type="text"
                          value={act.fecha}
                          onChange={(e) =>
                            updateListItem(
                              "actividadesEspirituales",
                              idx,
                              "fecha",
                              e.target.value
                            )
                          }
                          placeholder="Ej. Sábado 28/11/2026"
                          className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg text-[#1B2A47]"
                        />
                      </div>

                      <div className="w-full sm:w-32">
                        <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                          Hora
                        </label>
                        <input
                          type="text"
                          value={act.hora}
                          onChange={(e) =>
                            updateListItem(
                              "actividadesEspirituales",
                              idx,
                              "hora",
                              e.target.value
                            )
                          }
                          placeholder="Ej. 17:30"
                          className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg text-[#1B2A47]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <div className="flex-1">
                        <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                          Predicador o Responsable (Si corresponde)
                        </label>
                        <input
                          type="text"
                          value={act.predicador}
                          onChange={(e) =>
                            updateListItem(
                              "actividadesEspirituales",
                              idx,
                              "predicador",
                              e.target.value
                            )
                          }
                          placeholder="Nombre del hermano(a)..."
                          className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg text-[#1B2A47]"
                        />
                      </div>

                      <div className="flex-1">
                        <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                          Palabra de Dios / Versículo Bíblico
                        </label>
                        <input
                          type="text"
                          value={act.palabra}
                          onChange={(e) =>
                            updateListItem(
                              "actividadesEspirituales",
                              idx,
                              "palabra",
                              e.target.value
                            )
                          }
                          placeholder="Ej. Salmos 150:6"
                          className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg text-[#1B2A47]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <div className="flex-1">
                        <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                          Desarrollo de la actividad / Texto bíblico / Oración inicial
                        </label>
                        <textarea
                          rows={2}
                          value={act.desarrollo}
                          onChange={(e) =>
                            updateListItem(
                              "actividadesEspirituales",
                              idx,
                              "desarrollo",
                              e.target.value
                            )
                          }
                          placeholder="Ej. Se empieza ensayo de coro con el versículo... Posteriormente se realiza una oración..."
                          className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg text-[#1B2A47]"
                        />
                      </div>

                      <div className="flex-1">
                        <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                          Oración de término / Observaciones
                        </label>
                        <textarea
                          rows={2}
                          value={act.observaciones}
                          onChange={(e) =>
                            updateListItem(
                              "actividadesEspirituales",
                              idx,
                              "observaciones",
                              e.target.value
                            )
                          }
                          placeholder="Ej. Para dar término al ensayo se realiza una oración por labios de..."
                          className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg text-[#1B2A47]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <div className="flex-1">
                        <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                          Himnos interpretados (Uno por línea, se listarán con viñeta)
                        </label>
                        <textarea
                          rows={2}
                          value={act.himnos}
                          onChange={(e) =>
                            updateListItem(
                              "actividadesEspirituales",
                              idx,
                              "himnos",
                              e.target.value
                            )
                          }
                          placeholder="Ej. Himno N.º 120 - Sublime Gracia"
                          className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg text-[#1B2A47]"
                        />
                      </div>

                      <div className="flex-1">
                        <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                          Alabanzas ensayadas o cantadas (Una por línea, con viñeta)
                        </label>
                        <textarea
                          rows={2}
                          value={act.alabanzas}
                          onChange={(e) =>
                            updateListItem(
                              "actividadesEspirituales",
                              idx,
                              "alabanzas",
                              e.target.value
                            )
                          }
                          placeholder="Ej. Él es mi padre&#10;Cantare de la mañana más gloriosa"
                          className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg text-[#1B2A47]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                        Participantes / Asistencia (Opcional)
                      </label>
                      <input
                        type="text"
                        value={act.participantes}
                        onChange={(e) =>
                          updateListItem(
                            "actividadesEspirituales",
                            idx,
                            "participantes",
                            e.target.value
                          )
                        }
                        placeholder="Ej. 18 coristas presentes de 20 convocados."
                        className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg text-[#1B2A47]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SECCIÓN II. ACTIVIDADES MATERIALES */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#1B2A47]">
                  II. ACTIVIDADES MATERIALES
                </h3>
                <label className="inline-flex items-center gap-2 text-xs text-slate-600 mt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(reportData.sinActividadesMateriales)}
                    onChange={(e) =>
                      setReportData({
                        ...reportData,
                        sinActividadesMateriales: e.target.checked,
                      })
                    }
                    className="rounded border-slate-300"
                  />
                  <span>Mostrar como «SIN ACTIVIDADES»</span>
                </label>
              </div>

              {!reportData.sinActividadesMateriales && (
                <button
                  type="button"
                  onClick={() => addListItem("actividadesMateriales", EMPTY_MATERIAL)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs font-semibold transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar Actividad Material</span>
                </button>
              )}
            </div>

            {!reportData.sinActividadesMateriales && (
              <div className="space-y-3">
                {reportData.actividadesMateriales.map((mat, idx) => (
                  <div
                    key={mat.id || idx}
                    className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#2A5FA0]">
                        Actividad Material #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeListItem("actividadesMateriales", idx)}
                        className="text-xs text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <input
                        type="text"
                        value={mat.nombre}
                        onChange={(e) =>
                          updateListItem(
                            "actividadesMateriales",
                            idx,
                            "nombre",
                            e.target.value
                          )
                        }
                        placeholder="Nombre de la actividad"
                        className="flex-1 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                      <input
                        type="text"
                        value={mat.fecha}
                        onChange={(e) =>
                          updateListItem(
                            "actividadesMateriales",
                            idx,
                            "fecha",
                            e.target.value
                          )
                        }
                        placeholder="Fecha"
                        className="sm:w-40 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                      <input
                        type="number"
                        value={mat.gastos}
                        onChange={(e) =>
                          updateListItem(
                            "actividadesMateriales",
                            idx,
                            "gastos",
                            e.target.value
                          )
                        }
                        placeholder="Gastos ($)"
                        className="sm:w-36 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <input
                      type="text"
                      value={mat.materiales}
                      onChange={(e) =>
                        updateListItem(
                          "actividadesMateriales",
                          idx,
                          "materiales",
                          e.target.value
                        )
                      }
                      placeholder="Materiales utilizados..."
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                    <textarea
                      rows={2}
                      value={mat.descripcion}
                      onChange={(e) =>
                        updateListItem(
                          "actividadesMateriales",
                          idx,
                          "descripcion",
                          e.target.value
                        )
                      }
                      placeholder="Descripción y observaciones..."
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SECCIÓN III. BENEFICIOS (SÓLO SI CORRESPONDE) */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#1B2A47]">
                  III. BENEFICIOS (SÓLO SI CORRESPONDE)
                </h3>
                <label className="inline-flex items-center gap-2 text-xs text-slate-600 mt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={reportData.incluirBeneficios !== false}
                    onChange={(e) =>
                      setReportData({
                        ...reportData,
                        incluirBeneficios: e.target.checked,
                      })
                    }
                    className="rounded border-slate-300"
                  />
                  <span>Incluir título de sección III en el documento</span>
                </label>
              </div>

              {reportData.incluirBeneficios !== false && (
                <button
                  type="button"
                  onClick={() => addListItem("beneficios", EMPTY_BENEFICIO)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs font-semibold transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar Beneficio</span>
                </button>
              )}
            </div>

            {reportData.incluirBeneficios !== false &&
              reportData.beneficios.map((ben, idx) => (
                <div
                  key={ben.id || idx}
                  className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 flex flex-col sm:flex-row gap-3 items-start sm:items-center"
                >
                  <input
                    type="text"
                    value={ben.descripcion}
                    onChange={(e) =>
                      updateListItem("beneficios", idx, "descripcion", e.target.value)
                    }
                    placeholder="Descripción del beneficio"
                    className="flex-1 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={ben.fecha}
                    onChange={(e) =>
                      updateListItem("beneficios", idx, "fecha", e.target.value)
                    }
                    placeholder="Fecha"
                    className="sm:w-36 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                  />
                  <input
                    type="number"
                    value={ben.monto}
                    onChange={(e) =>
                      updateListItem("beneficios", idx, "monto", e.target.value)
                    }
                    placeholder="Monto ($)"
                    className="sm:w-36 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => removeListItem("beneficios", idx)}
                    className="p-2 text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
          </div>

          {/* SECCIÓN IV. RESUMEN TESORERÍA INTERNA */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#1B2A47]">
                  IV. RESUMEN TESORERÍA INTERNA
                </h3>
                <p className="text-xs text-slate-500">
                  Registre las ofrendas recibidas por ensayo/actividad y gastos si corresponde.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    addListItem("ofrendas", {
                      ...EMPTY_OFRENDA,
                      actividad: "ENSAYO DE CORO – ",
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs font-semibold transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar Ofrenda</span>
                </button>
                <button
                  type="button"
                  onClick={() => addListItem("gastosTesoreria", EMPTY_GASTO)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F1F5FA] hover:bg-[#1B2A47] text-[#1B2A47] hover:text-white border border-[#2A5FA0]/25 text-xs font-semibold transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar Gasto</span>
                </button>
              </div>
            </div>

            {/* Listado de Ofrendas */}
            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#2A5FA0]">
                Ofrendas Recibidas ({reportData.ofrendas.length})
              </p>
              {reportData.ofrendas.map((ofr, idx) => (
                <div
                  key={ofr.id || idx}
                  className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center"
                >
                  <input
                    type="text"
                    value={ofr.actividad}
                    onChange={(e) =>
                      updateListItem("ofrendas", idx, "actividad", e.target.value)
                    }
                    placeholder="Actividad (Ej. ENSAYO DE CORO – 28 DE JUNIO)"
                    className="flex-1 px-3 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-[#1B2A47]"
                  />
                  <input
                    type="number"
                    value={ofr.monto}
                    onChange={(e) =>
                      updateListItem("ofrendas", idx, "monto", e.target.value)
                    }
                    placeholder="Monto (Ej. 2000)"
                    className="sm:w-40 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-[#1B2A47]"
                  />
                  <button
                    type="button"
                    onClick={() => removeListItem("ofrendas", idx)}
                    className="p-2 text-slate-400 hover:text-red-600 self-end sm:self-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            {/* Listado de Gastos (Opcional) */}
            {reportData.gastosTesoreria.length > 0 && (
              <div className="space-y-2.5 pt-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Gastos Registrados ({reportData.gastosTesoreria.length})
                </p>
                {reportData.gastosTesoreria.map((g, idx) => (
                  <div
                    key={g.id || idx}
                    className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center"
                  >
                    <input
                      type="text"
                      value={g.concepto}
                      onChange={(e) =>
                        updateListItem(
                          "gastosTesoreria",
                          idx,
                          "concepto",
                          e.target.value
                        )
                      }
                      placeholder="Concepto del gasto"
                      className="flex-1 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      value={g.fecha}
                      onChange={(e) =>
                        updateListItem("gastosTesoreria", idx, "fecha", e.target.value)
                      }
                      placeholder="Fecha"
                      className="sm:w-36 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                    <input
                      type="number"
                      value={g.monto}
                      onChange={(e) =>
                        updateListItem("gastosTesoreria", idx, "monto", e.target.value)
                      }
                      placeholder="Monto ($)"
                      className="sm:w-36 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => removeListItem("gastosTesoreria", idx)}
                      className="p-2 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Totales Calculados Automáticamente */}
            <div className="p-4 rounded-xl bg-[#F1F5FA] border border-[#2A5FA0]/25 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm">
              <div>
                <span className="font-semibold text-slate-600">Total de Ingresos (Ofrendas): </span>
                <strong className="font-bold text-[#1B2A47]">
                  {formatCLP(totalOfrendas)}
                </strong>
              </div>
              <div>
                <span className="font-semibold text-slate-600">Total de Gastos: </span>
                <strong className="font-bold text-[#1B2A47]">
                  {formatCLP(totalGastos)}
                </strong>
              </div>
              <div>
                <span className="font-semibold text-slate-600">Saldo Final: </span>
                <strong className="font-bold text-[#2A5FA0]">
                  {formatCLP(saldoFinal)}
                </strong>
              </div>
            </div>
          </div>

          {/* SECCIÓN V. OTRAS ACTIVIDADES (SÓLO SI CORRESPONDE) */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#1B2A47]">
                  V. OTRAS ACTIVIDADES (SÓLO SI CORRESPONDE)
                </h3>
                <p className="text-xs text-slate-500">
                  Actividades adicionales o planificadas por realizarse (con propósito, invitados y
                  orden del servicio).
                </p>
              </div>

              <button
                type="button"
                onClick={() => addListItem("otrasActividades", EMPTY_OTRA_ACTIVIDAD)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs font-semibold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar Otra Actividad</span>
              </button>
            </div>

            <div className="space-y-4">
              {reportData.otrasActividades.map((ot, idx) => (
                <div
                  key={ot.id || idx}
                  className="p-4 sm:p-5 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-[#2A5FA0]">
                      Otra Actividad #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeListItem("otrasActividades", idx)}
                      className="text-xs text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      value={ot.titulo}
                      onChange={(e) =>
                        updateListItem("otrasActividades", idx, "titulo", e.target.value)
                      }
                      placeholder="Nombre (Ej. SERVICIO MATINAL DÍA SÁBADO DE ORACIÓN Y ADORACIÓN)"
                      className="flex-1 px-3 py-2 text-xs font-bold bg-white border border-slate-300 rounded-lg text-[#1B2A47]"
                    />
                    <input
                      type="text"
                      value={ot.fecha}
                      onChange={(e) =>
                        updateListItem("otrasActividades", idx, "fecha", e.target.value)
                      }
                      placeholder="Fecha (Ej. por confirmar)"
                      className="sm:w-40 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      value={ot.hora}
                      onChange={(e) =>
                        updateListItem("otrasActividades", idx, "hora", e.target.value)
                      }
                      placeholder="Hora (Ej. por confirmar)"
                      className="sm:w-36 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>

                  <input
                    type="text"
                    value={ot.proposito}
                    onChange={(e) =>
                      updateListItem("otrasActividades", idx, "proposito", e.target.value)
                    }
                    placeholder="Propósito de la actividad..."
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                  />

                  <textarea
                    rows={2}
                    value={ot.descripcion}
                    onChange={(e) =>
                      updateListItem("otrasActividades", idx, "descripcion", e.target.value)
                    }
                    placeholder="Descripción general..."
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                  />

                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="flex-1">
                      <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                        Participantes o departamentos invitados (Uno por línea)
                      </label>
                      <textarea
                        rows={2}
                        value={ot.invitados}
                        onChange={(e) =>
                          updateListItem("otrasActividades", idx, "invitados", e.target.value)
                        }
                        placeholder="Ej. Juventud Mixta&#10;Por confirmar"
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                        Orden del servicio (REFERENCIA) (Uno por línea, se listará con viñetas)
                      </label>
                      <textarea
                        rows={2}
                        value={ot.ordenServicio}
                        onChange={(e) =>
                          updateListItem(
                            "otrasActividades",
                            idx,
                            "ordenServicio",
                            e.target.value
                          )
                        }
                        placeholder="Ej. Inicio de culto dando las glorias a Dios&#10;Primer himno&#10;Oración..."
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* SECCIÓN DE FIRMAS */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#1B2A47] pb-2 border-b border-slate-200">
              Configuración de Firmas al Final del Documento
            </h3>

            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 space-y-2">
                <label className="block text-xs font-semibold text-[#1B2A47]">
                  Cargo Firma Izquierda
                </label>
                <input
                  type="text"
                  value={reportData.cargoFirmaIzquierda}
                  onChange={(e) =>
                    setReportData({
                      ...reportData,
                      cargoFirmaIzquierda: e.target.value,
                    })
                  }
                  placeholder="TESORERO"
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-[#F8FAFC] border border-slate-300 rounded-lg font-semibold"
                />
                <input
                  type="text"
                  value={reportData.nombreFirmaIzquierda}
                  onChange={(e) =>
                    setReportData({
                      ...reportData,
                      nombreFirmaIzquierda: e.target.value,
                    })
                  }
                  placeholder="Nombre del Tesorero (Opcional)"
                  className="w-full px-3 py-2 text-xs bg-[#F8FAFC] border border-slate-300 rounded-lg"
                />
              </div>

              <div className="flex-1 space-y-2">
                <label className="block text-xs font-semibold text-[#1B2A47]">
                  Cargo Firma Derecha
                </label>
                <input
                  type="text"
                  value={reportData.cargoFirmaDerecha}
                  onChange={(e) =>
                    setReportData({
                      ...reportData,
                      cargoFirmaDerecha: e.target.value,
                    })
                  }
                  placeholder="JEFE INSTITUCIÓN"
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-[#F8FAFC] border border-slate-300 rounded-lg font-semibold"
                />
                <input
                  type="text"
                  value={reportData.nombreFirmaDerecha}
                  onChange={(e) =>
                    setReportData({
                      ...reportData,
                      nombreFirmaDerecha: e.target.value,
                    })
                  }
                  placeholder="Nombre del Jefe de Coro / Institución (Opcional)"
                  className="w-full px-3 py-2 text-xs bg-[#F8FAFC] border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* =====================================================================
           MODO VISTA PREVIA FIEL AL DOCUMENTO WORD A4 DE REFERENCIA
           (Blanco y negro formal, tipografía serif Times New Roman, sin tarjetas de colores)
           ===================================================================== */
        <div className="bg-slate-200/70 p-4 sm:p-8 rounded-xl border border-slate-300 overflow-x-auto">
          <div
            className="mx-auto bg-white text-black shadow-xl border border-slate-300 p-8 sm:p-14 max-w-[820px] min-h-[1120px]"
            style={{ fontFamily: "'Times New Roman', Times, serif" }}
          >
            {/* ENCABEZADO INSTITUCIONAL OFICIAL */}
            <div className="flex items-center gap-6 pb-6 mb-8">
              <div className="pr-6 border-r-2 border-[#1B2A47] shrink-0 flex items-center justify-center">
                <img
                  src="/logo-impch.png"
                  alt="Logo Oficial IMPCH"
                  className="w-20 h-20 object-contain"
                />
              </div>
              <div className="text-black leading-snug">
                <p className="font-bold text-base sm:text-lg tracking-wide">
                  IGLESIA METODISTA PENTECOSTAL DE CHILE
                </p>
                <p className="text-sm sm:text-base">
                  Personalidad Jurídica de Derecho Público
                </p>
                <p className="text-sm sm:text-base">
                  Registro N°00043 del Ministerio de Justicia del 03/01/2001
                </p>
                <p className="text-sm sm:text-base">Iglesia Villa Pulmahue</p>
              </div>
            </div>

            {/* TÍTULO PRINCIPAL Y SUBTÍTULO DEL DEPARTAMENTO */}
            <div className="text-center my-6 space-y-1">
              <h1 className="font-bold text-lg sm:text-xl uppercase">INFORME</h1>
              <h2 className="font-bold text-lg sm:text-xl uppercase">
                {(reportData.departamento || "CORO INSTRUMENTAL").toUpperCase()} AÑO{" "}
                {reportData.anio}
              </h2>
            </div>

            {/* TABLA DE CONTENIDO ("Contenido") CON PUNTOS GUÍA */}
            <div className="my-8">
              <p className="font-bold text-base mb-3">Contenido</p>
              <div className="space-y-1.5 text-sm">
                {tocEntries.map((entry, idx) => (
                  <div
                    key={idx}
                    className="flex items-baseline justify-between gap-2"
                    style={{
                      paddingLeft:
                        entry.level === 0
                          ? "0px"
                          : entry.level === 1
                            ? "20px"
                            : "40px",
                    }}
                  >
                    <span className={entry.level === 0 ? "font-bold" : ""}>
                      {entry.label}
                    </span>
                    <span className="flex-1 border-b border-dotted border-black/60 mx-1" />
                    <span className={entry.level === 0 ? "font-bold" : ""}>
                      {entry.page}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* I. ACTIVIDADES ESPIRITUALES */}
            <div className="mt-10 space-y-4 text-sm sm:text-base leading-relaxed">
              <h3 className="font-bold uppercase">I. ACTIVIDADES ESPIRITUALES</h3>
              <p className="font-bold uppercase text-center underline">
                RESUMEN ACTIVIDADES REALIZADAS{" "}
                {(reportData.semestre || "SEGUNDO SEMESTRE").toUpperCase()}{" "}
                {reportData.anio}
              </p>

              {reportData.actividadesEspirituales.length === 0 ? (
                <p className="text-center py-2">SIN ACTIVIDADES REGISTRADAS</p>
              ) : (
                reportData.actividadesEspirituales.map((act, idx) => (
                  <div key={act.id || idx} className="pt-4 space-y-2">
                    <p className="font-bold uppercase text-center underline">
                      {act.titulo}
                    </p>
                    {act.fecha && <p>Fecha: {act.fecha}</p>}
                    {act.hora && <p>Hora: {act.hora}</p>}
                    {act.predicador && <p>Predicador: {act.predicador}</p>}
                    {act.palabra && <p>Palabra de Dios: {act.palabra}</p>}
                    {act.desarrollo && (
                      <p className="whitespace-pre-line text-justify">
                        {act.desarrollo}
                      </p>
                    )}
                    {act.himnos && (
                      <div>
                        <p>Himnos interpretados:</p>
                        <ul className="list-disc pl-8">
                          {act.himnos
                            .split(/\r?\n/)
                            .filter(Boolean)
                            .map((line, i) => (
                              <li key={i}>{line}</li>
                            ))}
                        </ul>
                      </div>
                    )}
                    {act.alabanzas && (
                      <div>
                        <p>Se ensayan / cantan las alabanzas:</p>
                        <ul className="list-disc pl-8">
                          {act.alabanzas
                            .split(/\r?\n/)
                            .filter(Boolean)
                            .map((line, i) => (
                              <li key={i}>{line}</li>
                            ))}
                        </ul>
                      </div>
                    )}
                    {act.participantes && <p>Participantes: {act.participantes}</p>}
                    {act.observaciones && (
                      <p className="whitespace-pre-line text-justify">
                        {act.observaciones}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* II. ACTIVIDADES MATERIALES */}
            <div className="mt-8 space-y-3 text-sm sm:text-base">
              <h3 className="font-bold uppercase">II. ACTIVIDADES MATERIALES</h3>
              {reportData.sinActividadesMateriales ||
              reportData.actividadesMateriales.length === 0 ? (
                <p>SIN ACTIVIDADES</p>
              ) : (
                reportData.actividadesMateriales.map((mat, idx) => (
                  <div key={mat.id || idx} className="space-y-1">
                    <p className="font-bold uppercase text-center underline">
                      {mat.nombre}
                    </p>
                    {mat.fecha && <p>Fecha: {mat.fecha}</p>}
                    {mat.descripcion && <p>{mat.descripcion}</p>}
                    {mat.materiales && <p>Materiales: {mat.materiales}</p>}
                    {Number(mat.gastos) > 0 && (
                      <p>Gastos: {formatCLP(mat.gastos)}</p>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* III. BENEFICIOS */}
            {reportData.incluirBeneficios !== false && (
              <div className="mt-8 space-y-3 text-sm sm:text-base">
                <h3 className="font-bold uppercase">
                  III. BENEFICIOS (SÓLO SI CORRESPONDE)
                </h3>
                {reportData.beneficios.map((ben, idx) => (
                  <div key={ben.id || idx} className="space-y-1">
                    <p className="font-bold uppercase text-center underline">
                      {ben.descripcion}
                    </p>
                    {ben.fecha && <p>Fecha: {ben.fecha}</p>}
                    {Number(ben.monto) > 0 && (
                      <p>Monto: {formatCLP(ben.monto)}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* IV. RESUMEN TESORERÍA INTERNA */}
            <div className="mt-8 space-y-3 text-sm sm:text-base">
              <h3 className="font-bold uppercase">
                IV. RESUMEN TESORERÍA INTERNA
              </h3>
              <p className="font-bold uppercase text-center underline">
                OFRENDAS
              </p>
              {reportData.ofrendas.map((ofr, idx) => (
                <div key={ofr.id || idx} className="space-y-1 pt-2">
                  <p className="font-bold uppercase text-center underline">
                    {ofr.actividad}
                  </p>
                  <p>
                    {ofr.detalle ||
                      `La ofrenda recibida de este día es ${formatCLP(ofr.monto)}.`}
                  </p>
                </div>
              ))}
              <p className="font-bold pt-2">
                TOTAL DE OFRENDAS = {formatCLP(totalOfrendas)}
              </p>
              {reportData.gastosTesoreria.length > 0 && (
                <>
                  <p className="font-bold">
                    TOTAL DE GASTOS = {formatCLP(totalGastos)}
                  </p>
                  <p className="font-bold">
                    SALDO FINAL = {formatCLP(saldoFinal)}
                  </p>
                </>
              )}
            </div>

            {/* V. OTRAS ACTIVIDADES */}
            {reportData.incluirOtrasActividades !== false && (
              <div className="mt-8 space-y-3 text-sm sm:text-base">
                <h3 className="font-bold uppercase">
                  V. OTRAS ACTIVIDADES (SÓLO SI CORRESPONDE)
                </h3>
                {reportData.otrasActividades.length > 0 && (
                  <p className="font-bold uppercase text-center underline">
                    {reportData.subtituloOtrasActividades ||
                      "ACTIVIDADES POR REALIZARSE"}
                  </p>
                )}
                {reportData.otrasActividades.map((ot, idx) => (
                  <div key={ot.id || idx} className="space-y-1.5 pt-2">
                    <p className="font-bold uppercase text-center underline">
                      {ot.titulo}
                    </p>
                    {ot.fecha && <p>Fecha: {ot.fecha}</p>}
                    {ot.hora && <p>Hora: {ot.hora}</p>}
                    {ot.proposito && <p>Propósito: {ot.proposito}</p>}
                    {ot.descripcion && <p>{ot.descripcion}</p>}
                    {ot.invitados && (
                      <div>
                        <p>Departamentos o iglesias invitadas:</p>
                        <ul className="list-disc pl-8">
                          {ot.invitados
                            .split(/\r?\n/)
                            .filter(Boolean)
                            .map((line, i) => (
                              <li key={i}>{line}</li>
                            ))}
                        </ul>
                      </div>
                    )}
                    {ot.ordenServicio && (
                      <div>
                        <p className="underline">
                          Orden del servicio (REFERENCIA):
                        </p>
                        <ul className="list-disc pl-8">
                          {ot.ordenServicio
                            .split(/\r?\n/)
                            .filter(Boolean)
                            .map((line, i) => (
                              <li key={i}>{line}</li>
                            ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* FIRMAS AL FINAL DEL DOCUMENTO */}
            <div className="mt-20 pt-10 flex flex-col sm:flex-row justify-around items-start gap-10 text-center text-sm">
              <div className="flex-1">
                <p className="mb-2">___________________________</p>
                <p className="font-bold uppercase">FIRMA</p>
                <p className="font-bold uppercase">
                  {reportData.cargoFirmaIzquierda || "TESORERO"}
                </p>
                {reportData.nombreFirmaIzquierda && (
                  <p>{reportData.nombreFirmaIzquierda}</p>
                )}
                <p className="text-xs">(SÓLO SI CORRESPONDE)</p>
              </div>

              <div className="flex-1">
                <p className="mb-2">___________________________</p>
                <p className="font-bold uppercase">FIRMA</p>
                <p className="font-bold uppercase">
                  {reportData.cargoFirmaDerecha || "JEFE INSTITUCIÓN"}
                </p>
                {reportData.nombreFirmaDerecha && (
                  <p>{reportData.nombreFirmaDerecha}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

