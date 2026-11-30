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
  ClipboardCheck,
  Calendar,
  Clock,
  CheckSquare,
  Square,
  Save,
  Search,
  CheckCircle2,
  History,
  Trash2,
  AlertCircle,
  BookOpen,
  User,
  X,
} from "lucide-react";
import {
  DEFAULT_REHEARSAL_TIME,
  getDefaultRehearsalSaturdayISO,
  getNextSaturdayISO,
  getDayNameFromISO,
  formatFullDateLabel,
} from "./coroUtils";

export default function AsistenciaManager() {
  const [coristas, setCoristas] = useState([]);
  const [ensayos, setEnsayos] = useState([]);
  const [loading, setLoading] = useState(true);

  // Por defecto el ensayo se programa en día sábado a las 17:30 hrs (días antes del culto)
  const [selectedDate, setSelectedDate] = useState(() => getDefaultRehearsalSaturdayISO());
  const [horaEnsayo, setHoraEnsayo] = useState(DEFAULT_REHEARSAL_TIME);
  const [searchTerm, setSearchTerm] = useState("");
  const [devocionalCita, setDevocionalCita] = useState("");
  const [devocionalEncargado, setDevocionalEncargado] = useState("");
  const [devocionalMensaje, setDevocionalMensaje] = useState("");
  const [observaciones, setObservaciones] = useState("");
  const [roster, setRoster] = useState([]);
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  useEffect(() => {
    const unsubCoristas = onSnapshot(
      query(collection(db, "coro_coristas"), orderBy("nombre", "asc")),
      (snap) => {
        setCoristas(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      (err) => {
        console.error("Error cargando coristas:", err);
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
      unsubCoristas();
      unsubEnsayos();
    };
  }, []);

  // Buscamos si ya existe un ensayo guardado para la fecha seleccionada
  const existingEnsayo = useMemo(
    () => ensayos.find((e) => e.fecha === selectedDate) || null,
    [ensayos, selectedDate]
  );

  // Sincronizamos la nómina cuando cambia la fecha o se cargan los datos
  useEffect(() => {
    if (loading) return;

    if (existingEnsayo) {
      setRoster(
        (existingEnsayo.registros || []).map((r) => ({
          coristaId: r.coristaId,
          nombre: r.nombre,
          telefono: r.telefono || "",
          estadoCorista: r.estadoCorista || "activo",
          presente: Boolean(r.presente),
        }))
      );
      setHoraEnsayo(existingEnsayo.hora || DEFAULT_REHEARSAL_TIME);
      setDevocionalCita(
        existingEnsayo.devocionalCita || existingEnsayo.devocional?.cita || ""
      );
      setDevocionalEncargado(
        existingEnsayo.devocionalEncargado || existingEnsayo.devocional?.encargado || ""
      );
      setDevocionalMensaje(
        existingEnsayo.devocionalMensaje || existingEnsayo.devocional?.mensaje || ""
      );
      setObservaciones(existingEnsayo.observaciones || "");
      setIsDirty(false);
    } else {
      const activos = coristas
        .filter((c) => c.estado !== "inactivo")
        .map((c) => ({
          coristaId: c.id,
          nombre: c.nombre,
          telefono: c.telefono || "",
          estadoCorista: "activo",
          presente: false,
        }));
      setRoster(activos);
      setHoraEnsayo(DEFAULT_REHEARSAL_TIME);
      setDevocionalCita("");
      setDevocionalEncargado("");
      setDevocionalMensaje("");
      setObservaciones("");
      setIsDirty(false);
    }
  }, [selectedDate, existingEnsayo, coristas, loading]);

  const showTempFeedback = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback({ type: "", text: "" }), 4500);
  };

  const handleTogglePresente = (coristaId, index) => {
    setRoster((prev) =>
      prev.map((item, idx) => {
        const isTarget = item.coristaId ? item.coristaId === coristaId : idx === index;
        return isTarget ? { ...item, presente: !item.presente } : item;
      })
    );
    setIsDirty(true);
  };

  const totalCoristas = roster.length;
  const presentesCount = roster.filter((r) => r.presente).length;
  const ausentesCount = totalCoristas - presentesCount;
  const porcentajeAsistencia =
    totalCoristas > 0 ? Math.round((presentesCount / totalCoristas) * 100) : 0;

  const selectedDayName = getDayNameFromISO(selectedDate);
  const isCultoGeneralDay = selectedDayName === "Domingo" || selectedDayName === "Jueves";

  const handleSaveAsistencia = async (e) => {
    if (e) e.preventDefault();
    if (!selectedDate) {
      showTempFeedback("error", "Seleccione una fecha válida para el ensayo.");
      return;
    }
    if (roster.length === 0) {
      showTempFeedback("error", "No hay coristas activos para registrar en este ensayo.");
      return;
    }

    setSaving(true);
    try {
      const diaSemana = getDayNameFromISO(selectedDate);
      const fechaDisplay = formatFullDateLabel(selectedDate);
      const cleanHora = (horaEnsayo || DEFAULT_REHEARSAL_TIME).trim();

      const docRef = doc(db, "coro_ensayos", selectedDate);
      await setDoc(
        docRef,
        {
          fecha: selectedDate,
          hora: cleanHora,
          diaSemana,
          fechaDisplay,
          titulo: `Ensayo - ${fechaDisplay} (${cleanHora} hrs)`,
          devocionalCita: devocionalCita.trim(),
          devocionalEncargado: devocionalEncargado.trim(),
          devocionalMensaje: devocionalMensaje.trim(),
          devocional: {
            cita: devocionalCita.trim(),
            encargado: devocionalEncargado.trim(),
            mensaje: devocionalMensaje.trim(),
          },
          observaciones: observaciones.trim(),
          totalCoristas,
          presentesCount,
          ausentesCount,
          porcentajeAsistencia,
          registros: roster,
          updatedAt: serverTimestamp(),
          ...(existingEnsayo ? {} : { createdAt: serverTimestamp() }),
        },
        { merge: true }
      );

      setIsDirty(false);
      showTempFeedback(
        "success",
        existingEnsayo
          ? `Asistencia del ensayo (${fechaDisplay} · ${cleanHora} hrs) actualizada correctamente.`
          : `Asistencia del ensayo (${fechaDisplay} · ${cleanHora} hrs) guardada y confirmada.`
      );
    } catch (err) {
      console.error("Error guardando asistencia:", err);
      showTempFeedback("error", "Ocurrió un error al guardar la asistencia.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEnsayo = async () => {
    if (!existingEnsayo) return;
    if (
      !window.confirm(
        `¿Está seguro de eliminar el registro de asistencia del ${formatFullDateLabel(
          selectedDate
        )}?`
      )
    ) {
      return;
    }

    try {
      await deleteDoc(doc(db, "coro_ensayos", selectedDate));
      showTempFeedback("success", "Registro de ensayo eliminado.");
    } catch (err) {
      console.error("Error eliminando ensayo:", err);
      showTempFeedback("error", "No se pudo eliminar el registro.");
    }
  };

  const filteredRoster = roster.filter((r) =>
    (r.nombre || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  const defaultSat = getDefaultRehearsalSaturdayISO();
  const nextSat = getNextSaturdayISO();

  return (
    <div className="space-y-6">
      {/* Cabecera y Selector de Fecha / Hora del Ensayo */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5 pb-6 border-b border-slate-100">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F1F5FA] text-xs font-semibold text-[#2A5FA0] mb-2">
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>
                {existingEnsayo ? "Editando asistencia registrada" : "Programación y asistencia de ensayo"}
              </span>
            </div>
            <h2 className="text-2xl font-bold text-[#1B2A47]">
              Ensayo — {formatFullDateLabel(selectedDate)} · {horaEnsayo || DEFAULT_REHEARSAL_TIME} hrs
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Los ensayos se realizan días antes de los cultos (ej. Sábado a las 17:30 hrs).
            </p>
          </div>

          {/* Selectores de Fecha, Hora y Botones Rápidos de Sábado */}
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedDate(defaultSat);
                  setHoraEnsayo(DEFAULT_REHEARSAL_TIME);
                }}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  selectedDate === defaultSat
                    ? "bg-[#1B2A47] text-white border-[#1B2A47]"
                    : "bg-[#F1F5FA] text-[#1B2A47] border-[#2A5FA0]/20 hover:bg-[#1B2A47] hover:text-white"
                }`}
              >
                Sábado {formatFullDateLabel(defaultSat).replace("Sábado ", "")} · 17:30
              </button>
              {nextSat !== defaultSat && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDate(nextSat);
                    setHoraEnsayo(DEFAULT_REHEARSAL_TIME);
                  }}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                    selectedDate === nextSat
                      ? "bg-[#1B2A47] text-white border-[#1B2A47]"
                      : "bg-[#F1F5FA] text-[#1B2A47] border-[#2A5FA0]/20 hover:bg-[#1B2A47] hover:text-white"
                  }`}
                >
                  Próx. Sábado · 17:30
                </button>
              )}
            </div>

            <label className="flex items-center gap-2 bg-[#F8FAFC] border border-slate-200 rounded-xl px-3.5 py-2">
              <Calendar className="w-4 h-4 text-[#2A5FA0] shrink-0" />
              <span className="text-xs font-semibold text-slate-600">Fecha:</span>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="text-sm font-bold text-[#1B2A47] bg-transparent focus:outline-none"
              />
            </label>

            <label className="flex items-center gap-2 bg-[#F8FAFC] border border-slate-200 rounded-xl px-3.5 py-2">
              <Clock className="w-4 h-4 text-[#2A5FA0] shrink-0" />
              <span className="text-xs font-semibold text-slate-600">Hora:</span>
              <input
                type="time"
                value={horaEnsayo}
                onChange={(e) => {
                  setHoraEnsayo(e.target.value);
                  setIsDirty(true);
                }}
                className="text-sm font-bold text-[#1B2A47] bg-transparent focus:outline-none"
              />
            </label>

            {existingEnsayo && (
              <button
                type="button"
                onClick={handleDeleteEnsayo}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold transition-colors"
                title="Eliminar registro de esta fecha"
              >
                <Trash2 className="w-4 h-4" />
                <span className="sm:hidden lg:inline">Eliminar</span>
              </button>
            )}
          </div>
        </div>

        {/* Aviso preventivo si seleccionan el mismo día de un culto general (Jueves o Domingo) */}
        {isCultoGeneralDay && (
          <div className="mt-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                La fecha seleccionada corresponde a un <strong>{selectedDayName}</strong> (día de
                Culto General). Recuerde que los ensayos habitualmente se realizan días antes (por
                ejemplo, el <strong>Sábado a las 17:30 hrs</strong>).
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedDate(defaultSat);
                setHoraEnsayo(DEFAULT_REHEARSAL_TIME);
              }}
              className="px-3 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-semibold shrink-0 transition-colors"
            >
              Cambiar a Sábado 17:30
            </button>
          </div>
        )}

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

        {/* Resumen Automático en Tiempo Real */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200/80">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Total de Coristas
            </p>
            <p className="text-2xl font-bold text-[#1B2A47] mt-1 tabular-nums">{totalCoristas}</p>
          </div>

          <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              Presentes
            </p>
            <p className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
              {presentesCount}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Ausentes
            </p>
            <p className="text-2xl font-bold text-slate-700 mt-1 tabular-nums">{ausentesCount}</p>
          </div>

          <div className="p-4 rounded-xl bg-[#F1F5FA] border border-[#2A5FA0]/25">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#2A5FA0]">
              % de Asistencia
            </p>
            <p className="text-2xl font-bold text-[#1B2A47] mt-1 tabular-nums">
              {porcentajeAsistencia}%
            </p>
          </div>
        </div>

        {/* Barra de Búsqueda de Coristas */}
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filtrar corista por nombre..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
            />
          </div>
          <span className="text-xs text-slate-500">
            Haga clic sobre cada corista para marcar o desmarcar su asistencia individualmente
          </span>
        </div>

        {/* Lista Interactiva de Casillas de Verificación (Uno por uno) */}
        <div className="mt-5">
          {loading ? (
            <div className="flex justify-center py-14">
              <div className="w-8 h-8 border-[3px] border-slate-200 border-t-[#1B2A47] rounded-full animate-spin" />
            </div>
          ) : filteredRoster.length === 0 ? (
            <div className="py-12 px-6 text-center rounded-2xl border border-dashed border-slate-200 bg-[#F8FAFC]">
              <p className="text-sm font-semibold text-[#1B2A47]">
                {roster.length === 0
                  ? "No hay coristas activos para este ensayo"
                  : "Ningún corista coincide con la búsqueda"}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {roster.length === 0
                  ? "Agregue coristas activos en la sección «Mis Coristas» para poder pasar asistencia."
                  : "Intente con otro nombre."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {filteredRoster.map((item, idx) => {
                const checked = Boolean(item.presente);
                return (
                  <button
                    key={item.coristaId || idx}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() => handleTogglePresente(item.coristaId, idx)}
                    className={`w-full text-left cursor-pointer select-none flex items-center justify-between gap-3 p-4 rounded-xl border transition-all ${
                      checked
                        ? "bg-[#F1F5FA]/90 border-[#2A5FA0] shadow-xs"
                        : "bg-white border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      {checked ? (
                        <CheckSquare className="w-5 h-5 text-[#2A5FA0] shrink-0" />
                      ) : (
                        <Square className="w-5 h-5 text-slate-300 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1B2A47] truncate">
                          {item.nombre}
                        </p>
                        {item.estadoCorista === "inactivo" && (
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                            Histórico (Inactivo actual)
                          </span>
                        )}
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${
                        checked
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {checked ? "Presente" : "Ausente"}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Palabra Devocional del Ensayo, Observaciones y Botón Guardar */}
        <div className="mt-6 pt-6 border-t border-slate-100 space-y-5">
          <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-slate-200/90 space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-200/70">
              <div className="w-8 h-8 rounded-lg bg-[#F1F5FA] flex items-center justify-center text-[#2A5FA0]">
                <BookOpen className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#1B2A47]">
                  Palabra Devocional del Ensayo
                </h3>
                <p className="text-xs text-slate-500">
                  Registre el pasaje bíblico, quién compartió la palabra y la enseñanza del ensayo.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
                  Cita Bíblica / Texto
                </label>
                <input
                  type="text"
                  value={devocionalCita}
                  onChange={(e) => {
                    setDevocionalCita(e.target.value);
                    setIsDirty(true);
                  }}
                  placeholder="Ej. Salmos 150:1-6 o Colosenses 3:16"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-[#1B2A47] focus:outline-none focus:border-[#2A5FA0]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
                  Hermano(a) que entregó la Palabra
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    list="coristas-devocional-list"
                    value={devocionalEncargado}
                    onChange={(e) => {
                      setDevocionalEncargado(e.target.value);
                      setIsDirty(true);
                    }}
                    placeholder="Seleccione o escriba el nombre..."
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-[#1B2A47] focus:outline-none focus:border-[#2A5FA0]"
                  />
                  <datalist id="coristas-devocional-list">
                    {coristas.map((c) => (
                      <option key={c.id} value={c.nombre} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
                  Resumen / Enseñanza de la Palabra Devocional{" "}
                  <span className="font-normal text-slate-400">(Opcional)</span>
                </label>
                <textarea
                  rows={2}
                  value={devocionalMensaje}
                  onChange={(e) => {
                    setDevocionalMensaje(e.target.value);
                    setIsDirty(true);
                  }}
                  placeholder="Breve reflexión o exhortación compartida durante el devocional del ensayo..."
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-[#1B2A47] focus:outline-none focus:border-[#2A5FA0] resize-y"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex-1 max-w-xl">
              <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
                Observaciones generales del ensayo{" "}
                <span className="font-normal text-slate-400">(Opcional)</span>
              </label>
              <input
                type="text"
                value={observaciones}
                onChange={(e) => {
                  setObservaciones(e.target.value);
                  setIsDirty(true);
                }}
                placeholder="Ej. Ensayo general del sábado 17:30 hrs para los cultos de la semana..."
                className="w-full px-4 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
              />
            </div>

            <button
              type="button"
              onClick={handleSaveAsistencia}
              disabled={saving || roster.length === 0}
              className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-50 shrink-0"
            >
              <Save className="w-4 h-4" />
              <span>
                {saving
                  ? "Guardando..."
                  : existingEnsayo
                    ? isDirty
                      ? "Actualizar Asistencia y Devocional"
                      : "Guardar y Confirmar Asistencia"
                    : "Guardar y Confirmar Asistencia"}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Selector Rápido de Ensayos Anteriores Guardados */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h3 className="text-base font-bold text-[#1B2A47] flex items-center gap-2">
            <History className="w-5 h-5 text-[#2A5FA0]" />
            <span>Ensayos Registrados ({ensayos.length})</span>
          </h3>
          <span className="text-xs text-slate-500">
            Seleccione una fecha para consultar o editar su asistencia
          </span>
        </div>

        {ensayos.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">
            Aún no hay ensayos guardados en el historial.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {ensayos.slice(0, 9).map((e) => {
              const isSelected = e.fecha === selectedDate;
              return (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => setSelectedDate(e.fecha)}
                  className={`text-left p-4 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                    isSelected
                      ? "bg-[#F1F5FA] border-[#2A5FA0] ring-1 ring-[#2A5FA0]/30"
                      : "bg-[#F8FAFC] border-slate-200/80 hover:bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#2A5FA0]">
                      {formatFullDateLabel(e.fecha)} · {e.hora || DEFAULT_REHEARSAL_TIME} hrs
                    </p>
                    <p className="text-xs text-slate-600 mt-1">
                      {e.presentesCount || 0} presentes de {e.totalCoristas || 0}
                    </p>
                    {(e.devocionalCita || e.devocional?.cita) && (
                      <p className="text-[11px] text-[#1B2A47] font-medium mt-1 truncate">
                        Devocional: {e.devocionalCita || e.devocional?.cita}
                        {e.devocionalEncargado || e.devocional?.encargado
                          ? ` (${e.devocionalEncargado || e.devocional?.encargado})`
                          : ""}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold text-[#1B2A47]">
                      {e.porcentajeAsistencia ?? 0}%
                    </span>
                    {isSelected && <CheckCircle2 className="w-4 h-4 text-[#2A5FA0]" />}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
