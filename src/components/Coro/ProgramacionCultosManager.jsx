import React, { useState, useEffect, useMemo } from "react";
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../../firebase";
import {
  ListMusic,
  Clock,
  Plus,
  Trash2,
  Edit2,
  ArrowUp,
  ArrowDown,
  BookOpen,
  Music,
  Link2,
  X,
} from "lucide-react";
import {
  DEFAULT_REHEARSAL_TIME,
  getTodayISO,
  getDayNameFromISO,
  formatFullDateLabel,
  getRehearsalDateBeforeCulto,
} from "./coroUtils";
import CancionModal from "./CancionModal";
import FormModal from "../shared/FormModal";
import ConfirmModal from "../shared/ConfirmModal";

function getNextWeekdayISO(targetDayIndex) {
  const now = new Date();
  const currentDay = now.getDay();
  const diff = (targetDayIndex - currentDay + 7) % 7;
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff);
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, "0");
  const d = String(target.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function ProgramacionCultosManager() {
  const [programaciones, setProgramaciones] = useState([]);
  const [ensayos, setEnsayos] = useState([]);
  const [coristas, setCoristas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState("proximos");

  // Formulario de programación de culto
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [fecha, setFecha] = useState(() => getNextWeekdayISO(0));
  const [tipoCulto, setTipoCulto] = useState("Domingo - Culto general");
  const [selectedEnsayoId, setSelectedEnsayoId] = useState("");
  const [fechaEnsayo, setFechaEnsayo] = useState(() =>
    getRehearsalDateBeforeCulto(getNextWeekdayISO(0))
  );
  const [horaEnsayo, setHoraEnsayo] = useState(DEFAULT_REHEARSAL_TIME);
  const [himnos, setHimnos] = useState([]);
  const [alabanzas, setAlabanzas] = useState([]);
  const [observaciones, setObservaciones] = useState("");

  // Popup para agregar o editar Himno / Alabanza Especial
  const [songModal, setSongModal] = useState({
    isOpen: false,
    type: "himno", // 'himno' | 'alabanza'
    editIndex: null,
    initialData: null,
  });

  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState("");
  const [initialSnapshot, setInitialSnapshot] = useState("");
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  // ConfirmModal para eliminar o sobrescribir programación
  const [confirmState, setConfirmState] = useState({
    isOpen: false,
    type: "", // 'delete' | 'overwrite'
    prog: null,
    loading: false,
  });

  const currentSnapshot = JSON.stringify({
    fecha,
    tipoCulto,
    selectedEnsayoId,
    himnos,
    alabanzas,
    observaciones,
  });
  const isFormDirty = showForm && initialSnapshot !== "" && currentSnapshot !== initialSnapshot;

  useEffect(() => {
    const unsubProgramaciones = onSnapshot(
      query(collection(db, "coro_programaciones"), orderBy("fecha", "desc")),
      (snap) => {
        setProgramaciones(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      (err) => {
        console.error("Error cargando programaciones:", err);
        setLoading(false);
      }
    );

    const unsubEnsayos = onSnapshot(
      query(collection(db, "coro_ensayos"), orderBy("fecha", "desc")),
      (snap) => {
        setEnsayos(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => console.error("Error cargando ensayos:", err)
    );

    const unsubCoristas = onSnapshot(
      query(collection(db, "coro_coristas"), orderBy("nombre", "asc")),
      (snap) => {
        setCoristas(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => console.error("Error cargando coristas:", err)
    );

    return () => {
      unsubProgramaciones();
      unsubEnsayos();
      unsubCoristas();
    };
  }, []);

  const showTempFeedback = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback({ type: "", text: "" }), 4500);
  };

  const loadRepertoireFromEnsayo = (ensayoDoc) => {
    if (!ensayoDoc) return;
    setFechaEnsayo(ensayoDoc.fecha || getRehearsalDateBeforeCulto(fecha));
    setHoraEnsayo(ensayoDoc.hora || DEFAULT_REHEARSAL_TIME);

    const clonedHimnos = Array.isArray(ensayoDoc.himnos)
      ? ensayoDoc.himnos.map((h, i) => ({
          id: `ch_${Date.now()}_${i}`,
          numero: h.numero || "",
          titulo: h.titulo || "",
          observaciones: h.observaciones || "",
          origenEnsayoId: ensayoDoc.id || ensayoDoc.fecha,
        }))
      : [];

    const clonedAlabanzas = Array.isArray(ensayoDoc.alabanzas)
      ? ensayoDoc.alabanzas.map((a, i) => ({
          id: `ca_${Date.now()}_${i}`,
          titulo: a.titulo || "",
          responsable: a.responsable || "",
          observaciones: a.observaciones || "",
          origenEnsayoId: ensayoDoc.id || ensayoDoc.fecha,
        }))
      : [];

    setHimnos(clonedHimnos);
    setAlabanzas(clonedAlabanzas);
  };

  const handleSelectEnsayoRelacionado = (ensayoIdValue) => {
    setSelectedEnsayoId(ensayoIdValue);
    if (!ensayoIdValue) return;

    const found = ensayos.find(
      (e) => e.id === ensayoIdValue || e.fecha === ensayoIdValue
    );
    if (found) {
      loadRepertoireFromEnsayo(found);
      showTempFeedback(
        "success",
        `Se cargaron automáticamente ${found.himnos?.length || 0} himnos y ${
          found.alabanzas?.length || 0
        } alabanzas especiales desde el ensayo del ${formatFullDateLabel(
          found.fecha
        )}. Puede ajustarlos libremente sin afectar el ensayo original.`
      );
    }
  };

  const handleDateChange = (newDate) => {
    setFecha(newDate);
    const dayName = getDayNameFromISO(newDate);
    if (dayName === "Jueves") {
      setTipoCulto("Jueves - Culto general");
    } else if (dayName === "Domingo") {
      setTipoCulto("Domingo - Culto general");
    }
    const suggestedRehearsalISO = getRehearsalDateBeforeCulto(newDate);
    setFechaEnsayo(suggestedRehearsalISO);

    if (!editingId) {
      const matchingEnsayo = ensayos.find((e) => e.fecha === suggestedRehearsalISO);
      if (matchingEnsayo) {
        setSelectedEnsayoId(matchingEnsayo.id);
        loadRepertoireFromEnsayo(matchingEnsayo);
      } else {
        setSelectedEnsayoId("");
      }
    }
  };

  const resetForm = () => {
    const defaultDate = getNextWeekdayISO(0);
    setEditingId(null);
    setFecha(defaultDate);
    setTipoCulto(
      getDayNameFromISO(defaultDate) === "Jueves"
        ? "Jueves - Culto general"
        : "Domingo - Culto general"
    );
    setSelectedEnsayoId("");
    setFechaEnsayo(getRehearsalDateBeforeCulto(defaultDate));
    setHoraEnsayo(DEFAULT_REHEARSAL_TIME);
    setHimnos([]);
    setAlabanzas([]);
    setObservaciones("");
  };

  const handleOpenNew = (presetDay) => {
    resetForm();
    const targetDate =
      presetDay === "jueves" ? getNextWeekdayISO(4) : getNextWeekdayISO(0);
    const targetTipo =
      presetDay === "jueves"
        ? "Jueves - Culto general"
        : "Domingo - Culto general";
    const suggestedRehearsal = getRehearsalDateBeforeCulto(targetDate);

    setFecha(targetDate);
    setTipoCulto(targetTipo);
    setFechaEnsayo(suggestedRehearsal);
    setHoraEnsayo(DEFAULT_REHEARSAL_TIME);
    setModalError("");

    let initEnsayoId = "";
    let initHimnos = [];
    let initAlabanzas = [];
    const exactEnsayo = ensayos.find((e) => e.fecha === suggestedRehearsal);
    if (exactEnsayo) {
      initEnsayoId = exactEnsayo.id;
      setSelectedEnsayoId(exactEnsayo.id);
      initHimnos = Array.isArray(exactEnsayo.himnos)
        ? exactEnsayo.himnos.map((h, i) => ({
            id: h.id || `h_sync_${Date.now()}_${i}`,
            numero: h.numero || "",
            titulo: h.titulo || "",
            observaciones: h.observaciones || "",
          }))
        : [];
      initAlabanzas = Array.isArray(exactEnsayo.alabanzas)
        ? exactEnsayo.alabanzas.map((a, i) => ({
            id: a.id || `a_sync_${Date.now()}_${i}`,
            titulo: a.titulo || "",
            responsable: a.responsable || "",
            observaciones: a.observaciones || "",
          }))
        : [];
      setHimnos(initHimnos);
      setAlabanzas(initAlabanzas);
      setFechaEnsayo(exactEnsayo.fecha);
      setHoraEnsayo(exactEnsayo.hora || DEFAULT_REHEARSAL_TIME);
    }

    setInitialSnapshot(
      JSON.stringify({
        fecha: targetDate,
        tipoCulto: targetTipo,
        selectedEnsayoId: initEnsayoId,
        himnos: initHimnos,
        alabanzas: initAlabanzas,
        observaciones: "",
      })
    );
    setShowForm(true);
  };

  const handleOpenEdit = (prog) => {
    const targetFecha = prog.fecha || getTodayISO();
    const initTipo = prog.tipoCulto || "Domingo - Culto general";
    const initEnsayoId = prog.ensayoId || prog.fechaEnsayo || "";
    const initHimnos = Array.isArray(prog.himnos)
      ? prog.himnos.map((h) => ({ ...h }))
      : [];
    const initAlabanzas = Array.isArray(prog.alabanzas)
      ? prog.alabanzas.map((a) => ({ ...a }))
      : [];
    const initObs = prog.observaciones || "";

    setEditingId(prog.id);
    setFecha(targetFecha);
    setTipoCulto(initTipo);
    setSelectedEnsayoId(initEnsayoId);
    setFechaEnsayo(prog.fechaEnsayo || getRehearsalDateBeforeCulto(targetFecha));
    setHoraEnsayo(prog.horaEnsayo || DEFAULT_REHEARSAL_TIME);
    setHimnos(initHimnos);
    setAlabanzas(initAlabanzas);
    setObservaciones(initObs);
    setModalError("");
    setInitialSnapshot(
      JSON.stringify({
        fecha: targetFecha,
        tipoCulto: initTipo,
        selectedEnsayoId: initEnsayoId,
        himnos: initHimnos,
        alabanzas: initAlabanzas,
        observaciones: initObs,
      })
    );
    setShowForm(true);
  };

  // --- Popup para Agregar / Editar Himnos y Alabanzas del Culto ---
  const openSongModal = (type, editIndex = null, initialData = null) => {
    setSongModal({
      isOpen: true,
      type,
      editIndex,
      initialData,
    });
  };

  const closeSongModal = () => {
    setSongModal({
      isOpen: false,
      type: "himno",
      editIndex: null,
      initialData: null,
    });
  };

  const handleSaveSongFromModal = (data) => {
    const { type, editIndex } = songModal;
    if (type === "himno") {
      if (editIndex !== null) {
        setHimnos((prev) =>
          prev.map((h, i) => (i === editIndex ? { ...h, ...data } : h))
        );
      } else {
        setHimnos((prev) => [
          ...prev,
          { id: `h_${Date.now()}_${prev.length}`, ...data },
        ]);
      }
    } else {
      if (editIndex !== null) {
        setAlabanzas((prev) =>
          prev.map((a, i) => (i === editIndex ? { ...a, ...data } : a))
        );
      } else {
        setAlabanzas((prev) => [
          ...prev,
          { id: `a_${Date.now()}_${prev.length}`, ...data },
        ]);
      }
    }
  };

  const moveItem = (list, setList, index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    const copy = [...list];
    const temp = copy[index];
    copy[index] = copy[targetIdx];
    copy[targetIdx] = temp;
    setList(copy);
  };

  const removeItem = (list, setList, index) => {
    setList(list.filter((_, i) => i !== index));
  };

  const persistProgramacion = async () => {
    const linkedEnsayoDoc = selectedEnsayoId
      ? ensayos.find(
          (en) => en.id === selectedEnsayoId || en.fecha === selectedEnsayoId
        )
      : null;

    const effectiveFechaEnsayo =
      linkedEnsayoDoc?.fecha || fechaEnsayo || getRehearsalDateBeforeCulto(fecha);

    setSaving(true);
    setModalError("");
    try {
      const docId = editingId || `culto_${fecha}`;
      const diaSemana = getDayNameFromISO(fecha);
      const fechaDisplay = formatFullDateLabel(fecha);
      const cleanHoraEnsayo = (
        linkedEnsayoDoc?.hora ||
        horaEnsayo ||
        DEFAULT_REHEARSAL_TIME
      ).trim();

      await setDoc(
        doc(db, "coro_programaciones", docId),
        {
          fecha,
          diaSemana,
          fechaDisplay,
          tipoCulto,
          ensayoId: linkedEnsayoDoc ? linkedEnsayoDoc.id : selectedEnsayoId || "",
          ensayoDisplay: linkedEnsayoDoc
            ? formatFullDateLabel(linkedEnsayoDoc.fecha)
            : formatFullDateLabel(effectiveFechaEnsayo),
          fechaEnsayo: effectiveFechaEnsayo,
          diaEnsayo: getDayNameFromISO(effectiveFechaEnsayo),
          horaEnsayo: cleanHoraEnsayo,
          himnos: himnos.map((h, i) => ({ ...h, orden: i + 1 })),
          alabanzas: alabanzas.map((a, i) => ({ ...a, orden: i + 1 })),
          observaciones: observaciones.trim(),
          updatedAt: serverTimestamp(),
          ...(editingId ? {} : { createdAt: serverTimestamp() }),
        },
        { merge: true }
      );

      showTempFeedback(
        "success",
        `Programación definitiva del culto (${fechaDisplay}) guardada correctamente.`
      );
      setShowForm(false);
      resetForm();
    } catch (err) {
      console.error("Error guardando programación:", err);
      setModalError("No se pudo guardar la programación del culto. Intente nuevamente.");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProgramacion = async () => {
    if (!fecha) {
      setModalError("Seleccione la fecha del culto.");
      return;
    }

    const linkedEnsayoDoc = selectedEnsayoId
      ? ensayos.find(
          (en) => en.id === selectedEnsayoId || en.fecha === selectedEnsayoId
        )
      : null;

    const effectiveFechaEnsayo =
      linkedEnsayoDoc?.fecha || fechaEnsayo || getRehearsalDateBeforeCulto(fecha);

    if (effectiveFechaEnsayo && effectiveFechaEnsayo > fecha) {
      setModalError(
        "La fecha del ensayo relacionado no puede ser posterior a la fecha del culto."
      );
      return;
    }

    if (himnos.length === 0 && alabanzas.length === 0) {
      setModalError(
        "Agregue al menos un himno o una alabanza especial a la programación del culto."
      );
      return;
    }

    const duplicate = programaciones.find(
      (p) => p.fecha === fecha && p.id !== editingId
    );
    if (duplicate && !editingId) {
      setConfirmState({
        isOpen: true,
        type: "overwrite",
        prog: duplicate,
        loading: false,
      });
      return;
    }

    await persistProgramacion();
  };

  const handleDeleteProgramacion = (prog) => {
    setConfirmState({
      isOpen: true,
      type: "delete",
      prog,
      loading: false,
    });
  };

  const executeConfirmAction = async () => {
    const { type, prog } = confirmState;
    if (type === "overwrite") {
      setConfirmState({ isOpen: false, type: "", prog: null, loading: false });
      await persistProgramacion();
      return;
    }
    if (type === "delete" && prog) {
      setConfirmState((prev) => ({ ...prev, loading: true }));
      try {
        await deleteDoc(doc(db, "coro_programaciones", prog.id));
        setConfirmState({ isOpen: false, type: "", prog: null, loading: false });
        showTempFeedback("success", "Programación eliminada.");
      } catch (err) {
        console.error("Error eliminando programación:", err);
        showTempFeedback("error", "No se pudo eliminar la programación.");
        setConfirmState((prev) => ({ ...prev, loading: false }));
      }
    }
  };

  const todayISO = getTodayISO();
  const proximosList = useMemo(
    () =>
      [...programaciones]
        .filter((p) => (p.fecha || "") >= todayISO)
        .sort((a, b) => (a.fecha || "").localeCompare(b.fecha || "")),
    [programaciones, todayISO]
  );

  const anterioresList = useMemo(
    () =>
      [...programaciones]
        .filter((p) => (p.fecha || "") < todayISO)
        .sort((a, b) => (b.fecha || "").localeCompare(a.fecha || "")),
    [programaciones, todayISO]
  );

  const displayedList = activeView === "proximos" ? proximosList : anterioresList;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
      {/* Cabecera compacta */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveView("proximos")}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
              activeView === "proximos"
                ? "bg-[#1B2A47] text-white"
                : "bg-[#F8FAFC] text-slate-600 hover:text-[#1B2A47]"
            }`}
          >
            Próximos Cultos ({proximosList.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveView("anteriores")}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
              activeView === "anteriores"
                ? "bg-[#1B2A47] text-white"
                : "bg-[#F8FAFC] text-slate-600 hover:text-[#1B2A47]"
            }`}
          >
            Anteriores ({anterioresList.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleOpenNew("jueves")}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F1F5FA] hover:bg-[#1B2A47] text-[#1B2A47] hover:text-white border border-[#2A5FA0]/20 text-xs sm:text-sm font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Programar Jueves</span>
          </button>
          <button
            type="button"
            onClick={() => handleOpenNew("domingo")}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Programar Domingo</span>
          </button>
        </div>
      </div>

      {feedback.text && (
        <div
          className={`p-3.5 rounded-xl text-xs sm:text-sm font-medium border flex items-center justify-between ${
            feedback.type === "error"
              ? "bg-red-50 text-red-700 border-red-200"
              : "bg-[#F1F5FA] text-[#1B2A47] border-[#2A5FA0]/25"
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

      {/* Listado de Programaciones de Cultos */}
      <div>
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-[3px] border-slate-200 border-t-[#1B2A47] rounded-full animate-spin" />
          </div>
        ) : displayedList.length === 0 ? (
          <div className="py-12 px-6 text-center rounded-2xl border border-dashed border-slate-200 bg-[#F8FAFC]">
            <ListMusic className="w-9 h-9 text-slate-300 mx-auto mb-2.5" />
            <p className="text-sm font-semibold text-[#1B2A47]">
              {activeView === "proximos"
                ? "No hay próximos cultos programados"
                : "No hay programaciones anteriores registradas"}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {displayedList.map((prog) => {
              const rehearsalDate =
                prog.ensayoId ||
                prog.fechaEnsayo ||
                getRehearsalDateBeforeCulto(prog.fecha);
              const rehearsalTime = prog.horaEnsayo || DEFAULT_REHEARSAL_TIME;
              const isLinkedToSavedEnsayo = ensayos.some(
                (e) => e.id === prog.ensayoId || e.fecha === rehearsalDate
              );

              return (
                <div
                  key={prog.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs hover:shadow-md transition-all space-y-4"
                >
                  {/* Cabecera del Culto */}
                  <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-slate-100">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base sm:text-lg font-bold text-[#1B2A47]">
                          {formatFullDateLabel(prog.fecha)}
                        </h3>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#F1F5FA] text-[11px] font-semibold text-[#2A5FA0]">
                          {prog.tipoCulto || "Culto General"}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                        {isLinkedToSavedEnsayo ? (
                          <Link2 className="w-3.5 h-3.5 text-[#2A5FA0] shrink-0" />
                        ) : (
                          <Clock className="w-3.5 h-3.5 text-[#2A5FA0] shrink-0" />
                        )}
                        <span>
                          Ensayo relacionado:{" "}
                          <strong className="font-semibold text-[#1B2A47]">
                            {formatFullDateLabel(rehearsalDate)} · {rehearsalTime} hrs
                          </strong>
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(prog)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#1B2A47] hover:bg-[#F1F5FA] transition-colors"
                        title="Editar programación"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProgramacion(prog)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        title="Eliminar programación"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* HIMNOS DEFINITIVOS y ALABANZAS ESPECIALES DEFINITIVAS */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#1B2A47] mb-1.5">
                        HIMNOS ({prog.himnos?.length || 0})
                      </p>
                      {prog.himnos && prog.himnos.length > 0 ? (
                        <ol className="space-y-1 text-xs sm:text-sm">
                          {prog.himnos.map((h, i) => (
                            <li
                              key={h.id || i}
                              className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-slate-200/70"
                            >
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-[#2A5FA0]">{i + 1}.</span>
                                <span className="font-medium text-[#1B2A47] truncate">
                                  {h.numero ? `Himno N.º ${h.numero} - ` : ""}
                                  {h.titulo}
                                </span>
                              </div>
                              {h.observaciones && (
                                <p className="text-[11px] text-slate-500 pl-5 truncate">
                                  {h.observaciones}
                                </p>
                              )}
                            </li>
                          ))}
                        </ol>
                      ) : (
                        <p className="text-xs text-slate-400">Sin himnos.</p>
                      )}
                    </div>

                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#2A5FA0] mb-1.5">
                        ALABANZAS ESPECIALES ({prog.alabanzas?.length || 0})
                      </p>
                      {prog.alabanzas && prog.alabanzas.length > 0 ? (
                        <ol className="space-y-1 text-xs sm:text-sm">
                          {prog.alabanzas.map((a, i) => (
                            <li
                              key={a.id || i}
                              className="px-3 py-1.5 rounded-lg bg-[#F1F5FA]/60 border border-[#2A5FA0]/15"
                            >
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-[#2A5FA0]">{i + 1}.</span>
                                <span className="font-medium text-[#1B2A47] truncate">
                                  {a.titulo}
                                  {a.responsable ? (
                                    <span className="font-normal text-slate-600">
                                      {" "}
                                      · {a.responsable}
                                    </span>
                                  ) : null}
                                </span>
                              </div>
                              {a.observaciones && (
                                <p className="text-[11px] text-slate-500 pl-5 truncate">
                                  {a.observaciones}
                                </p>
                              )}
                            </li>
                          ))}
                        </ol>
                      ) : (
                        <p className="text-xs text-slate-400">Sin alabanzas.</p>
                      )}
                    </div>
                  </div>

                  {prog.observaciones && (
                    <p className="text-xs text-slate-600 pt-2 border-t border-slate-100">
                      <strong className="font-semibold text-[#1B2A47]">Nota: </strong>
                      {prog.observaciones}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Popup para Crear / Editar Programación de Culto */}
      <FormModal
        isOpen={showForm}
        onClose={() => {
          setShowForm(false);
          resetForm();
        }}
        onSubmit={handleSaveProgramacion}
        title={editingId ? "Editar Programación de Culto" : "Programar Nuevo Culto"}
        description={`${tipoCulto} — ${formatFullDateLabel(fecha)}`}
        icon={<ListMusic className="w-4 h-4 text-white" />}
        size="xl"
        isDirty={isFormDirty}
        submitting={saving}
        error={modalError}
        submitLabel={editingId ? "Guardar cambios" : "Guardar programación"}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
              Fecha del Culto ({getDayNameFromISO(fecha) || "Día"}){" "}
              <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              required
              value={fecha}
              onChange={(e) => handleDateChange(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] font-semibold focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
              Tipo de Culto
            </label>
            <select
              value={tipoCulto}
              onChange={(e) => setTipoCulto(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] font-semibold focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
            >
              <option value="Jueves - Culto general">Jueves: Culto general</option>
              <option value="Domingo - Culto general">Domingo: Culto general</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2A5FA0] mb-1.5 flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5" />
              <span>Ensayo Relacionado</span>
            </label>
            <select
              value={selectedEnsayoId}
              onChange={(e) => handleSelectEnsayoRelacionado(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#2A5FA0]/40 rounded-xl text-[#1B2A47] font-semibold focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
            >
              <option value="">-- Seleccionar ensayo registrado --</option>
              {ensayos.map((en) => {
                const hCount = en.himnos?.length || 0;
                const aCount = en.alabanzas?.length || 0;
                return (
                  <option key={en.id} value={en.id}>
                    {formatFullDateLabel(en.fecha)} ({hCount} himnos · {aCount} alabanzas)
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {selectedEnsayoId && (
          <div className="px-4 py-2.5 rounded-xl bg-[#F1F5FA] border border-[#2A5FA0]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#1B2A47]">
            <div className="flex items-center gap-2">
              <Link2 className="w-4 h-4 text-[#2A5FA0] shrink-0" />
              <span>
                Ensayo vinculado:{" "}
                <strong>{formatFullDateLabel(fechaEnsayo)}</strong>. Los cambios realizados aquí
                son propios de este culto y <strong>no alteran el ensayo original</strong>.
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleSelectEnsayoRelacionado(selectedEnsayoId)}
              className="text-xs font-bold text-[#2A5FA0] hover:text-[#1B2A47] underline shrink-0"
            >
              Volver a sincronizar
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* HIMNOS */}
          <div className="bg-[#F8FAFC] rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/80">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#1B2A47] flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#2A5FA0]" />
                <span>HIMNOS ({himnos.length})</span>
              </h4>
              <button
                type="button"
                onClick={() => openSongModal("himno")}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs font-semibold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar himno</span>
              </button>
            </div>
            {himnos.length === 0 ? (
              <p className="text-xs text-slate-400 py-3 text-center">
                Pulse «Agregar himno» o vincule un ensayo.
              </p>
            ) : (
              <ol className="space-y-1.5">
                {himnos.map((h, idx) => (
                  <li
                    key={h.id || idx}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#1B2A47] truncate">
                        <strong className="text-[#2A5FA0] mr-1">{idx + 1}.</strong>
                        {h.numero ? `Himno N.º ${h.numero} - ` : ""}
                        {h.titulo}
                      </p>
                      {h.observaciones && (
                        <p className="text-[11px] text-slate-500 truncate">
                          Obs: {h.observaciones}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveItem(himnos, setHimnos, idx, -1)}
                        disabled={idx === 0}
                        className="p-1 text-slate-400 hover:text-[#1B2A47] disabled:opacity-30"
                        title="Subir orden"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveItem(himnos, setHimnos, idx, 1)}
                        disabled={idx === himnos.length - 1}
                        className="p-1 text-slate-400 hover:text-[#1B2A47] disabled:opacity-30"
                        title="Bajar orden"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openSongModal("himno", idx, h)}
                        className="p-1 text-slate-400 hover:text-[#1B2A47]"
                        title="Editar himno"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(himnos, setHimnos, idx)}
                        className="p-1 text-slate-400 hover:text-red-600"
                        title="Quitar de este culto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>

          {/* ALABANZAS ESPECIALES */}
          <div className="bg-[#F8FAFC] rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/80">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#2A5FA0] flex items-center gap-2">
                <Music className="w-4 h-4 text-[#2A5FA0]" />
                <span>ALABANZAS ESPECIALES ({alabanzas.length})</span>
              </h4>
              <button
                type="button"
                onClick={() => openSongModal("alabanza")}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#2A5FA0] hover:bg-[#1B2A47] text-white text-xs font-semibold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar alabanza</span>
              </button>
            </div>
            {alabanzas.length === 0 ? (
              <p className="text-xs text-slate-400 py-3 text-center">
                Pulse «Agregar alabanza» o vincule un ensayo.
              </p>
            ) : (
              <ol className="space-y-1.5">
                {alabanzas.map((a, idx) => (
                  <li
                    key={a.id || idx}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-[#2A5FA0]/25 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#1B2A47] truncate">
                        <strong className="text-[#2A5FA0] mr-1">{idx + 1}.</strong>
                        {a.titulo}
                        {a.responsable ? (
                          <span className="font-normal text-slate-600">
                            {" "}
                            · {a.responsable}
                          </span>
                        ) : null}
                      </p>
                      {a.observaciones && (
                        <p className="text-[11px] text-slate-500 truncate">
                          Obs: {a.observaciones}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveItem(alabanzas, setAlabanzas, idx, -1)}
                        disabled={idx === 0}
                        className="p-1 text-slate-400 hover:text-[#1B2A47] disabled:opacity-30"
                        title="Subir orden"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveItem(alabanzas, setAlabanzas, idx, 1)}
                        disabled={idx === alabanzas.length - 1}
                        className="p-1 text-slate-400 hover:text-[#1B2A47] disabled:opacity-30"
                        title="Bajar orden"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openSongModal("alabanza", idx, a)}
                        className="p-1 text-slate-400 hover:text-[#1B2A47]"
                        title="Editar alabanza"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(alabanzas, setAlabanzas, idx)}
                        className="p-1 text-slate-400 hover:text-red-600"
                        title="Quitar de este culto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
            Observaciones adicionales{" "}
            <span className="font-normal text-slate-400">(Opcional)</span>
          </label>
          <textarea
            rows={2}
            value={observaciones}
            onChange={(e) => setObservaciones(e.target.value)}
            placeholder="Notas adicionales del culto..."
            className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
          />
        </div>
      </FormModal>

      {/* Popup de Confirmación para Eliminar o Sobrescribir Culto */}
      <ConfirmModal
        isOpen={confirmState.isOpen}
        onClose={() =>
          setConfirmState({ isOpen: false, type: "", prog: null, loading: false })
        }
        onConfirm={executeConfirmAction}
        loading={confirmState.loading}
        variant={confirmState.type === "delete" ? "danger" : "warning"}
        title={
          confirmState.type === "delete"
            ? "Eliminar programación de culto"
            : "Actualizar programación existente"
        }
        message={
          confirmState.type === "delete" && confirmState.prog
            ? `¿Estás seguro de que deseas eliminar la programación del ${formatFullDateLabel(
                confirmState.prog.fecha
              )}?`
            : `Ya existe una programación registrada para el ${formatFullDateLabel(
                fecha
              )}. ¿Deseas reemplazarla con los datos actuales?`
        }
        confirmLabel={
          confirmState.type === "delete" ? "Eliminar culto" : "Reemplazar programación"
        }
      />

      {/* Popup para Agregar / Editar Himnos y Alabanzas Especiales */}
      <CancionModal
        isOpen={songModal.isOpen}
        type={songModal.type}
        initialData={songModal.initialData}
        coristas={coristas}
        onClose={closeSongModal}
        onSave={handleSaveSongFromModal}
      />
    </div>
  );
}
