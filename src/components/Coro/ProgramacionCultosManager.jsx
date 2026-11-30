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
  Check,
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

  // Inputs para agregar o editar himno en el culto
  const [nuevoHimnoNum, setNuevoHimnoNum] = useState("");
  const [nuevoHimnoTitulo, setNuevoHimnoTitulo] = useState("");
  const [nuevoHimnoObs, setNuevoHimnoObs] = useState("");
  const [editingHimnoIdx, setEditingHimnoIdx] = useState(null);

  // Inputs para agregar o editar alabanza especial en el culto
  const [nuevaAlabanzaTitulo, setNuevaAlabanzaTitulo] = useState("");
  const [nuevaAlabanzaResp, setNuevaAlabanzaResp] = useState("");
  const [nuevaAlabanzaObs, setNuevaAlabanzaObs] = useState("");
  const [editingAlabanzaIdx, setEditingAlabanzaIdx] = useState(null);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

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

    return () => {
      unsubProgramaciones();
      unsubEnsayos();
    };
  }, []);

  const showTempFeedback = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback({ type: "", text: "" }), 4500);
  };

  /**
   * Copia de forma independiente los himnos y alabanzas de un ensayo hacia el formulario del culto.
   * Las modificaciones posteriores en el culto NO alteran el documento original del ensayo.
   */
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

    // Si existe un ensayo registrado exactamente en el sábado previo sugerido y estamos creando un culto nuevo, lo vinculamos y cargamos sus canciones automáticamente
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
    setNuevoHimnoNum("");
    setNuevoHimnoTitulo("");
    setNuevoHimnoObs("");
    setEditingHimnoIdx(null);
    setNuevaAlabanzaTitulo("");
    setNuevaAlabanzaResp("");
    setNuevaAlabanzaObs("");
    setEditingAlabanzaIdx(null);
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

    // Buscamos si ya hay un ensayo creado para el sábado previo (o el más reciente con canciones)
    const exactEnsayo = ensayos.find((e) => e.fecha === suggestedRehearsal);
    if (exactEnsayo) {
      setSelectedEnsayoId(exactEnsayo.id);
      loadRepertoireFromEnsayo(exactEnsayo);
    }

    setShowForm(true);
  };

  const handleOpenEdit = (prog) => {
    const targetFecha = prog.fecha || getTodayISO();
    setEditingId(prog.id);
    setFecha(targetFecha);
    setTipoCulto(prog.tipoCulto || "Domingo - Culto general");
    setSelectedEnsayoId(prog.ensayoId || prog.fechaEnsayo || "");
    setFechaEnsayo(prog.fechaEnsayo || getRehearsalDateBeforeCulto(targetFecha));
    setHoraEnsayo(prog.horaEnsayo || DEFAULT_REHEARSAL_TIME);
    setHimnos(
      Array.isArray(prog.himnos) ? prog.himnos.map((h) => ({ ...h })) : []
    );
    setAlabanzas(
      Array.isArray(prog.alabanzas) ? prog.alabanzas.map((a) => ({ ...a })) : []
    );
    setObservaciones(prog.observaciones || "");
    setNuevoHimnoNum("");
    setNuevoHimnoTitulo("");
    setNuevoHimnoObs("");
    setEditingHimnoIdx(null);
    setNuevaAlabanzaTitulo("");
    setNuevaAlabanzaResp("");
    setNuevaAlabanzaObs("");
    setEditingAlabanzaIdx(null);
    setShowForm(true);
  };

  // --- Gestión de Himnos Definitivos del Culto ---
  const handleAddOrUpdateHimno = () => {
    const cleanTitulo = nuevoHimnoTitulo.trim();
    const cleanNum = nuevoHimnoNum.trim();
    const cleanObs = nuevoHimnoObs.trim();
    if (!cleanTitulo && !cleanNum) return;

    const item = {
      id: `h_${Date.now()}_${himnos.length}`,
      numero: cleanNum,
      titulo: cleanTitulo || `Himno N.º ${cleanNum}`,
      observaciones: cleanObs,
    };

    if (editingHimnoIdx !== null) {
      setHimnos((prev) =>
        prev.map((h, i) => (i === editingHimnoIdx ? { ...item, id: h.id } : h))
      );
      setEditingHimnoIdx(null);
    } else {
      setHimnos((prev) => [...prev, item]);
    }
    setNuevoHimnoNum("");
    setNuevoHimnoTitulo("");
    setNuevoHimnoObs("");
  };

  const handleEditHimno = (idx) => {
    const h = himnos[idx];
    if (!h) return;
    setNuevoHimnoNum(h.numero || "");
    setNuevoHimnoTitulo(h.titulo || "");
    setNuevoHimnoObs(h.observaciones || "");
    setEditingHimnoIdx(idx);
  };

  // --- Gestión de Alabanzas Especiales Definitivas del Culto ---
  const handleAddOrUpdateAlabanza = () => {
    const cleanTitulo = nuevaAlabanzaTitulo.trim();
    const cleanResp = nuevaAlabanzaResp.trim();
    const cleanObs = nuevaAlabanzaObs.trim();
    if (!cleanTitulo) return;

    const item = {
      id: `a_${Date.now()}_${alabanzas.length}`,
      titulo: cleanTitulo,
      responsable: cleanResp,
      observaciones: cleanObs,
    };

    if (editingAlabanzaIdx !== null) {
      setAlabanzas((prev) =>
        prev.map((a, i) => (i === editingAlabanzaIdx ? { ...item, id: a.id } : a))
      );
      setEditingAlabanzaIdx(null);
    } else {
      setAlabanzas((prev) => [...prev, item]);
    }
    setNuevaAlabanzaTitulo("");
    setNuevaAlabanzaResp("");
    setNuevaAlabanzaObs("");
  };

  const handleEditAlabanza = (idx) => {
    const a = alabanzas[idx];
    if (!a) return;
    setNuevaAlabanzaTitulo(a.titulo || "");
    setNuevaAlabanzaResp(a.responsable || "");
    setNuevaAlabanzaObs(a.observaciones || "");
    setEditingAlabanzaIdx(idx);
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

  const handleSaveProgramacion = async (e) => {
    e.preventDefault();
    if (!fecha) {
      showTempFeedback("error", "Seleccione la fecha del culto.");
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
      showTempFeedback(
        "error",
        "La fecha del ensayo relacionado no puede ser posterior a la fecha del culto."
      );
      return;
    }

    const finalHimnos = [...himnos];
    if (nuevoHimnoTitulo.trim() || nuevoHimnoNum.trim()) {
      finalHimnos.push({
        id: `h_${Date.now()}`,
        numero: nuevoHimnoNum.trim(),
        titulo: nuevoHimnoTitulo.trim() || `Himno N.º ${nuevoHimnoNum.trim()}`,
        observaciones: nuevoHimnoObs.trim(),
      });
    }

    const finalAlabanzas = [...alabanzas];
    if (nuevaAlabanzaTitulo.trim()) {
      finalAlabanzas.push({
        id: `a_${Date.now()}`,
        titulo: nuevaAlabanzaTitulo.trim(),
        responsable: nuevaAlabanzaResp.trim(),
        observaciones: nuevaAlabanzaObs.trim(),
      });
    }

    if (finalHimnos.length === 0 && finalAlabanzas.length === 0) {
      showTempFeedback(
        "error",
        "Agregue al menos un himno o una alabanza especial a la programación del culto."
      );
      return;
    }

    const duplicate = programaciones.find(
      (p) => p.fecha === fecha && p.id !== editingId
    );
    if (duplicate && !editingId) {
      if (
        !window.confirm(
          `Ya existe una programación para el ${formatFullDateLabel(
            fecha
          )}. ¿Desea actualizarla?`
        )
      ) {
        return;
      }
    }

    setSaving(true);
    try {
      const docId = editingId || `culto_${fecha}`;
      const diaSemana = getDayNameFromISO(fecha);
      const fechaDisplay = formatFullDateLabel(fecha);
      const cleanHoraEnsayo = (
        linkedEnsayoDoc?.hora ||
        horaEnsayo ||
        DEFAULT_REHEARSAL_TIME
      ).trim();

      // Guardamos el culto con una copia independiente de los himnos y alabanzas
      // y la referencia `ensayoId` al ensayo del cual proviene la planificación.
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
          himnos: finalHimnos.map((h, i) => ({ ...h, orden: i + 1 })),
          alabanzas: finalAlabanzas.map((a, i) => ({ ...a, orden: i + 1 })),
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
      showTempFeedback("error", "No se pudo guardar la programación del culto.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProgramacion = async (prog) => {
    if (
      !window.confirm(
        `¿Está seguro de eliminar la programación del ${formatFullDateLabel(prog.fecha)}?`
      )
    ) {
      return;
    }

    try {
      await deleteDoc(doc(db, "coro_programaciones", prog.id));
      showTempFeedback("success", "Programación eliminada.");
    } catch (err) {
      console.error("Error eliminando programación:", err);
      showTempFeedback("error", "No se pudo eliminar la programación.");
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
      {/* Cabecera compacta: Pestañas a la izquierda, botones de acción a la derecha */}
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

      {/* Formulario de Programación del Culto con Selector de Ensayo Relacionado */}
      {showForm && (
        <form
          onSubmit={handleSaveProgramacion}
          className="p-5 sm:p-6 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-5"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#2A5FA0]">
                {editingId ? "Editar Programación de Culto" : "Crear Culto General"}
              </span>
              <h3 className="text-base sm:text-lg font-bold text-[#1B2A47]">
                {tipoCulto} — {formatFullDateLabel(fecha)}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                resetForm();
              }}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* 1. Fecha del Culto, Tipo de Culto y Selector de Ensayo Relacionado */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                Fecha del Culto ({getDayNameFromISO(fecha) || "Día"}) *
              </label>
              <input
                type="date"
                required
                value={fecha}
                onChange={(e) => handleDateChange(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#1B2A47] font-semibold focus:outline-none focus:border-[#2A5FA0]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                Tipo de Culto
              </label>
              <select
                value={tipoCulto}
                onChange={(e) => setTipoCulto(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#1B2A47] font-semibold focus:outline-none focus:border-[#2A5FA0]"
              >
                <option value="Jueves - Culto general">Jueves: Culto general</option>
                <option value="Domingo - Culto general">Domingo: Culto general</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2A5FA0] mb-1 flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5" />
                <span>Ensayo Relacionado (Carga canciones)</span>
              </label>
              <select
                value={selectedEnsayoId}
                onChange={(e) => handleSelectEnsayoRelacionado(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-[#2A5FA0]/40 rounded-xl text-[#1B2A47] font-semibold focus:outline-none focus:border-[#2A5FA0]"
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
                  <strong>{formatFullDateLabel(fechaEnsayo)}</strong>. Las modificaciones que
                  realice aquí son exclusivas para este culto y{" "}
                  <strong>no alteran el ensayo original</strong>.
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleSelectEnsayoRelacionado(selectedEnsayoId)}
                className="text-xs font-bold text-[#2A5FA0] hover:text-[#1B2A47] underline shrink-0"
              >
                Volver a sincronizar desde el ensayo
              </button>
            </div>
          )}

          {/* 2. HIMNOS DEFINITIVOS y ALABANZAS ESPECIALES DEFINITIVAS */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* HIMNOS */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#1B2A47] flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#2A5FA0]" />
                  <span>HIMNOS ({himnos.length})</span>
                </h4>
                {editingHimnoIdx !== null && (
                  <span className="text-[11px] font-semibold text-[#2A5FA0]">
                    Editando #{editingHimnoIdx + 1}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  value={nuevoHimnoNum}
                  onChange={(e) => setNuevoHimnoNum(e.target.value)}
                  placeholder="N.º"
                  className="sm:col-span-3 px-2.5 py-1.5 text-xs bg-[#F8FAFC] border border-slate-200 rounded-lg text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                />
                <input
                  type="text"
                  value={nuevoHimnoTitulo}
                  onChange={(e) => setNuevoHimnoTitulo(e.target.value)}
                  placeholder="Nombre del himno..."
                  className="sm:col-span-5 px-2.5 py-1.5 text-xs bg-[#F8FAFC] border border-slate-200 rounded-lg text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                />
                <input
                  type="text"
                  value={nuevoHimnoObs}
                  onChange={(e) => setNuevoHimnoObs(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddOrUpdateHimno();
                    }
                  }}
                  placeholder="Obs. (Opc.)"
                  className="sm:col-span-4 px-2.5 py-1.5 text-xs bg-[#F8FAFC] border border-slate-200 rounded-lg text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleAddOrUpdateHimno}
                  className="px-3.5 py-1.5 rounded-lg bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs font-semibold transition-colors"
                >
                  {editingHimnoIdx !== null ? "Actualizar himno" : "Añadir himno"}
                </button>
              </div>

              {himnos.length > 0 && (
                <ol className="space-y-1.5">
                  {himnos.map((h, idx) => (
                    <li
                      key={h.id || idx}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#F8FAFC] border border-slate-200/80 text-xs sm:text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[#1B2A47] truncate">
                          <strong className="text-[#2A5FA0] mr-1.5">{idx + 1}.</strong>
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
                          onClick={() => handleEditHimno(idx)}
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
            <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#2A5FA0] flex items-center gap-2">
                  <Music className="w-4 h-4 text-[#2A5FA0]" />
                  <span>ALABANZAS ESPECIALES ({alabanzas.length})</span>
                </h4>
                {editingAlabanzaIdx !== null && (
                  <span className="text-[11px] font-semibold text-[#2A5FA0]">
                    Editando #{editingAlabanzaIdx + 1}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  value={nuevaAlabanzaTitulo}
                  onChange={(e) => setNuevaAlabanzaTitulo(e.target.value)}
                  placeholder="Título de la alabanza..."
                  className="sm:col-span-5 px-2.5 py-1.5 text-xs bg-[#F8FAFC] border border-slate-200 rounded-lg text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                />
                <input
                  type="text"
                  value={nuevaAlabanzaResp}
                  onChange={(e) => setNuevaAlabanzaResp(e.target.value)}
                  placeholder="Responsable / Solista (Opc.)"
                  className="sm:col-span-4 px-2.5 py-1.5 text-xs bg-[#F8FAFC] border border-slate-200 rounded-lg text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                />
                <input
                  type="text"
                  value={nuevaAlabanzaObs}
                  onChange={(e) => setNuevaAlabanzaObs(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddOrUpdateAlabanza();
                    }
                  }}
                  placeholder="Obs. (Opc.)"
                  className="sm:col-span-3 px-2.5 py-1.5 text-xs bg-[#F8FAFC] border border-slate-200 rounded-lg text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleAddOrUpdateAlabanza}
                  className="px-3.5 py-1.5 rounded-lg bg-[#2A5FA0] hover:bg-[#1B2A47] text-white text-xs font-semibold transition-colors"
                >
                  {editingAlabanzaIdx !== null
                    ? "Actualizar alabanza"
                    : "Añadir alabanza"}
                </button>
              </div>

              {alabanzas.length > 0 && (
                <ol className="space-y-1.5">
                  {alabanzas.map((a, idx) => (
                    <li
                      key={a.id || idx}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#F1F5FA]/60 border border-[#2A5FA0]/20 text-xs sm:text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[#1B2A47] truncate">
                          <strong className="text-[#2A5FA0] mr-1.5">{idx + 1}.</strong>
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
                          onClick={() => handleEditAlabanza(idx)}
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

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <input
              type="text"
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              placeholder="Observaciones adicionales del culto (opcional)..."
              className="flex-1 max-w-lg px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#1B2A47] focus:outline-none focus:border-[#2A5FA0]"
            />

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-6 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#1B2A47] hover:bg-[#2A5FA0] shadow-sm transition-colors disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                <span>{saving ? "Guardando..." : "Guardar Programación"}</span>
              </button>
            </div>
          </div>
        </form>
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
    </div>
  );
}
