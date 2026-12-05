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
  Edit2,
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
import InformeItemModal from "./InformeItemModal";
import FormModal from "../shared/FormModal";
import ConfirmModal from "../shared/ConfirmModal";

const TEMPLATES = {
  actividadesEspirituales: {
    titulo: "ENSAYO DE CORO – ",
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
  },
  actividadesMateriales: {
    nombre: "",
    fecha: "",
    descripcion: "",
    materiales: "",
    gastos: "",
    observaciones: "",
  },
  beneficios: {
    descripcion: "",
    fecha: "",
    monto: "",
    observaciones: "",
  },
  ofrendas: {
    actividad: "ENSAYO DE CORO – ",
    fecha: "",
    monto: "",
    detalle: "",
  },
  gastosTesoreria: {
    concepto: "",
    fecha: "",
    monto: "",
  },
  otrasActividades: {
    titulo: "",
    fecha: "por confirmar",
    hora: "por confirmar",
    proposito: "",
    descripcion: "",
    invitados: "",
    ordenServicio: "",
    observaciones: "",
  },
};

export default function InformeSemestralGenerator() {
  const currentYear = new Date().getFullYear();

  const [viewMode, setViewMode] = useState("editar");
  const [ensayosDB, setEnsayosDB] = useState([]);
  const [programacionesDB, setProgramacionesDB] = useState([]);

  const [importDesde, setImportDesde] = useState(`${currentYear}-01-01`);
  const [importHasta, setImportHasta] = useState(`${currentYear}-12-31`);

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

  // Popup unificado para Agregar / Editar elementos en cualquiera de las secciones del informe
  const [itemModal, setItemModal] = useState({
    isOpen: false,
    sectionKey: null,
    editIndex: null,
    initialData: null,
  });

  // Popup para configurar datos generales del informe y firmas
  const [configModal, setConfigModal] = useState({
    isOpen: false,
    form: {},
    initial: {},
  });

  // Popup de confirmación para eliminar elementos del informe
  const [deleteItemConfirm, setDeleteItemConfirm] = useState({
    isOpen: false,
    listKey: null,
    index: null,
    label: "",
  });

  const isConfigDirty =
    configModal.isOpen &&
    JSON.stringify(configModal.form) !== JSON.stringify(configModal.initial);

  const [generating, setGenerating] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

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

  // --- Popup handlers ---
  const openItemModal = (sectionKey, editIndex = null, itemData = null) => {
    setItemModal({
      isOpen: true,
      sectionKey,
      editIndex,
      initialData: itemData || { ...TEMPLATES[sectionKey] },
    });
  };

  const closeItemModal = () => {
    setItemModal({
      isOpen: false,
      sectionKey: null,
      editIndex: null,
      initialData: null,
    });
  };

  const handleSaveItemFromModal = (savedForm) => {
    const { sectionKey, editIndex } = itemModal;
    if (!sectionKey) return;

    setReportData((prev) => {
      const currentList = prev[sectionKey] || [];
      if (editIndex !== null) {
        return {
          ...prev,
          [sectionKey]: currentList.map((item, i) =>
            i === editIndex ? { ...item, ...savedForm } : item
          ),
        };
      }
      return {
        ...prev,
        [sectionKey]: [
          ...currentList,
          { ...savedForm, id: `${sectionKey}_${Date.now()}` },
        ],
      };
    });
  };

  const openConfigModal = () => {
    const snapshot = {
      departamento: reportData.departamento || "CORO INSTRUMENTAL",
      anio: reportData.anio || String(currentYear),
      semestre: reportData.semestre || "SEGUNDO SEMESTRE",
      cargoFirmaIzquierda: reportData.cargoFirmaIzquierda || "TESORERO",
      nombreFirmaIzquierda: reportData.nombreFirmaIzquierda || "",
      cargoFirmaDerecha: reportData.cargoFirmaDerecha || "JEFE INSTITUCIÓN",
      nombreFirmaDerecha: reportData.nombreFirmaDerecha || "",
    };
    setConfigModal({
      isOpen: true,
      form: snapshot,
      initial: snapshot,
    });
  };

  const handleSaveConfigModal = () => {
    setReportData((prev) => ({
      ...prev,
      ...configModal.form,
    }));
    setConfigModal({ isOpen: false, form: {}, initial: {} });
    showTempFeedback("success", "Datos generales y firmas del informe actualizados.");
  };

  const removeListItem = (listKey, index) => {
    const labels = {
      actividadesEspirituales: "esta actividad espiritual",
      actividadesMateriales: "esta actividad material",
      beneficios: "este beneficio",
      ofrendas: "esta ofrenda",
      gastosTesoreria: "este gasto de tesorería",
      otrasActividades: "esta actividad",
    };
    setDeleteItemConfirm({
      isOpen: true,
      listKey,
      index,
      label: labels[listKey] || "este registro",
    });
  };

  const confirmRemoveListItem = () => {
    const { listKey, index } = deleteItemConfirm;
    if (!listKey || index === null) return;
    setReportData((prev) => ({
      ...prev,
      [listKey]: prev[listKey].filter((_, i) => i !== index),
    }));
    setDeleteItemConfirm({ isOpen: false, listKey: null, index: null, label: "" });
  };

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
      `Se recuperaron ${filteredEnsayos.length} ensayos y ${filteredCultos.length} programaciones de cultos desde la base de datos.`
    );
  };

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
        <div className="space-y-6">
          {/* Datos Generales y Recuperación */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#1B2A47]">
                  Datos Generales y Recuperación desde el Sistema
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Seleccione el período para importar automáticamente los ensayos, devocionales,
                  himnos, alabanzas y asistencias registradas.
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

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#F8FAFC] border border-slate-200">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Departamento
                  </span>
                  <span className="text-sm font-bold text-[#1B2A47]">
                    {reportData.departamento || "CORO INSTRUMENTAL"}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Período y Año
                  </span>
                  <span className="text-sm font-bold text-[#2A5FA0]">
                    {reportData.semestre} · {reportData.anio}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Firmas configuradas
                  </span>
                  <span className="text-xs font-semibold text-slate-700">
                    {reportData.cargoFirmaIzquierda || "TESORERO"}
                    {reportData.nombreFirmaIzquierda
                      ? ` (${reportData.nombreFirmaIzquierda})`
                      : ""}{" "}
                    · {reportData.cargoFirmaDerecha || "JEFE INSTITUCIÓN"}
                    {reportData.nombreFirmaDerecha
                      ? ` (${reportData.nombreFirmaDerecha})`
                      : ""}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={openConfigModal}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs font-semibold transition-colors shrink-0 self-start sm:self-center"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Configurar informe y firmas</span>
              </button>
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
                onClick={() => openItemModal("actividadesEspirituales")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs font-semibold transition-colors self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar Actividad Espiritual</span>
              </button>
            </div>

            {reportData.actividadesEspirituales.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center bg-[#F8FAFC] rounded-lg border border-dashed border-slate-200">
                No hay actividades espirituales agregadas. Pulse «Cargar Ensayos y Cultos del
                Período» o «Agregar Actividad Espiritual».
              </p>
            ) : (
              <div className="space-y-2.5">
                {reportData.actividadesEspirituales.map((act, idx) => (
                  <div
                    key={act.id || idx}
                    className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="text-xs sm:text-sm font-bold text-[#1B2A47] truncate">
                        {idx + 1}. {act.titulo || "Actividad Espiritual"}
                      </p>
                      <p className="text-xs text-slate-500">
                        {[
                          act.fecha && `Fecha: ${act.fecha}`,
                          act.hora && `Hora: ${act.hora}`,
                          act.predicador && `Resp: ${act.predicador}`,
                          act.palabra && `Palabra: ${act.palabra}`,
                        ]
                          .filter(Boolean)
                          .join(" · ") || "Sin detalles adicionales"}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          openItemModal("actividadesEspirituales", idx, act)
                        }
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#1B2A47] hover:bg-white transition-colors"
                        title="Editar actividad"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          removeListItem("actividadesEspirituales", idx)
                        }
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        title="Eliminar actividad"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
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
                  onClick={() => openItemModal("actividadesMateriales")}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs font-semibold transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar Actividad Material</span>
                </button>
              )}
            </div>

            {!reportData.sinActividadesMateriales && (
              <div className="space-y-2.5">
                {reportData.actividadesMateriales.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-4">
                    Sin actividades materiales registradas.
                  </p>
                ) : (
                  reportData.actividadesMateriales.map((mat, idx) => (
                    <div
                      key={mat.id || idx}
                      className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-[#1B2A47] truncate">
                          {mat.nombre || `Actividad Material #${idx + 1}`}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {[
                            mat.fecha,
                            mat.materiales,
                            Number(mat.gastos) > 0 && `Gastos: ${formatCLP(mat.gastos)}`,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            openItemModal("actividadesMateriales", idx, mat)
                          }
                          className="p-1.5 text-slate-500 hover:text-[#1B2A47]"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeListItem("actividadesMateriales", idx)}
                          className="p-1.5 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* SECCIÓN III. BENEFICIOS */}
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
                  onClick={() => openItemModal("beneficios")}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs font-semibold transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar Beneficio</span>
                </button>
              )}
            </div>

            {reportData.incluirBeneficios !== false &&
              reportData.beneficios.length > 0 && (
                <div className="space-y-2">
                  {reportData.beneficios.map((ben, idx) => (
                    <div
                      key={ben.id || idx}
                      className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-[#1B2A47] truncate">
                          {ben.descripcion}
                        </p>
                        <p className="text-xs text-slate-500">
                          {[
                            ben.fecha,
                            Number(ben.monto) > 0 && formatCLP(ben.monto),
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openItemModal("beneficios", idx, ben)}
                          className="p-1.5 text-slate-500 hover:text-[#1B2A47]"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeListItem("beneficios", idx)}
                          className="p-1.5 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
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
                  onClick={() => openItemModal("ofrendas")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs font-semibold transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar Ofrenda</span>
                </button>
                <button
                  type="button"
                  onClick={() => openItemModal("gastosTesoreria")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F1F5FA] hover:bg-[#1B2A47] text-[#1B2A47] hover:text-white border border-[#2A5FA0]/25 text-xs font-semibold transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar Gasto</span>
                </button>
              </div>
            </div>

            {/* Ofrendas */}
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#2A5FA0]">
                Ofrendas Recibidas ({reportData.ofrendas.length})
              </p>
              {reportData.ofrendas.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">
                  Sin ofrendas agregadas todavía.
                </p>
              ) : (
                reportData.ofrendas.map((ofr, idx) => (
                  <div
                    key={ofr.id || idx}
                    className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-[#1B2A47] truncate">
                        {ofr.actividad}
                      </p>
                      <p className="text-xs text-[#2A5FA0] font-semibold">
                        {formatCLP(ofr.monto)}
                        {ofr.fecha ? ` · ${ofr.fecha}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openItemModal("ofrendas", idx, ofr)}
                        className="p-1.5 text-slate-500 hover:text-[#1B2A47]"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeListItem("ofrendas", idx)}
                        className="p-1.5 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Gastos */}
            {reportData.gastosTesoreria.length > 0 && (
              <div className="space-y-2 pt-1">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Gastos Registrados ({reportData.gastosTesoreria.length})
                </p>
                {reportData.gastosTesoreria.map((g, idx) => (
                  <div
                    key={g.id || idx}
                    className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-[#1B2A47] truncate">
                        {g.concepto}
                      </p>
                      <p className="text-xs text-slate-600 font-semibold">
                        {formatCLP(g.monto)}
                        {g.fecha ? ` · ${g.fecha}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openItemModal("gastosTesoreria", idx, g)}
                        className="p-1.5 text-slate-500 hover:text-[#1B2A47]"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeListItem("gastosTesoreria", idx)}
                        className="p-1.5 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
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

          {/* SECCIÓN V. OTRAS ACTIVIDADES */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#1B2A47]">
                  V. OTRAS ACTIVIDADES ({reportData.otrasActividades.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Actividades adicionales o planificadas por realizarse.
                </p>
              </div>

              <button
                type="button"
                onClick={() => openItemModal("otrasActividades")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs font-semibold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar Otra Actividad</span>
              </button>
            </div>

            {reportData.otrasActividades.length > 0 && (
              <div className="space-y-2.5">
                {reportData.otrasActividades.map((ot, idx) => (
                  <div
                    key={ot.id || idx}
                    className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="text-xs sm:text-sm font-bold text-[#1B2A47] truncate">
                        {ot.titulo || `Otra Actividad #${idx + 1}`}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {[
                          ot.fecha && `Fecha: ${ot.fecha}`,
                          ot.hora && `Hora: ${ot.hora}`,
                          ot.proposito,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openItemModal("otrasActividades", idx, ot)}
                        className="p-1.5 text-slate-500 hover:text-[#1B2A47]"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeListItem("otrasActividades", idx)}
                        className="p-1.5 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SECCIÓN DE FIRMAS (Resumen limpio + Popup) */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#1B2A47]">
                Firmas al Final del Documento
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                Izquierda:{" "}
                <strong className="text-[#1B2A47]">
                  {reportData.cargoFirmaIzquierda || "TESORERO"}
                </strong>
                {reportData.nombreFirmaIzquierda
                  ? ` — ${reportData.nombreFirmaIzquierda}`
                  : ""}{" "}
                | Derecha:{" "}
                <strong className="text-[#1B2A47]">
                  {reportData.cargoFirmaDerecha || "JEFE INSTITUCIÓN"}
                </strong>
                {reportData.nombreFirmaDerecha
                  ? ` — ${reportData.nombreFirmaDerecha}`
                  : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={openConfigModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F1F5FA] hover:bg-[#1B2A47] text-[#1B2A47] hover:text-white text-xs font-semibold transition-colors shrink-0 self-start sm:self-center"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>Editar firmas</span>
            </button>
          </div>
        </div>
      ) : (
        /* VISTA PREVIA FIEL AL DOCUMENTO WORD A4 DE REFERENCIA */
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

      {/* Popup para Configurar Datos Iniciales del Informe y Firmas */}
      <FormModal
        isOpen={configModal.isOpen}
        onClose={() => setConfigModal({ isOpen: false, form: {}, initial: {} })}
        onSubmit={handleSaveConfigModal}
        title="Configurar Informe y Firmas"
        description="Defina el departamento, período y cargos responsables para el documento oficial."
        icon={<FileText className="w-4 h-4 text-white" />}
        size="lg"
        isDirty={isConfigDirty}
        submitLabel="Guardar configuración"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
              Nombre del Departamento <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              autoFocus
              value={configModal.form.departamento || ""}
              onChange={(e) =>
                setConfigModal((prev) => ({
                  ...prev,
                  form: { ...prev.form, departamento: e.target.value },
                }))
              }
              placeholder="Ej. CORO INSTRUMENTAL"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] font-semibold focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
                Semestre / Período
              </label>
              <select
                value={configModal.form.semestre || "SEGUNDO SEMESTRE"}
                onChange={(e) =>
                  setConfigModal((prev) => ({
                    ...prev,
                    form: { ...prev.form, semestre: e.target.value },
                  }))
                }
                className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] font-semibold focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
              >
                <option value="PRIMER SEMESTRE">PRIMER SEMESTRE</option>
                <option value="SEGUNDO SEMESTRE">SEGUNDO SEMESTRE</option>
                <option value="ANUAL">ANUAL</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
                Año del Informe <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={configModal.form.anio || ""}
                onChange={(e) =>
                  setConfigModal((prev) => ({
                    ...prev,
                    form: { ...prev.form, anio: e.target.value },
                  }))
                }
                placeholder="Ej. 2026"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] font-semibold focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#1B2A47]">
                Firma Izquierda
              </label>
              <input
                type="text"
                value={configModal.form.cargoFirmaIzquierda || ""}
                onChange={(e) =>
                  setConfigModal((prev) => ({
                    ...prev,
                    form: { ...prev.form, cargoFirmaIzquierda: e.target.value },
                  }))
                }
                placeholder="TESORERO"
                className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] font-semibold focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
              />
              <input
                type="text"
                value={configModal.form.nombreFirmaIzquierda || ""}
                onChange={(e) =>
                  setConfigModal((prev) => ({
                    ...prev,
                    form: { ...prev.form, nombreFirmaIzquierda: e.target.value },
                  }))
                }
                placeholder="Nombre del Tesorero (Opcional)"
                className="w-full px-3.5 py-2 text-xs bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#1B2A47]">
                Firma Derecha
              </label>
              <input
                type="text"
                value={configModal.form.cargoFirmaDerecha || ""}
                onChange={(e) =>
                  setConfigModal((prev) => ({
                    ...prev,
                    form: { ...prev.form, cargoFirmaDerecha: e.target.value },
                  }))
                }
                placeholder="JEFE INSTITUCIÓN"
                className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] font-semibold focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
              />
              <input
                type="text"
                value={configModal.form.nombreFirmaDerecha || ""}
                onChange={(e) =>
                  setConfigModal((prev) => ({
                    ...prev,
                    form: { ...prev.form, nombreFirmaDerecha: e.target.value },
                  }))
                }
                placeholder="Nombre del Jefe de Institución (Opcional)"
                className="w-full px-3.5 py-2 text-xs bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
              />
            </div>
          </div>
        </div>
      </FormModal>

      {/* Confirmación para Eliminar Ítem del Informe */}
      <ConfirmModal
        isOpen={deleteItemConfirm.isOpen}
        onClose={() =>
          setDeleteItemConfirm({ isOpen: false, listKey: null, index: null, label: "" })
        }
        onConfirm={confirmRemoveListItem}
        variant="danger"
        title="Eliminar registro del informe"
        message={`¿Estás seguro de que deseas eliminar ${deleteItemConfirm.label} del informe semestral?`}
        confirmLabel="Eliminar"
      />

      {/* Popup para Agregar / Editar registros del Informe Semestral */}
      <InformeItemModal
        isOpen={itemModal.isOpen}
        sectionKey={itemModal.sectionKey}
        initialData={itemModal.initialData}
        isEditing={itemModal.editIndex !== null}
        onClose={closeItemModal}
        onSave={handleSaveItemFromModal}
      />
    </div>
  );
}
