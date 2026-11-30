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
  Calendar,
  Clock,
  Plus,
  Trash2,
  Edit2,
  ArrowUp,
  ArrowDown,
  BookOpen,
  Music,
  Check,
  X,
} from "lucide-react";
import {
  DEFAULT_REHEARSAL_TIME,
  getTodayISO,
  getDayNameFromISO,
  formatFullDateLabel,
  getRehearsalDateBeforeCulto,
} from "./coroUtils";

/**
 * Obtiene la fecha ISO (YYYY-MM-DD) del próximo jueves (4) o domingo (0)
 */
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
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState("proximos"); // 'proximos' | 'anteriores'

  // Estado del formulario de programación
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [fecha, setFecha] = useState(() => getNextWeekdayISO(0));
  const [tipoCulto, setTipoCulto] = useState("Domingo - Culto general");
  const [fechaEnsayo, setFechaEnsayo] = useState(() =>
    getRehearsalDateBeforeCulto(getNextWeekdayISO(0))
  );
  const [horaEnsayo, setHoraEnsayo] = useState(DEFAULT_REHEARSAL_TIME);
  const [himnos, setHimnos] = useState([]);
  const [alabanzas, setAlabanzas] = useState([]);
  const [observaciones, setObservaciones] = useState("");

  // Inputs temporales para agregar himno o alabanza
  const [nuevoHimnoNum, setNuevoHimnoNum] = useState("");
  const [nuevoHimnoTitulo, setNuevoHimnoTitulo] = useState("");
  const [nuevaAlabanzaTitulo, setNuevaAlabanzaTitulo] = useState("");

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  useEffect(() => {
    const q = query(collection(db, "coro_programaciones"), orderBy("fecha", "desc"));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setProgramaciones(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      (err) => {
        console.error("Error cargando programaciones:", err);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const diaSemanaDetectado = useMemo(() => getDayNameFromISO(fecha), [fecha]);
  const diaEnsayoDetectado = useMemo(() => getDayNameFromISO(fechaEnsayo), [fechaEnsayo]);

  const handleDateChange = (newDate) => {
    setFecha(newDate);
    const dayName = getDayNameFromISO(newDate);
    if (dayName === "Jueves") {
      setTipoCulto("Jueves - Culto general");
    } else if (dayName === "Domingo") {
      setTipoCulto("Domingo - Culto general");
    }
    // Actualizamos automáticamente la fecha del ensayo previo (sábado anterior al culto)
    setFechaEnsayo(getRehearsalDateBeforeCulto(newDate));
  };

  const showTempFeedback = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback({ type: "", text: "" }), 4500);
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
    setFechaEnsayo(getRehearsalDateBeforeCulto(defaultDate));
    setHoraEnsayo(DEFAULT_REHEARSAL_TIME);
    setHimnos([]);
    setAlabanzas([]);
    setObservaciones("");
    setNuevoHimnoNum("");
    setNuevoHimnoTitulo("");
    setNuevaAlabanzaTitulo("");
  };

  const handleOpenNew = (presetDay) => {
    resetForm();
    if (presetDay === "jueves") {
      const nextThu = getNextWeekdayISO(4);
      setFecha(nextThu);
      setTipoCulto("Jueves - Culto general");
      setFechaEnsayo(getRehearsalDateBeforeCulto(nextThu));
      setHoraEnsayo(DEFAULT_REHEARSAL_TIME);
    } else if (presetDay === "domingo") {
      const nextSun = getNextWeekdayISO(0);
      setFecha(nextSun);
      setTipoCulto("Domingo - Culto general");
      setFechaEnsayo(getRehearsalDateBeforeCulto(nextSun));
      setHoraEnsayo(DEFAULT_REHEARSAL_TIME);
    }
    setShowForm(true);
  };

  const handleOpenEdit = (prog) => {
    const targetFecha = prog.fecha || getTodayISO();
    setEditingId(prog.id);
    setFecha(targetFecha);
    setTipoCulto(prog.tipoCulto || "Domingo - Culto general");
    setFechaEnsayo(prog.fechaEnsayo || getRehearsalDateBeforeCulto(targetFecha));
    setHoraEnsayo(prog.horaEnsayo || DEFAULT_REHEARSAL_TIME);
    setHimnos(Array.isArray(prog.himnos) ? prog.himnos : []);
    setAlabanzas(Array.isArray(prog.alabanzas) ? prog.alabanzas : []);
    setObservaciones(prog.observaciones || "");
    setNuevoHimnoNum("");
    setNuevoHimnoTitulo("");
    setNuevaAlabanzaTitulo("");
    setShowForm(true);
  };

  const handleAddHimno = () => {
    const cleanTitulo = nuevoHimnoTitulo.trim();
    const cleanNum = nuevoHimnoNum.trim();
    if (!cleanTitulo && !cleanNum) return;

    setHimnos((prev) => [
      ...prev,
      {
        id: `h_${Date.now()}_${prev.length}`,
        numero: cleanNum,
        titulo: cleanTitulo || `Himno N.º ${cleanNum}`,
      },
    ]);
    setNuevoHimnoNum("");
    setNuevoHimnoTitulo("");
  };

  const handleAddAlabanza = () => {
    const cleanTitulo = nuevaAlabanzaTitulo.trim();
    if (!cleanTitulo) return;

    setAlabanzas((prev) => [
      ...prev,
      {
        id: `a_${Date.now()}_${prev.length}`,
        titulo: cleanTitulo,
      },
    ]);
    setNuevaAlabanzaTitulo("");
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

    if (fechaEnsayo && fechaEnsayo >= fecha) {
      showTempFeedback(
        "error",
        "El ensayo debe programarse días antes de la fecha del culto, no el mismo día ni después."
      );
      return;
    }

    const finalHimnos = [...himnos];
    if (nuevoHimnoTitulo.trim() || nuevoHimnoNum.trim()) {
      finalHimnos.push({
        id: `h_${Date.now()}`,
        numero: nuevoHimnoNum.trim(),
        titulo: nuevoHimnoTitulo.trim() || `Himno N.º ${nuevoHimnoNum.trim()}`,
      });
    }

    const finalAlabanzas = [...alabanzas];
    if (nuevaAlabanzaTitulo.trim()) {
      finalAlabanzas.push({
        id: `a_${Date.now()}`,
        titulo: nuevaAlabanzaTitulo.trim(),
      });
    }

    if (finalHimnos.length === 0 && finalAlabanzas.length === 0) {
      showTempFeedback(
        "error",
        "Agregue al menos un himno o una alabanza especial a la programación."
      );
      return;
    }

    const duplicate = programaciones.find((p) => p.fecha === fecha && p.id !== editingId);
    if (duplicate && !editingId) {
      if (
        !window.confirm(
          `Ya existe una programación registrada para el ${formatFullDateLabel(
            fecha
          )}. ¿Desea actualizar la programación de esa fecha?`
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
      const cleanFechaEnsayo = fechaEnsayo || getRehearsalDateBeforeCulto(fecha);
      const cleanHoraEnsayo = (horaEnsayo || DEFAULT_REHEARSAL_TIME).trim();

      await setDoc(
        doc(db, "coro_programaciones", docId),
        {
          fecha,
          diaSemana,
          fechaDisplay,
          tipoCulto,
          fechaEnsayo: cleanFechaEnsayo,
          diaEnsayo: getDayNameFromISO(cleanFechaEnsayo),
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
        `Programación del ${fechaDisplay} (con ensayo el ${formatFullDateLabel(
          cleanFechaEnsayo
        )} a las ${cleanHoraEnsayo} hrs) guardada correctamente.`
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
      showTempFeedback("success", "Programación eliminada correctamente.");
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
    <div className="space-y-6">
      {/* Cabecera */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div>
            <h2 className="text-2xl font-bold text-[#1B2A47] flex items-center gap-2.5">
              <ListMusic className="w-6 h-6 text-[#2A5FA0]" />
              <span>Programación de Cultos</span>
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Organice anticipadamente el ensayo previo (ej. Sábado 17:30 hrs) y los himnos y
              alabanzas especiales para los cultos generales de jueves y domingo.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleOpenNew("jueves")}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F1F5FA] hover:bg-[#1B2A47] text-[#1B2A47] hover:text-white border border-[#2A5FA0]/20 text-xs sm:text-sm font-semibold transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Programar Jueves</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenNew("domingo")}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Programar Domingo</span>
            </button>
          </div>
        </div>

        {feedback.text && (
          <div
            className={`mt-5 p-3.5 rounded-xl text-xs sm:text-sm font-medium border flex items-center justify-between ${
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

        {/* Formulario de Programación */}
        {showForm && (
          <form
            onSubmit={handleSaveProgramacion}
            className="mt-6 p-5 sm:p-7 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-6 animate-fadeIn"
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#2A5FA0]">
                  {editingId ? "Editando programación" : "Nueva programación de culto"}
                </span>
                <h3 className="text-lg font-bold text-[#1B2A47]">
                  {tipoCulto} — {formatFullDateLabel(fecha)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Datos del Culto: Fecha, Día automático y Tipo de Culto */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
                  Fecha del Culto <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={fecha}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className="w-full px-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-[#1B2A47] font-semibold focus:outline-none focus:border-[#2A5FA0]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
                  Día del Culto
                </label>
                <div className="w-full px-4 py-2.5 text-sm bg-white/80 border border-slate-200 rounded-xl text-[#2A5FA0] font-bold flex items-center gap-2">
                  <Calendar className="w-4 h-4 shrink-0" />
                  <span>{diaSemanaDetectado || "—"}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
                  Tipo de Culto
                </label>
                <select
                  value={tipoCulto}
                  onChange={(e) => setTipoCulto(e.target.value)}
                  className="w-full px-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-[#1B2A47] font-semibold focus:outline-none focus:border-[#2A5FA0]"
                >
                  <option value="Jueves - Culto general">Jueves: Culto general</option>
                  <option value="Domingo - Culto general">Domingo: Culto general</option>
                </select>
              </div>
            </div>

            {/* Bloque Ensayo Previo (Días antes del culto, ej. Sábado 17:30 hrs) */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[#F1F5FA]/80 border border-[#2A5FA0]/20 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#2A5FA0]">
                    Ensayo Previo de Preparación (Días antes del culto)
                  </span>
                  <p className="text-xs text-slate-600">
                    El ensayo se realiza días antes del culto general (por ejemplo, el día{" "}
                    <strong>Sábado a las 17:30 hrs</strong>).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFechaEnsayo(getRehearsalDateBeforeCulto(fecha));
                    setHoraEnsayo(DEFAULT_REHEARSAL_TIME);
                  }}
                  className="text-xs font-semibold text-[#2A5FA0] hover:text-[#1B2A47] underline self-start sm:self-center shrink-0"
                >
                  Usar Sábado previo · 17:30
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
                    Fecha del Ensayo Previo
                  </label>
                  <input
                    type="date"
                    max={fecha}
                    value={fechaEnsayo}
                    onChange={(e) => setFechaEnsayo(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#1B2A47] font-semibold focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
                    Día del Ensayo
                  </label>
                  <div className="w-full px-3.5 py-2 text-sm bg-white/80 border border-slate-200 rounded-xl text-[#1B2A47] font-semibold flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#2A5FA0] shrink-0" />
                    <span>{diaEnsayoDetectado || "—"}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
                    Hora del Ensayo
                  </label>
                  <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3.5 py-2">
                    <Clock className="w-4 h-4 text-[#2A5FA0] shrink-0" />
                    <input
                      type="time"
                      value={horaEnsayo}
                      onChange={(e) => setHoraEnsayo(e.target.value)}
                      className="w-full text-sm font-semibold text-[#1B2A47] bg-transparent focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Separación clara: Columna 1 HIMNOS | Columna 2 ALABANZAS ESPECIALES */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Bloque HIMNOS */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h4 className="text-sm font-bold uppercase tracking-wider text-[#1B2A47] flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#2A5FA0]" />
                    <span>HIMNOS ({himnos.length})</span>
                  </h4>
                  <span className="text-[11px] text-slate-400">Orden de interpretación</span>
                </div>

                {/* Agregar nuevo himno */}
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={nuevoHimnoNum}
                    onChange={(e) => setNuevoHimnoNum(e.target.value)}
                    placeholder="N.º (Ej. 120)"
                    className="sm:w-28 px-3 py-2 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                  <input
                    type="text"
                    value={nuevoHimnoTitulo}
                    onChange={(e) => setNuevoHimnoTitulo(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddHimno();
                      }
                    }}
                    placeholder="Título (Ej. Sublime Gracia)"
                    className="flex-1 px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                  <button
                    type="button"
                    onClick={handleAddHimno}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs font-semibold transition-colors shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Añadir</span>
                  </button>
                </div>

                {/* Lista ordenada de himnos */}
                {himnos.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">
                    No se han añadido himnos todavía.
                  </p>
                ) : (
                  <ol className="space-y-2">
                    {himnos.map((h, idx) => (
                      <li
                        key={h.id || idx}
                        className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F8FAFC] border border-slate-200/80"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-6 h-6 rounded-full bg-[#1B2A47] text-white text-xs font-bold flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <span className="text-sm font-semibold text-[#1B2A47] truncate">
                            {h.numero ? `Himno N.º ${h.numero} - ` : ""}
                            {h.titulo}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => moveItem(himnos, setHimnos, idx, -1)}
                            disabled={idx === 0}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-[#1B2A47] hover:bg-white disabled:opacity-30"
                            title="Subir orden"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveItem(himnos, setHimnos, idx, 1)}
                            disabled={idx === himnos.length - 1}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-[#1B2A47] hover:bg-white disabled:opacity-30"
                            title="Bajar orden"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeItem(himnos, setHimnos, idx)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                            title="Quitar himno"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              {/* Bloque ALABANZAS ESPECIALES */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h4 className="text-sm font-bold uppercase tracking-wider text-[#2A5FA0] flex items-center gap-2">
                    <Music className="w-4 h-4 text-[#2A5FA0]" />
                    <span>ALABANZAS ESPECIALES ({alabanzas.length})</span>
                  </h4>
                  <span className="text-[11px] text-slate-400">Orden de interpretación</span>
                </div>

                {/* Agregar nueva alabanza */}
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={nuevaAlabanzaTitulo}
                    onChange={(e) => setNuevaAlabanzaTitulo(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddAlabanza();
                      }
                    }}
                    placeholder="Título (Ej. En tu presencia)"
                    className="flex-1 px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                  <button
                    type="button"
                    onClick={handleAddAlabanza}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#2A5FA0] hover:bg-[#1B2A47] text-white text-xs font-semibold transition-colors shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Añadir</span>
                  </button>
                </div>

                {/* Lista ordenada de alabanzas */}
                {alabanzas.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">
                    No se han añadido alabanzas especiales todavía.
                  </p>
                ) : (
                  <ol className="space-y-2">
                    {alabanzas.map((a, idx) => (
                      <li
                        key={a.id || idx}
                        className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F1F5FA]/60 border border-[#2A5FA0]/20"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-6 h-6 rounded-full bg-[#2A5FA0] text-white text-xs font-bold flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <span className="text-sm font-semibold text-[#1B2A47] truncate">
                            {a.titulo}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => moveItem(alabanzas, setAlabanzas, idx, -1)}
                            disabled={idx === 0}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-[#1B2A47] hover:bg-white disabled:opacity-30"
                            title="Subir orden"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveItem(alabanzas, setAlabanzas, idx, 1)}
                            disabled={idx === alabanzas.length - 1}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-[#1B2A47] hover:bg-white disabled:opacity-30"
                            title="Bajar orden"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeItem(alabanzas, setAlabanzas, idx)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                            title="Quitar alabanza"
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

            {/* Observaciones adicionales */}
            <div>
              <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
                Observaciones Adicionales <span className="font-normal text-slate-400">(Opcional)</span>
              </label>
              <textarea
                rows={2}
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value)}
                placeholder="Indicaciones de tonalidad, uniforme, introducción instrumental, etc."
                className="w-full px-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-[#1B2A47] focus:outline-none focus:border-[#2A5FA0]"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-7 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#1B2A47] hover:bg-[#2A5FA0] shadow-sm transition-colors disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                <span>{saving ? "Guardando..." : "Guardar Programación"}</span>
              </button>
            </div>
          </form>
        )}

        {/* Pestañas Próximos Cultos / Cultos Anteriores */}
        <div className="mt-6 flex items-center gap-2 border-b border-slate-200 pb-3">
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
            Programaciones Anteriores ({anterioresList.length})
          </button>
        </div>

        {/* Listado de Programaciones */}
        <div className="mt-6">
          {loading ? (
            <div className="flex justify-center py-14">
              <div className="w-8 h-8 border-[3px] border-slate-200 border-t-[#1B2A47] rounded-full animate-spin" />
            </div>
          ) : displayedList.length === 0 ? (
            <div className="py-14 px-6 text-center rounded-2xl border border-dashed border-slate-200 bg-[#F8FAFC]">
              <ListMusic className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-semibold text-[#1B2A47]">
                {activeView === "proximos"
                  ? "No hay próximos cultos programados"
                  : "No hay programaciones anteriores registradas"}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Utilice los botones «Programar Jueves» o «Programar Domingo» para organizar los
                himnos y alabanzas especiales.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {displayedList.map((prog) => {
                const rehearsalDate =
                  prog.fechaEnsayo || getRehearsalDateBeforeCulto(prog.fecha);
                const rehearsalTime = prog.horaEnsayo || DEFAULT_REHEARSAL_TIME;

                return (
                  <div
                    key={prog.id}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-5"
                  >
                    <div className="space-y-4">
                      {/* Cabecera de la tarjeta */}
                      <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
                        <div>
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F1F5FA] text-[11px] font-bold uppercase tracking-wider text-[#2A5FA0] mb-1.5">
                            <Calendar className="w-3.5 h-3.5" />
                            <span>{prog.tipoCulto || "Culto general"}</span>
                          </span>
                          <h3 className="text-lg font-bold text-[#1B2A47]">
                            Culto general — {formatFullDateLabel(prog.fecha)}
                          </h3>
                          <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-[#2A5FA0] shrink-0" />
                            <span>
                              Ensayo previo:{" "}
                              <strong className="font-semibold text-[#1B2A47]">
                                {formatFullDateLabel(rehearsalDate)} · {rehearsalTime} hrs
                              </strong>
                            </span>
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(prog)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F1F5FA] text-[#1B2A47] hover:bg-[#1B2A47] hover:text-white text-xs font-semibold transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            <span>Editar</span>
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

                      {/* HIMNOS */}
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-[#1B2A47] mb-2">
                          HIMNOS:
                        </p>
                        {prog.himnos && prog.himnos.length > 0 ? (
                          <ol className="space-y-1.5 text-sm">
                            {prog.himnos.map((h, i) => (
                              <li
                                key={h.id || i}
                                className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-slate-200/70"
                              >
                                <span className="text-xs font-bold text-[#2A5FA0]">{i + 1}.</span>
                                <span className="font-medium text-[#1B2A47]">
                                  {h.numero ? `Himno N.º ${h.numero} - ` : ""}
                                  {h.titulo}
                                </span>
                              </li>
                            ))}
                          </ol>
                        ) : (
                          <p className="text-xs text-slate-400">Sin himnos asignados.</p>
                        )}
                      </div>

                      {/* ALABANZAS ESPECIALES */}
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-[#2A5FA0] mb-2">
                          ALABANZAS ESPECIALES:
                        </p>
                        {prog.alabanzas && prog.alabanzas.length > 0 ? (
                          <ol className="space-y-1.5 text-sm">
                            {prog.alabanzas.map((a, i) => (
                              <li
                                key={a.id || i}
                                className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#F1F5FA]/60 border border-[#2A5FA0]/15"
                              >
                                <span className="text-xs font-bold text-[#2A5FA0]">{i + 1}.</span>
                                <span className="font-medium text-[#1B2A47]">{a.titulo}</span>
                              </li>
                            ))}
                          </ol>
                        ) : (
                          <p className="text-xs text-slate-400">Sin alabanzas especiales asignadas.</p>
                        )}
                      </div>

                      {prog.observaciones && (
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-xs text-slate-600">
                          <strong className="font-semibold text-[#1B2A47]">Observaciones: </strong>
                          {prog.observaciones}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
