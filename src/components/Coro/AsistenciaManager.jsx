import React, { useState, useEffect } from "react";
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
  Calendar,
  Clock,
  Check,
  Save,
  Trash2,
  BookOpen,
  User,
  Plus,
  ChevronDown,
  ChevronUp,
  Search,
  Music,
  ListMusic,
  Edit2,
  Link2,
  X,
} from "lucide-react";
import {
  DEFAULT_REHEARSAL_TIME,
  getDefaultRehearsalSaturdayISO,
  getDayNameFromISO,
  formatFullDateLabel,
} from "./coroUtils";

export default function AsistenciaManager() {
  const [coristas, setCoristas] = useState([]);
  const [ensayos, setEnsayos] = useState([]);
  const [programaciones, setProgramaciones] = useState([]);
  const [loading, setLoading] = useState(true);

  // Estado para Crear Nuevo Ensayo (Modal / Panel)
  const [showNewEnsayoCreator, setShowNewEnsayoCreator] = useState(false);
  const [newFecha, setNewFecha] = useState(() => getDefaultRehearsalSaturdayISO());
  const [newHora, setNewHora] = useState(DEFAULT_REHEARSAL_TIME);
  const [newTipoEnsayo, setNewTipoEnsayo] = useState("Ensayo general");
  const [newDevEncargado, setNewDevEncargado] = useState("");
  const [newDevTema, setNewDevTema] = useState("");
  const [newObservaciones, setNewObservaciones] = useState("");
  const [newHimnos, setNewHimnos] = useState([]);
  const [newAlabanzas, setNewAlabanzas] = useState([]);

  // Inputs temporales para himnos y alabanzas en el creador de nuevo ensayo
  const [newHNum, setNewHNum] = useState("");
  const [newHTitulo, setNewHTitulo] = useState("");
  const [newHObs, setNewHObs] = useState("");
  const [editingNewHIdx, setEditingNewHIdx] = useState(null);

  const [newATitulo, setNewATitulo] = useState("");
  const [newAResp, setNewAResp] = useState("");
  const [newAObs, setNewAObs] = useState("");
  const [editingNewAIdx, setEditingNewAIdx] = useState(null);

  const [creatingEnsayo, setCreatingEnsayo] = useState(false);

  // Acordeón de ensayos (inicia contraído)
  const [openIds, setOpenIds] = useState({});
  // Borradores por ensayo desplegado
  const [drafts, setDrafts] = useState({});
  const [savingEnsayoId, setSavingEnsayoId] = useState(null);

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

    const unsubProgramaciones = onSnapshot(
      query(collection(db, "coro_programaciones"), orderBy("fecha", "desc")),
      (snap) => {
        setProgramaciones(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => console.error("Error cargando programaciones:", err)
    );

    return () => {
      unsubCoristas();
      unsubEnsayos();
      unsubProgramaciones();
    };
  }, []);

  const buildActiveRoster = () =>
    coristas
      .filter((c) => c.estado !== "inactivo")
      .map((c) => ({
        coristaId: c.id,
        nombre: c.nombre,
        rut: c.rut || "",
        telefono: c.telefono || "",
        estadoCorista: "activo",
        presente: false,
      }));

  const extractDraftFromEnsayo = (ensayo) => {
    const initialRegistros =
      Array.isArray(ensayo.registros) && ensayo.registros.length > 0
        ? ensayo.registros.map((r) => ({
            coristaId: r.coristaId,
            nombre: r.nombre,
            rut: r.rut || "",
            telefono: r.telefono || "",
            estadoCorista: r.estadoCorista || "activo",
            presente: Boolean(r.presente),
          }))
        : buildActiveRoster();

    return {
      hora: ensayo.hora || DEFAULT_REHEARSAL_TIME,
      tipoEnsayo: ensayo.tipoEnsayo || "Ensayo general",
      devEncargado:
        ensayo.devocionalEncargado || ensayo.devocional?.encargado || "",
      devTema:
        ensayo.devocionalTema ||
        ensayo.devocionalCita ||
        ensayo.devocional?.tema ||
        ensayo.devocional?.cita ||
        "",
      observaciones:
        ensayo.observaciones ||
        ensayo.devocionalObservaciones ||
        ensayo.devocionalMensaje ||
        ensayo.devocional?.observaciones ||
        ensayo.devocional?.mensaje ||
        "",
      himnos: Array.isArray(ensayo.himnos)
        ? ensayo.himnos.map((h) => ({ ...h }))
        : [],
      alabanzas: Array.isArray(ensayo.alabanzas)
        ? ensayo.alabanzas.map((a) => ({ ...a }))
        : [],
      // Inputs temporales para agregar/editar canciones dentro del ensayo desplegado
      tempHNum: "",
      tempHTitulo: "",
      tempHObs: "",
      editingHIdx: null,
      tempATitulo: "",
      tempAResp: "",
      tempAObs: "",
      editingAIdx: null,
      registros: initialRegistros,
      searchTerm: "",
      dirty: false,
    };
  };

  const showTempFeedback = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback({ type: "", text: "" }), 4500);
  };

  const resetNewEnsayoForm = () => {
    setNewFecha(getDefaultRehearsalSaturdayISO());
    setNewHora(DEFAULT_REHEARSAL_TIME);
    setNewTipoEnsayo("Ensayo general");
    setNewDevEncargado("");
    setNewDevTema("");
    setNewObservaciones("");
    setNewHimnos([]);
    setNewAlabanzas([]);
    setNewHNum("");
    setNewHTitulo("");
    setNewHObs("");
    setEditingNewHIdx(null);
    setNewATitulo("");
    setNewAResp("");
    setNewAObs("");
    setEditingNewAIdx(null);
  };

  // --- Gestión de Himnos y Alabanzas en el formulario "Crear Nuevo Ensayo" ---
  const handleAddOrUpdateNewHimno = () => {
    const cleanNum = newHNum.trim();
    const cleanTit = newHTitulo.trim();
    const cleanObs = newHObs.trim();
    if (!cleanTit && !cleanNum) return;

    const item = {
      id: `eh_${Date.now()}_${newHimnos.length}`,
      numero: cleanNum,
      titulo: cleanTit || `Himno N.º ${cleanNum}`,
      observaciones: cleanObs,
    };

    if (editingNewHIdx !== null) {
      setNewHimnos((prev) =>
        prev.map((h, i) => (i === editingNewHIdx ? { ...item, id: h.id } : h))
      );
      setEditingNewHIdx(null);
    } else {
      setNewHimnos((prev) => [...prev, item]);
    }
    setNewHNum("");
    setNewHTitulo("");
    setNewHObs("");
  };

  const handleEditNewHimno = (idx) => {
    const h = newHimnos[idx];
    if (!h) return;
    setNewHNum(h.numero || "");
    setNewHTitulo(h.titulo || "");
    setNewHObs(h.observaciones || "");
    setEditingNewHIdx(idx);
  };

  const handleRemoveNewHimno = (idx) => {
    setNewHimnos((prev) => prev.filter((_, i) => i !== idx));
    if (editingNewHIdx === idx) {
      setEditingNewHIdx(null);
      setNewHNum("");
      setNewHTitulo("");
      setNewHObs("");
    }
  };

  const handleAddOrUpdateNewAlabanza = () => {
    const cleanTit = newATitulo.trim();
    const cleanResp = newAResp.trim();
    const cleanObs = newAObs.trim();
    if (!cleanTit) return;

    const item = {
      id: `ea_${Date.now()}_${newAlabanzas.length}`,
      titulo: cleanTit,
      responsable: cleanResp,
      observaciones: cleanObs,
    };

    if (editingNewAIdx !== null) {
      setNewAlabanzas((prev) =>
        prev.map((a, i) => (i === editingNewAIdx ? { ...item, id: a.id } : a))
      );
      setEditingNewAIdx(null);
    } else {
      setNewAlabanzas((prev) => [...prev, item]);
    }
    setNewATitulo("");
    setNewAResp("");
    setNewAObs("");
  };

  const handleEditNewAlabanza = (idx) => {
    const a = newAlabanzas[idx];
    if (!a) return;
    setNewATitulo(a.titulo || "");
    setNewAResp(a.responsable || "");
    setNewAObs(a.observaciones || "");
    setEditingNewAIdx(idx);
  };

  const handleRemoveNewAlabanza = (idx) => {
    setNewAlabanzas((prev) => prev.filter((_, i) => i !== idx));
    if (editingNewAIdx === idx) {
      setEditingNewAIdx(null);
      setNewATitulo("");
      setNewAResp("");
      setNewAObs("");
    }
  };

  // Crear nuevo ensayo con su planificación musical y devocional
  const handleCreateNewEnsayo = async (e) => {
    e.preventDefault();
    if (!newFecha) {
      showTempFeedback("error", "Seleccione una fecha para el nuevo ensayo.");
      return;
    }

    const duplicate = ensayos.find((item) => item.fecha === newFecha);
    if (duplicate) {
      showTempFeedback(
        "error",
        `Ya existe un ensayo registrado para el ${formatFullDateLabel(
          newFecha
        )}. No se permiten dos ensayos en la misma fecha.`
      );
      setDrafts((prev) => ({
        ...prev,
        [newFecha]: prev[newFecha] || extractDraftFromEnsayo(duplicate),
      }));
      setOpenIds((prev) => ({ ...prev, [newFecha]: true }));
      setShowNewEnsayoCreator(false);
      return;
    }

    const baseRegistros = buildActiveRoster();
    if (baseRegistros.length === 0) {
      showTempFeedback(
        "error",
        "No hay coristas activos registrados. Agregue coristas en «Mis Coristas» primero."
      );
      return;
    }

    // Incluir cualquier himno o alabanza que haya quedado escrito en los inputs sin pulsar '+'
    const finalHimnos = [...newHimnos];
    if (newHTitulo.trim() || newHNum.trim()) {
      finalHimnos.push({
        id: `eh_${Date.now()}`,
        numero: newHNum.trim(),
        titulo: newHTitulo.trim() || `Himno N.º ${newHNum.trim()}`,
        observaciones: newHObs.trim(),
      });
    }

    const finalAlabanzas = [...newAlabanzas];
    if (newATitulo.trim()) {
      finalAlabanzas.push({
        id: `ea_${Date.now()}`,
        titulo: newATitulo.trim(),
        responsable: newAResp.trim(),
        observaciones: newAObs.trim(),
      });
    }

    setCreatingEnsayo(true);
    try {
      const diaSemana = getDayNameFromISO(newFecha);
      const fechaDisplay = formatFullDateLabel(newFecha);
      const cleanHora = (newHora || DEFAULT_REHEARSAL_TIME).trim();
      const cleanTipo = (newTipoEnsayo || "Ensayo general").trim();
      const cleanEnc = newDevEncargado.trim();
      const cleanTema = newDevTema.trim();
      const cleanObs = newObservaciones.trim();
      const totalCoristas = baseRegistros.length;

      const payload = {
        fecha: newFecha,
        hora: cleanHora,
        tipoEnsayo: cleanTipo,
        diaSemana,
        fechaDisplay,
        titulo: `Ensayo - ${fechaDisplay}`,
        devocionalEncargado: cleanEnc,
        devocionalTema: cleanTema,
        devocionalCita: cleanTema,
        devocionalObservaciones: cleanObs,
        devocionalMensaje: cleanObs,
        devocional: {
          encargado: cleanEnc,
          tema: cleanTema,
          cita: cleanTema,
          observaciones: cleanObs,
          mensaje: cleanObs,
        },
        himnos: finalHimnos.map((h, i) => ({ ...h, orden: i + 1 })),
        alabanzas: finalAlabanzas.map((a, i) => ({ ...a, orden: i + 1 })),
        observaciones: cleanObs,
        totalCoristas,
        presentesCount: 0,
        ausentesCount: totalCoristas,
        porcentajeAsistencia: 0,
        registros: baseRegistros,
        estadoRegistro: "Pendiente",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await setDoc(doc(db, "coro_ensayos", newFecha), payload);

      setDrafts((prev) => ({
        ...prev,
        [newFecha]: extractDraftFromEnsayo(payload),
      }));
      setOpenIds((prev) => ({ ...prev, [newFecha]: true }));
      setShowNewEnsayoCreator(false);
      resetNewEnsayoForm();
      showTempFeedback(
        "success",
        `Ensayo del ${fechaDisplay} creado con su planificación musical. Ahora puede marcar la asistencia.`
      );
    } catch (err) {
      console.error("Error creando ensayo:", err);
      showTempFeedback("error", "Ocurrió un error al crear el nuevo ensayo.");
    } finally {
      setCreatingEnsayo(false);
    }
  };

  // --- Gestión de ensayos existentes (Acordeón) ---
  const handleToggleAccordion = (ensayo) => {
    const fechaKey = ensayo.fecha;
    const willOpen = !openIds[fechaKey];

    setOpenIds((prev) => ({
      ...prev,
      [fechaKey]: willOpen,
    }));

    if (willOpen && !drafts[fechaKey]) {
      setDrafts((prev) => ({
        ...prev,
        [fechaKey]: extractDraftFromEnsayo(ensayo),
      }));
    }
  };

  const handleUpdateDraft = (ensayo, updater, markDirty = true) => {
    const fechaKey = ensayo.fecha;
    const currentDraft = drafts[fechaKey] || extractDraftFromEnsayo(ensayo);
    const updatedFields =
      typeof updater === "function" ? updater(currentDraft) : updater;

    setDrafts((prev) => ({
      ...prev,
      [fechaKey]: {
        ...currentDraft,
        ...updatedFields,
        dirty: markDirty ? true : currentDraft.dirty,
      },
    }));
  };

  // Agregar o editar Himno dentro de un ensayo desplegado
  const handleAddOrUpdateDraftHimno = (ensayo) => {
    const fechaKey = ensayo.fecha;
    const currentDraft = drafts[fechaKey] || extractDraftFromEnsayo(ensayo);
    const cleanNum = (currentDraft.tempHNum || "").trim();
    const cleanTit = (currentDraft.tempHTitulo || "").trim();
    const cleanObs = (currentDraft.tempHObs || "").trim();
    if (!cleanTit && !cleanNum) return;

    const item = {
      id: `eh_${Date.now()}_${currentDraft.himnos.length}`,
      numero: cleanNum,
      titulo: cleanTit || `Himno N.º ${cleanNum}`,
      observaciones: cleanObs,
    };

    const nextHimnos =
      currentDraft.editingHIdx !== null
        ? currentDraft.himnos.map((h, i) =>
            i === currentDraft.editingHIdx ? { ...item, id: h.id } : h
          )
        : [...currentDraft.himnos, item];

    handleUpdateDraft(ensayo, {
      himnos: nextHimnos,
      tempHNum: "",
      tempHTitulo: "",
      tempHObs: "",
      editingHIdx: null,
    });
  };

  const handleEditDraftHimno = (ensayo, idx) => {
    const fechaKey = ensayo.fecha;
    const currentDraft = drafts[fechaKey] || extractDraftFromEnsayo(ensayo);
    const h = currentDraft.himnos[idx];
    if (!h) return;

    handleUpdateDraft(
      ensayo,
      {
        tempHNum: h.numero || "",
        tempHTitulo: h.titulo || "",
        tempHObs: h.observaciones || "",
        editingHIdx: idx,
      },
      false
    );
  };

  const handleRemoveDraftHimno = (ensayo, idx) => {
    const fechaKey = ensayo.fecha;
    const currentDraft = drafts[fechaKey] || extractDraftFromEnsayo(ensayo);
    handleUpdateDraft(ensayo, {
      himnos: currentDraft.himnos.filter((_, i) => i !== idx),
      ...(currentDraft.editingHIdx === idx
        ? { tempHNum: "", tempHTitulo: "", tempHObs: "", editingHIdx: null }
        : {}),
    });
  };

  // Agregar o editar Alabanza Especial dentro de un ensayo desplegado
  const handleAddOrUpdateDraftAlabanza = (ensayo) => {
    const fechaKey = ensayo.fecha;
    const currentDraft = drafts[fechaKey] || extractDraftFromEnsayo(ensayo);
    const cleanTit = (currentDraft.tempATitulo || "").trim();
    const cleanResp = (currentDraft.tempAResp || "").trim();
    const cleanObs = (currentDraft.tempAObs || "").trim();
    if (!cleanTit) return;

    const item = {
      id: `ea_${Date.now()}_${currentDraft.alabanzas.length}`,
      titulo: cleanTit,
      responsable: cleanResp,
      observaciones: cleanObs,
    };

    const nextAlabanzas =
      currentDraft.editingAIdx !== null
        ? currentDraft.alabanzas.map((a, i) =>
            i === currentDraft.editingAIdx ? { ...item, id: a.id } : a
          )
        : [...currentDraft.alabanzas, item];

    handleUpdateDraft(ensayo, {
      alabanzas: nextAlabanzas,
      tempATitulo: "",
      tempAResp: "",
      tempAObs: "",
      editingAIdx: null,
    });
  };

  const handleEditDraftAlabanza = (ensayo, idx) => {
    const fechaKey = ensayo.fecha;
    const currentDraft = drafts[fechaKey] || extractDraftFromEnsayo(ensayo);
    const a = currentDraft.alabanzas[idx];
    if (!a) return;

    handleUpdateDraft(
      ensayo,
      {
        tempATitulo: a.titulo || "",
        tempAResp: a.responsable || "",
        tempAObs: a.observaciones || "",
        editingAIdx: idx,
      },
      false
    );
  };

  const handleRemoveDraftAlabanza = (ensayo, idx) => {
    const fechaKey = ensayo.fecha;
    const currentDraft = drafts[fechaKey] || extractDraftFromEnsayo(ensayo);
    handleUpdateDraft(ensayo, {
      alabanzas: currentDraft.alabanzas.filter((_, i) => i !== idx),
      ...(currentDraft.editingAIdx === idx
        ? { tempATitulo: "", tempAResp: "", tempAObs: "", editingAIdx: null }
        : {}),
    });
  };

  const handleToggleCoristaInEnsayo = (ensayo, coristaId, idx) => {
    const fechaKey = ensayo.fecha;
    const currentDraft = drafts[fechaKey] || extractDraftFromEnsayo(ensayo);

    const updatedList = currentDraft.registros.map((item, i) => {
      const isMatch = item.coristaId ? item.coristaId === coristaId : i === idx;
      return isMatch ? { ...item, presente: !item.presente } : item;
    });

    handleUpdateDraft(ensayo, {
      registros: updatedList,
    });
  };

  // Guardar todo el ensayo (Información general, Devocional, Himnos, Alabanzas y Asistencia)
  const handleSaveEnsayoComplete = async (ensayo) => {
    const fechaKey = ensayo.fecha;
    const currentDraft = drafts[fechaKey] || extractDraftFromEnsayo(ensayo);
    const registrosToSave = currentDraft.registros || [];

    if (registrosToSave.length === 0) {
      showTempFeedback("error", "No hay coristas en este ensayo para guardar.");
      return;
    }

    // Si quedó algún himno o alabanza pendiente en los inputs de ese ensayo, lo agregamos
    const finalHimnos = [...(currentDraft.himnos || [])];
    if ((currentDraft.tempHTitulo || "").trim() || (currentDraft.tempHNum || "").trim()) {
      finalHimnos.push({
        id: `eh_${Date.now()}`,
        numero: (currentDraft.tempHNum || "").trim(),
        titulo:
          (currentDraft.tempHTitulo || "").trim() ||
          `Himno N.º ${(currentDraft.tempHNum || "").trim()}`,
        observaciones: (currentDraft.tempHObs || "").trim(),
      });
    }

    const finalAlabanzas = [...(currentDraft.alabanzas || [])];
    if ((currentDraft.tempATitulo || "").trim()) {
      finalAlabanzas.push({
        id: `ea_${Date.now()}`,
        titulo: (currentDraft.tempATitulo || "").trim(),
        responsable: (currentDraft.tempAResp || "").trim(),
        observaciones: (currentDraft.tempAObs || "").trim(),
      });
    }

    setSavingEnsayoId(fechaKey);
    try {
      const totalCoristas = registrosToSave.length;
      const presentesCount = registrosToSave.filter((r) => r.presente).length;
      const ausentesCount = totalCoristas - presentesCount;
      const porcentajeAsistencia =
        totalCoristas > 0 ? Math.round((presentesCount / totalCoristas) * 100) : 0;

      const cleanHora = (currentDraft.hora || DEFAULT_REHEARSAL_TIME).trim();
      const cleanTipo = (currentDraft.tipoEnsayo || "Ensayo general").trim();
      const cleanEncargado = (currentDraft.devEncargado || "").trim();
      const cleanTema = (currentDraft.devTema || "").trim();
      const cleanObs = (currentDraft.observaciones || "").trim();

      await setDoc(
        doc(db, "coro_ensayos", fechaKey),
        {
          hora: cleanHora,
          tipoEnsayo: cleanTipo,
          devocionalEncargado: cleanEncargado,
          devocionalTema: cleanTema,
          devocionalCita: cleanTema,
          devocionalObservaciones: cleanObs,
          devocionalMensaje: cleanObs,
          devocional: {
            encargado: cleanEncargado,
            tema: cleanTema,
            cita: cleanTema,
            observaciones: cleanObs,
            mensaje: cleanObs,
          },
          himnos: finalHimnos.map((h, i) => ({ ...h, orden: i + 1 })),
          alabanzas: finalAlabanzas.map((a, i) => ({ ...a, orden: i + 1 })),
          observaciones: cleanObs,
          totalCoristas,
          presentesCount,
          ausentesCount,
          porcentajeAsistencia,
          registros: registrosToSave,
          estadoRegistro: "Guardado",
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      setDrafts((prev) => ({
        ...prev,
        [fechaKey]: {
          ...currentDraft,
          himnos: finalHimnos,
          alabanzas: finalAlabanzas,
          tempHNum: "",
          tempHTitulo: "",
          tempHObs: "",
          editingHIdx: null,
          tempATitulo: "",
          tempAResp: "",
          tempAObs: "",
          editingAIdx: null,
          registros: registrosToSave,
          dirty: false,
        },
      }));

      showTempFeedback(
        "success",
        `Ensayo del ${formatFullDateLabel(fechaKey)} (planificación musical, devocional y asistencia) guardado correctamente.`
      );
    } catch (err) {
      console.error("Error guardando ensayo:", err);
      showTempFeedback("error", "No se pudo guardar el ensayo.");
    } finally {
      setSavingEnsayoId(null);
    }
  };

  const handleDeleteEnsayo = async (ensayo) => {
    if (
      !window.confirm(
        `¿Está seguro de eliminar el ensayo del ${formatFullDateLabel(ensayo.fecha)}?`
      )
    ) {
      return;
    }

    try {
      await deleteDoc(doc(db, "coro_ensayos", ensayo.fecha));
      setOpenIds((prev) => {
        const next = { ...prev };
        delete next[ensayo.fecha];
        return next;
      });
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[ensayo.fecha];
        return next;
      });
      showTempFeedback("success", "Ensayo eliminado del historial.");
    } catch (err) {
      console.error("Error eliminando ensayo:", err);
      showTempFeedback("error", "No se pudo eliminar el ensayo.");
    }
  };

  // Obtiene los cultos vinculados a un ensayo específico (1 o varios cultos)
  const getLinkedCultosForEnsayo = (ensayo) => {
    const fechaKey = ensayo.fecha;
    return programaciones.filter(
      (p) =>
        p.ensayoId === ensayo.id ||
        p.ensayoId === fechaKey ||
        p.fechaEnsayo === fechaKey
    );
  };

  return (
    <div className="space-y-5">
      {/* Barra Ejecutiva Superior */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#2A5FA0]">
                Planificación Musical y Asistencia · Coro Instrumental
              </span>
              <span className="px-2 py-0.5 rounded bg-[#F1F5FA] text-[11px] font-bold text-[#1B2A47] tabular-nums">
                {ensayos.length} {ensayos.length === 1 ? "ensayo" : "ensayos"}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[#1B2A47] mt-0.5">
              Historial de Ensayos
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setShowNewEnsayoCreator((prev) => !prev)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs font-semibold tracking-wide transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Crear Nuevo Ensayo</span>
          </button>
        </div>

        {/* Formulario completo para Crear Nuevo Ensayo (Fecha, Tipo, Devocional, Himnos, Alabanzas, Observaciones) */}
        {showNewEnsayoCreator && (
          <form
            onSubmit={handleCreateNewEnsayo}
            className="p-6 bg-[#F8FAFC] border-t border-slate-200 space-y-6"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#2A5FA0]">
                  Apertura de Ensayo y Planificación Musical
                </span>
                <h3 className="text-base font-bold text-[#1B2A47]">
                  Nuevo Ensayo — {formatFullDateLabel(newFecha)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowNewEnsayoCreator(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 1. Datos Generales y Devocional */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Fecha del Ensayo <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={newFecha}
                  onChange={(e) => setNewFecha(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg text-[#1B2A47] font-semibold focus:outline-none focus:border-[#2A5FA0]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Hora
                </label>
                <input
                  type="time"
                  value={newHora}
                  onChange={(e) => setNewHora(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg text-[#1B2A47] font-semibold focus:outline-none focus:border-[#2A5FA0]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Tipo de Ensayo <span className="font-normal text-slate-400">(Opcional)</span>
                </label>
                <input
                  type="text"
                  value={newTipoEnsayo}
                  onChange={(e) => setNewTipoEnsayo(e.target.value)}
                  placeholder="Ej. Ensayo general"
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg text-[#1B2A47] font-medium focus:outline-none focus:border-[#2A5FA0]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Responsable del Devocional
                </label>
                <input
                  type="text"
                  list="coristas-new-ensayo"
                  value={newDevEncargado}
                  onChange={(e) => setNewDevEncargado(e.target.value)}
                  placeholder="Hermano(a)..."
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg text-[#1B2A47] font-medium focus:outline-none focus:border-[#2A5FA0]"
                />
                <datalist id="coristas-new-ensayo">
                  {coristas.map((c) => (
                    <option key={c.id} value={c.nombre} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Tema / Cita Devocional
                </label>
                <input
                  type="text"
                  value={newDevTema}
                  onChange={(e) => setNewDevTema(e.target.value)}
                  placeholder="Ej. Salmos 150:1-6"
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg text-[#1B2A47] font-medium focus:outline-none focus:border-[#2A5FA0]"
                />
              </div>
            </div>

            {/* 2. Himnos y Alabanzas Especiales que se prepararán en este ensayo */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Himnos que se prepararán */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#1B2A47] flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#2A5FA0]" />
                    <span>Himnos a Preparar ({newHimnos.length})</span>
                  </h4>
                  {editingNewHIdx !== null && (
                    <span className="text-[11px] font-semibold text-[#2A5FA0]">
                      Editando himno #{editingNewHIdx + 1}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={newHNum}
                    onChange={(e) => setNewHNum(e.target.value)}
                    placeholder="N.º (Opc.)"
                    className="sm:col-span-3 px-2.5 py-1.5 text-xs bg-[#F8FAFC] border border-slate-300 rounded-lg text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                  <input
                    type="text"
                    value={newHTitulo}
                    onChange={(e) => setNewHTitulo(e.target.value)}
                    placeholder="Nombre del himno *"
                    className="sm:col-span-5 px-2.5 py-1.5 text-xs bg-[#F8FAFC] border border-slate-300 rounded-lg text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                  <input
                    type="text"
                    value={newHObs}
                    onChange={(e) => setNewHObs(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddOrUpdateNewHimno();
                      }
                    }}
                    placeholder="Observaciones (Opc.)"
                    className="sm:col-span-4 px-2.5 py-1.5 text-xs bg-[#F8FAFC] border border-slate-300 rounded-lg text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleAddOrUpdateNewHimno}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs font-semibold transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>
                      {editingNewHIdx !== null ? "Actualizar himno" : "Agregar himno"}
                    </span>
                  </button>
                </div>

                {newHimnos.length > 0 && (
                  <ol className="space-y-1.5 pt-1">
                    {newHimnos.map((h, i) => (
                      <li
                        key={h.id || i}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-[#1B2A47] truncate">
                            <span className="text-[#2A5FA0] mr-1.5">{i + 1}.</span>
                            {h.numero ? `Himno N.º ${h.numero} - ` : ""}
                            {h.titulo}
                          </p>
                          {h.observaciones && (
                            <p className="text-[11px] text-slate-500 truncate">
                              Obs: {h.observaciones}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleEditNewHimno(i)}
                            className="p-1 text-slate-400 hover:text-[#1B2A47]"
                            title="Editar himno"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveNewHimno(i)}
                            className="p-1 text-slate-400 hover:text-red-600"
                            title="Eliminar himno"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              {/* Alabanzas especiales que se prepararán */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#2A5FA0] flex items-center gap-2">
                    <Music className="w-4 h-4 text-[#2A5FA0]" />
                    <span>Alabanzas Especiales a Preparar ({newAlabanzas.length})</span>
                  </h4>
                  {editingNewAIdx !== null && (
                    <span className="text-[11px] font-semibold text-[#2A5FA0]">
                      Editando alabanza #{editingNewAIdx + 1}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={newATitulo}
                    onChange={(e) => setNewATitulo(e.target.value)}
                    placeholder="Nombre de la alabanza *"
                    className="sm:col-span-5 px-2.5 py-1.5 text-xs bg-[#F8FAFC] border border-slate-300 rounded-lg text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                  <input
                    type="text"
                    value={newAResp}
                    onChange={(e) => setNewAResp(e.target.value)}
                    placeholder="Responsable / Solista (Opc.)"
                    className="sm:col-span-4 px-2.5 py-1.5 text-xs bg-[#F8FAFC] border border-slate-300 rounded-lg text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                  <input
                    type="text"
                    value={newAObs}
                    onChange={(e) => setNewAObs(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddOrUpdateNewAlabanza();
                      }
                    }}
                    placeholder="Obs. (Opc.)"
                    className="sm:col-span-3 px-2.5 py-1.5 text-xs bg-[#F8FAFC] border border-slate-300 rounded-lg text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleAddOrUpdateNewAlabanza}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2A5FA0] hover:bg-[#1B2A47] text-white text-xs font-semibold transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>
                      {editingNewAIdx !== null
                        ? "Actualizar alabanza"
                        : "Agregar alabanza"}
                    </span>
                  </button>
                </div>

                {newAlabanzas.length > 0 && (
                  <ol className="space-y-1.5 pt-1">
                    {newAlabanzas.map((a, i) => (
                      <li
                        key={a.id || i}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#F1F5FA]/60 border border-[#2A5FA0]/20 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-[#1B2A47] truncate">
                            <span className="text-[#2A5FA0] mr-1.5">{i + 1}.</span>
                            {a.titulo}
                            {a.responsable ? (
                              <span className="font-normal text-slate-600">
                                {" "}
                                · Solista/Resp: {a.responsable}
                              </span>
                            ) : null}
                          </p>
                          {a.observaciones && (
                            <p className="text-[11px] text-slate-500 truncate">
                              Obs: {a.observaciones}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleEditNewAlabanza(i)}
                            className="p-1 text-slate-400 hover:text-[#1B2A47]"
                            title="Editar alabanza"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveNewAlabanza(i)}
                            className="p-1 text-slate-400 hover:text-red-600"
                            title="Eliminar alabanza"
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

            {/* 3. Observaciones adicionales y Botón Guardar Ensayo */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-200">
              <div className="flex-1">
                <input
                  type="text"
                  value={newObservaciones}
                  onChange={(e) => setNewObservaciones(e.target.value)}
                  placeholder="Observaciones adicionales del ensayo (opcional)..."
                  className="w-full px-3.5 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg text-[#1B2A47] focus:outline-none focus:border-[#2A5FA0]"
                />
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setShowNewEnsayoCreator(false);
                    resetNewEnsayoForm();
                  }}
                  className="px-4 py-2 rounded-lg bg-white border border-slate-300 text-slate-600 hover:bg-slate-50 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creatingEnsayo}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{creatingEnsayo ? "Creando..." : "Crear Ensayo"}</span>
                </button>
              </div>
            </div>
          </form>
        )}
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

      {/* Listado Corporativo de Ensayos (Acordeón) */}
      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-14 flex justify-center">
          <div className="w-7 h-7 border-[2.5px] border-slate-200 border-t-[#1B2A47] rounded-full animate-spin" />
        </div>
      ) : ensayos.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 py-14 px-6 text-center">
          <p className="text-sm font-semibold text-[#1B2A47]">
            No existen actas de ensayo registradas
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Utilice el botón «Crear Nuevo Ensayo» en la esquina superior derecha para abrir una
            nueva jornada.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {ensayos.map((ensayo) => {
            const fechaKey = ensayo.fecha;
            const isOpen = Boolean(openIds[fechaKey]);
            const draft = drafts[fechaKey];

            const currentRegistros =
              draft?.registros ||
              (Array.isArray(ensayo.registros) && ensayo.registros.length > 0
                ? ensayo.registros
                : []);

            const currentHimnos =
              draft?.himnos !== undefined
                ? draft.himnos
                : Array.isArray(ensayo.himnos)
                  ? ensayo.himnos
                  : [];

            const currentAlabanzas =
              draft?.alabanzas !== undefined
                ? draft.alabanzas
                : Array.isArray(ensayo.alabanzas)
                  ? ensayo.alabanzas
                  : [];

            const totalCoristas = currentRegistros.length || ensayo.totalCoristas || 0;
            const presentesCount = draft
              ? currentRegistros.filter((r) => r.presente).length
              : (ensayo.presentesCount ??
                currentRegistros.filter((r) => r.presente).length);
            const ausentesCount = Math.max(0, totalCoristas - presentesCount);
            const porcentajeAsistencia =
              totalCoristas > 0 ? Math.round((presentesCount / totalCoristas) * 100) : 0;

            const isSaved =
              !draft?.dirty && ensayo.estadoRegistro !== "Pendiente";
            const estadoLabel = isSaved ? "Guardado" : "Pendiente";

            const tipoEnsayo =
              draft !== undefined
                ? draft.tipoEnsayo
                : ensayo.tipoEnsayo || "Ensayo general";
            const horaEnsayo =
              draft !== undefined
                ? draft.hora
                : ensayo.hora || DEFAULT_REHEARSAL_TIME;
            const devEnc =
              draft !== undefined
                ? draft.devEncargado
                : ensayo.devocionalEncargado || ensayo.devocional?.encargado || "";
            const devTit =
              draft !== undefined
                ? draft.devTema
                : ensayo.devocionalTema ||
                  ensayo.devocionalCita ||
                  ensayo.devocional?.tema ||
                  ensayo.devocional?.cita ||
                  "";
            const obsGeneral =
              draft !== undefined
                ? draft.observaciones
                : ensayo.observaciones ||
                  ensayo.devocionalObservaciones ||
                  ensayo.devocionalMensaje ||
                  "";

            const linkedCultos = getLinkedCultosForEnsayo(ensayo);
            const hasLinkedCulto = linkedCultos.length > 0;

            const searchFilter = (draft?.searchTerm || "").toLowerCase();
            const filteredRegistros = currentRegistros.filter((r) =>
              (r.nombre || "").toLowerCase().includes(searchFilter)
            );

            return (
              <div
                key={ensayo.id}
                className={`rounded-xl border bg-white transition-all overflow-hidden ${
                  isOpen
                    ? "border-[#1B2A47] shadow-sm"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                {/* Fila Ejecutiva del Acordeón (Siempre visible sin desplegar) */}
                <button
                  type="button"
                  onClick={() => handleToggleAccordion(ensayo)}
                  aria-expanded={isOpen}
                  className={`w-full px-5 py-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4 text-left transition-colors ${
                    isOpen ? "bg-[#1B2A47] text-white" : "bg-white hover:bg-[#F8FAFC]"
                  }`}
                >
                  {/* Izquierda: Fecha, Tipo, Repertorio preparado y Estado de vinculación */}
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                        isOpen
                          ? "bg-white/10 border-white/20 text-white"
                          : "bg-[#F1F5FA] border-[#2A5FA0]/20 text-[#1B2A47]"
                      }`}
                    >
                      <Calendar className="w-4 h-4" />
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-sm sm:text-base font-bold tracking-tight ${
                            isOpen ? "text-white" : "text-[#1B2A47]"
                          }`}
                        >
                          {formatFullDateLabel(ensayo.fecha)}
                        </span>
                        <span
                          className={`text-xs font-medium ${
                            isOpen ? "text-slate-300" : "text-slate-500"
                          }`}
                        >
                          · {horaEnsayo} hrs · {tipoEnsayo}
                        </span>
                      </div>

                      <div
                        className={`text-xs mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 ${
                          isOpen ? "text-slate-300" : "text-slate-500"
                        }`}
                      >
                        <span>
                          <strong className={isOpen ? "text-white" : "text-[#1B2A47]"}>
                            Repertorio:
                          </strong>{" "}
                          {currentHimnos.length} himnos · {currentAlabanzas.length} alabanzas
                        </span>
                        <span>|</span>
                        <span>
                          <strong className={isOpen ? "text-white" : "text-[#1B2A47]"}>
                            Devocional:
                          </strong>{" "}
                          {devEnc ? `${devEnc}${devTit ? ` (${devTit})` : ""}` : "Sin asignar"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Derecha: Estado de Vinculación + Métricas de Asistencia + Estado + Icono */}
                  <div className="flex flex-wrap items-center gap-3 sm:gap-4 shrink-0">
                    {/* Badge de Vinculación con Culto */}
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold border ${
                        isOpen
                          ? hasLinkedCulto
                            ? "bg-white/15 text-white border-white/30"
                            : "bg-white/5 text-slate-300 border-white/15"
                          : hasLinkedCulto
                            ? "bg-[#F1F5FA] text-[#2A5FA0] border-[#2A5FA0]/30"
                            : "bg-slate-50 text-slate-500 border-slate-200"
                      }`}
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>
                        {hasLinkedCulto
                          ? `Culto vinculado (${linkedCultos.length})`
                          : "Sin culto asignado"}
                      </span>
                    </span>

                    <div className="flex items-center divide-x divide-slate-200/40 text-xs">
                      <div className="pr-3">
                        <span
                          className={`block text-[10px] font-bold uppercase tracking-wider ${
                            isOpen ? "text-slate-300" : "text-slate-400"
                          }`}
                        >
                          Presentes
                        </span>
                        <span
                          className={`text-sm font-bold tabular-nums ${
                            isOpen ? "text-white" : "text-[#1B2A47]"
                          }`}
                        >
                          {presentesCount}
                        </span>
                      </div>

                      <div className="px-3">
                        <span
                          className={`block text-[10px] font-bold uppercase tracking-wider ${
                            isOpen ? "text-slate-300" : "text-slate-400"
                          }`}
                        >
                          Ausentes
                        </span>
                        <span
                          className={`text-sm font-bold tabular-nums ${
                            isOpen ? "text-slate-200" : "text-slate-600"
                          }`}
                        >
                          {ausentesCount}
                        </span>
                      </div>

                      <div className="pl-3">
                        <span
                          className={`block text-[10px] font-bold uppercase tracking-wider ${
                            isOpen ? "text-slate-300" : "text-slate-400"
                          }`}
                        >
                          Asistencia
                        </span>
                        <span
                          className={`text-sm font-bold tabular-nums ${
                            isOpen ? "text-white" : "text-[#2A5FA0]"
                          }`}
                        >
                          {porcentajeAsistencia}%
                        </span>
                      </div>
                    </div>

                    {/* Estado del Registro (Guardado / Pendiente) */}
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-bold uppercase tracking-wider border ${
                        isOpen
                          ? isSaved
                            ? "bg-white text-[#1B2A47] border-white"
                            : "bg-white/15 text-white border-white/30"
                          : isSaved
                            ? "bg-[#1B2A47] text-white border-[#1B2A47]"
                            : "bg-[#F1F5FA] text-[#2A5FA0] border-[#2A5FA0]/30"
                      }`}
                    >
                      {estadoLabel}
                    </span>

                    <div
                      className={`w-7 h-7 rounded flex items-center justify-center transition-colors ${
                        isOpen
                          ? "bg-white/10 text-white"
                          : "bg-[#F8FAFC] text-slate-500 border border-slate-200"
                      }`}
                    >
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </div>
                  </div>
                </button>

                {/* Cuerpo Desplegable del Ensayo:
                    1. Información general y 2. Devocional
                    3. Himnos preparados y 4. Alabanzas especiales
                    5. Asistencia
                    6. Culto relacionado */}
                {isOpen && (
                  <div className="p-6 bg-white space-y-6">
                    {/* 1. INFORMACIÓN GENERAL Y 2. DEVOCIONAL DEL ENSAYO */}
                    <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] overflow-hidden">
                      <div className="px-5 py-3 bg-white border-b border-slate-200 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <BookOpen className="w-4 h-4 text-[#2A5FA0]" />
                          <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-[#1B2A47]">
                            1. Información General y Devocional — {formatFullDateLabel(ensayo.fecha)}
                          </h4>
                        </div>
                      </div>

                      <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                            Tipo de Ensayo
                          </label>
                          <input
                            type="text"
                            value={tipoEnsayo}
                            onChange={(e) =>
                              handleUpdateDraft(ensayo, { tipoEnsayo: e.target.value })
                            }
                            placeholder="Ej. Ensayo general"
                            className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg text-[#1B2A47] font-medium focus:outline-none focus:border-[#2A5FA0]"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                            Hora
                          </label>
                          <input
                            type="time"
                            value={horaEnsayo}
                            onChange={(e) =>
                              handleUpdateDraft(ensayo, { hora: e.target.value })
                            }
                            className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg text-[#1B2A47] font-medium focus:outline-none focus:border-[#2A5FA0]"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                            Responsable Devocional
                          </label>
                          <div className="relative">
                            <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="text"
                              list={`coristas-dev-${fechaKey}`}
                              value={devEnc}
                              onChange={(e) =>
                                handleUpdateDraft(ensayo, { devEncargado: e.target.value })
                              }
                              placeholder="Hermano(a)..."
                              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg text-[#1B2A47] font-medium focus:outline-none focus:border-[#2A5FA0]"
                            />
                            <datalist id={`coristas-dev-${fechaKey}`}>
                              {coristas.map((c) => (
                                <option key={c.id} value={c.nombre} />
                              ))}
                            </datalist>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                            Tema del Devocional
                          </label>
                          <input
                            type="text"
                            value={devTit}
                            onChange={(e) =>
                              handleUpdateDraft(ensayo, { devTema: e.target.value })
                            }
                            placeholder="Ej. Salmos 150:1-6"
                            className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg text-[#1B2A47] font-medium focus:outline-none focus:border-[#2A5FA0]"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                            Observaciones Adicionales
                          </label>
                          <input
                            type="text"
                            value={obsGeneral}
                            onChange={(e) =>
                              handleUpdateDraft(ensayo, { observaciones: e.target.value })
                            }
                            placeholder="Notas del ensayo..."
                            className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg text-[#1B2A47] font-medium focus:outline-none focus:border-[#2A5FA0]"
                          />
                        </div>
                      </div>
                    </div>

                    {/* 3. HIMNOS PREPARADOS Y 4. ALABANZAS ESPECIALES PREPARADAS */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                      {/* 3. Himnos preparados */}
                      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                        <div className="px-5 py-3 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-between">
                          <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-[#1B2A47] flex items-center gap-2">
                            <BookOpen className="w-4 h-4 text-[#2A5FA0]" />
                            <span>2. Himnos Preparados ({currentHimnos.length})</span>
                          </h4>
                          {draft?.editingHIdx !== null &&
                            draft?.editingHIdx !== undefined && (
                              <span className="text-[11px] font-semibold text-[#2A5FA0]">
                                Editando #{draft.editingHIdx + 1}
                              </span>
                            )}
                        </div>

                        <div className="p-4 space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                            <input
                              type="text"
                              value={draft?.tempHNum || ""}
                              onChange={(e) =>
                                handleUpdateDraft(
                                  ensayo,
                                  { tempHNum: e.target.value },
                                  false
                                )
                              }
                              placeholder="N.º (Opc.)"
                              className="sm:col-span-3 px-2.5 py-1.5 text-xs bg-[#F8FAFC] border border-slate-300 rounded-lg text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                            />
                            <input
                              type="text"
                              value={draft?.tempHTitulo || ""}
                              onChange={(e) =>
                                handleUpdateDraft(
                                  ensayo,
                                  { tempHTitulo: e.target.value },
                                  false
                                )
                              }
                              placeholder="Nombre del himno *"
                              className="sm:col-span-5 px-2.5 py-1.5 text-xs bg-[#F8FAFC] border border-slate-300 rounded-lg text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                            />
                            <input
                              type="text"
                              value={draft?.tempHObs || ""}
                              onChange={(e) =>
                                handleUpdateDraft(
                                  ensayo,
                                  { tempHObs: e.target.value },
                                  false
                                )
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  handleAddOrUpdateDraftHimno(ensayo);
                                }
                              }}
                              placeholder="Observaciones (Opc.)"
                              className="sm:col-span-4 px-2.5 py-1.5 text-xs bg-[#F8FAFC] border border-slate-300 rounded-lg text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                            />
                          </div>

                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => handleAddOrUpdateDraftHimno(ensayo)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs font-semibold transition-colors"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>
                                {draft?.editingHIdx !== null &&
                                draft?.editingHIdx !== undefined
                                  ? "Actualizar himno"
                                  : "Agregar himno"}
                              </span>
                            </button>
                          </div>

                          {currentHimnos.length === 0 ? (
                            <p className="text-xs text-slate-400 py-3 text-center">
                              Sin himnos registrados en este ensayo.
                            </p>
                          ) : (
                            <ol className="space-y-1.5">
                              {currentHimnos.map((h, i) => (
                                <li
                                  key={h.id || i}
                                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs"
                                >
                                  <div className="min-w-0">
                                    <p className="font-semibold text-[#1B2A47] truncate">
                                      <span className="text-[#2A5FA0] mr-1.5">{i + 1}.</span>
                                      {h.numero ? `Himno N.º ${h.numero} - ` : ""}
                                      {h.titulo}
                                    </p>
                                    {h.observaciones && (
                                      <p className="text-[11px] text-slate-500 truncate">
                                        Obs: {h.observaciones}
                                      </p>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => handleEditDraftHimno(ensayo, i)}
                                      className="p-1 text-slate-400 hover:text-[#1B2A47]"
                                      title="Editar himno"
                                    >
                                      <Edit2 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveDraftHimno(ensayo, i)}
                                      className="p-1 text-slate-400 hover:text-red-600"
                                      title="Eliminar himno"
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

                      {/* 4. Alabanzas especiales preparadas */}
                      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                        <div className="px-5 py-3 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-between">
                          <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-[#2A5FA0] flex items-center gap-2">
                            <Music className="w-4 h-4 text-[#2A5FA0]" />
                            <span>
                              3. Alabanzas Especiales Preparadas ({currentAlabanzas.length})
                            </span>
                          </h4>
                          {draft?.editingAIdx !== null &&
                            draft?.editingAIdx !== undefined && (
                              <span className="text-[11px] font-semibold text-[#2A5FA0]">
                                Editando #{draft.editingAIdx + 1}
                              </span>
                            )}
                        </div>

                        <div className="p-4 space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                            <input
                              type="text"
                              value={draft?.tempATitulo || ""}
                              onChange={(e) =>
                                handleUpdateDraft(
                                  ensayo,
                                  { tempATitulo: e.target.value },
                                  false
                                )
                              }
                              placeholder="Nombre de la alabanza *"
                              className="sm:col-span-5 px-2.5 py-1.5 text-xs bg-[#F8FAFC] border border-slate-300 rounded-lg text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                            />
                            <input
                              type="text"
                              value={draft?.tempAResp || ""}
                              onChange={(e) =>
                                handleUpdateDraft(
                                  ensayo,
                                  { tempAResp: e.target.value },
                                  false
                                )
                              }
                              placeholder="Responsable / Solista (Opc.)"
                              className="sm:col-span-4 px-2.5 py-1.5 text-xs bg-[#F8FAFC] border border-slate-300 rounded-lg text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                            />
                            <input
                              type="text"
                              value={draft?.tempAObs || ""}
                              onChange={(e) =>
                                handleUpdateDraft(
                                  ensayo,
                                  { tempAObs: e.target.value },
                                  false
                                )
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  handleAddOrUpdateDraftAlabanza(ensayo);
                                }
                              }}
                              placeholder="Obs. (Opc.)"
                              className="sm:col-span-3 px-2.5 py-1.5 text-xs bg-[#F8FAFC] border border-slate-300 rounded-lg text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                            />
                          </div>

                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => handleAddOrUpdateDraftAlabanza(ensayo)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2A5FA0] hover:bg-[#1B2A47] text-white text-xs font-semibold transition-colors"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>
                                {draft?.editingAIdx !== null &&
                                draft?.editingAIdx !== undefined
                                  ? "Actualizar alabanza"
                                  : "Agregar alabanza"}
                              </span>
                            </button>
                          </div>

                          {currentAlabanzas.length === 0 ? (
                            <p className="text-xs text-slate-400 py-3 text-center">
                              Sin alabanzas especiales registradas en este ensayo.
                            </p>
                          ) : (
                            <ol className="space-y-1.5">
                              {currentAlabanzas.map((a, i) => (
                                <li
                                  key={a.id || i}
                                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#F1F5FA]/60 border border-[#2A5FA0]/20 text-xs"
                                >
                                  <div className="min-w-0">
                                    <p className="font-semibold text-[#1B2A47] truncate">
                                      <span className="text-[#2A5FA0] mr-1.5">{i + 1}.</span>
                                      {a.titulo}
                                      {a.responsable ? (
                                        <span className="font-normal text-slate-600">
                                          {" "}
                                          · Solista/Resp: {a.responsable}
                                        </span>
                                      ) : null}
                                    </p>
                                    {a.observaciones && (
                                      <p className="text-[11px] text-slate-500 truncate">
                                        Obs: {a.observaciones}
                                      </p>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => handleEditDraftAlabanza(ensayo, i)}
                                      className="p-1 text-slate-400 hover:text-[#1B2A47]"
                                      title="Editar alabanza"
                                    >
                                      <Edit2 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveDraftAlabanza(ensayo, i)}
                                      className="p-1 text-slate-400 hover:text-red-600"
                                      title="Eliminar alabanza"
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
                    </div>

                    {/* 5. CULTO O CULTOS RELACIONADOS */}
                    <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <ListMusic className="w-4 h-4 text-[#2A5FA0] shrink-0" />
                        <div>
                          <span className="text-xs font-bold uppercase tracking-wider text-[#1B2A47]">
                            4. Culto Relacionado:{" "}
                          </span>
                          {hasLinkedCulto ? (
                            <span className="text-xs font-semibold text-[#2A5FA0]">
                              Culto vinculado
                            </span>
                          ) : (
                            <span className="text-xs font-medium text-slate-500">
                              Sin culto asignado
                            </span>
                          )}
                        </div>
                      </div>

                      {hasLinkedCulto ? (
                        <div className="flex flex-wrap items-center gap-2">
                          {linkedCultos.map((c) => (
                            <span
                              key={c.id}
                              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white border border-[#2A5FA0]/30 text-xs font-semibold text-[#1B2A47]"
                            >
                              <Link2 className="w-3.5 h-3.5 text-[#2A5FA0]" />
                              <span>
                                {c.tipoCulto || "Culto general"} —{" "}
                                {formatFullDateLabel(c.fecha)}
                              </span>
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500">
                          Puede vincular este ensayo al crear o editar un culto en «Programación
                          de Cultos».
                        </span>
                      )}
                    </div>

                    {/* 6. NÓMINA Y CONTROL DE ASISTENCIA */}
                    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                      <div className="px-5 py-4 bg-[#F8FAFC] border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div>
                          <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-[#1B2A47]">
                            5. Nómina de Asistencia — Ensayo {formatFullDateLabel(ensayo.fecha)}
                          </h4>
                          <div className="mt-2 flex flex-wrap items-center gap-4 text-xs">
                            <span className="text-slate-600">
                              Total Coristas:{" "}
                              <strong className="text-[#1B2A47] tabular-nums">
                                {totalCoristas}
                              </strong>
                            </span>
                            <span className="text-slate-300">|</span>
                            <span className="text-slate-600">
                              Presentes:{" "}
                              <strong className="text-[#2A5FA0] tabular-nums">
                                {presentesCount}
                              </strong>
                            </span>
                            <span className="text-slate-300">|</span>
                            <span className="text-slate-600">
                              Ausentes:{" "}
                              <strong className="text-slate-700 tabular-nums">
                                {ausentesCount}
                              </strong>
                            </span>
                            <span className="text-slate-300">|</span>
                            <span className="text-slate-600">
                              Cumplimiento:{" "}
                              <strong className="text-[#1B2A47] tabular-nums">
                                {porcentajeAsistencia}%
                              </strong>
                            </span>
                          </div>
                        </div>

                        <div className="relative w-full lg:w-64">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            value={draft?.searchTerm || ""}
                            onChange={(e) =>
                              handleUpdateDraft(
                                ensayo,
                                { searchTerm: e.target.value },
                                false
                              )
                            }
                            placeholder="Filtrar integrante..."
                            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-[#1B2A47] focus:outline-none focus:border-[#2A5FA0]"
                          />
                        </div>
                      </div>

                      <div className="w-full h-1 bg-slate-100">
                        <div
                          className="h-full bg-[#2A5FA0] transition-all duration-300"
                          style={{ width: `${Math.min(100, porcentajeAsistencia)}%` }}
                        />
                      </div>

                      {filteredRegistros.length === 0 ? (
                        <p className="text-xs text-slate-500 py-8 text-center">
                          No se encontraron integrantes con ese filtro.
                        </p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="min-w-full divide-y divide-slate-200">
                            <thead className="bg-slate-50">
                              <tr>
                                <th
                                  scope="col"
                                  className="w-14 py-3 pl-5 pr-2 text-left text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500"
                                >
                                  N.º
                                </th>
                                <th
                                  scope="col"
                                  className="py-3 px-3 text-left text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500"
                                >
                                  Integrante
                                </th>
                                <th
                                  scope="col"
                                  className="hidden sm:table-cell py-3 px-3 text-left text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500"
                                >
                                  Condición
                                </th>
                                <th
                                  scope="col"
                                  className="py-3 pl-3 pr-5 text-right text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500"
                                >
                                  Asistencia
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 bg-white">
                              {filteredRegistros.map((item, idx) => {
                                const checked = Boolean(item.presente);
                                return (
                                  <tr
                                    key={item.coristaId || idx}
                                    onClick={() =>
                                      handleToggleCoristaInEnsayo(ensayo, item.coristaId, idx)
                                    }
                                    className={`cursor-pointer select-none transition-colors ${
                                      checked ? "bg-[#F1F5FA]/50" : "hover:bg-slate-50"
                                    }`}
                                  >
                                    <td className="py-3 pl-5 pr-2 text-xs font-semibold text-slate-400 tabular-nums">
                                      {String(idx + 1).padStart(2, "0")}
                                    </td>

                                    <td className="py-3 px-3">
                                      <div className="flex items-center gap-2.5">
                                        <span className="text-xs sm:text-sm font-semibold text-[#1B2A47]">
                                          {item.nombre}
                                        </span>
                                        {item.estadoCorista === "inactivo" && (
                                          <span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                            Histórico
                                          </span>
                                        )}
                                      </div>
                                    </td>

                                    <td className="hidden sm:table-cell py-3 px-3">
                                      <span
                                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-semibold ${
                                          checked
                                            ? "bg-[#F1F5FA] text-[#2A5FA0]"
                                            : "bg-slate-100 text-slate-500"
                                        }`}
                                      >
                                        <span
                                          className={`w-1.5 h-1.5 rounded-full ${
                                            checked ? "bg-[#2A5FA0]" : "bg-slate-400"
                                          }`}
                                        />
                                        {checked ? "Presente" : "Ausente"}
                                      </span>
                                    </td>

                                    <td className="py-3 pl-3 pr-5 text-right">
                                      <button
                                        type="button"
                                        role="checkbox"
                                        aria-checked={checked}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleToggleCoristaInEnsayo(
                                            ensayo,
                                            item.coristaId,
                                            idx
                                          );
                                        }}
                                        className="inline-flex items-center justify-end gap-2 focus:outline-none"
                                      >
                                        <span
                                          className={`w-5 h-5 rounded flex items-center justify-center border transition-all ${
                                            checked
                                              ? "bg-[#1B2A47] border-[#1B2A47] text-white"
                                              : "bg-white border-slate-300 text-transparent hover:border-[#2A5FA0]"
                                          }`}
                                        >
                                          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                                        </span>
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}

                      <div className="px-5 py-3.5 bg-[#F8FAFC] border-t border-slate-200 flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => handleDeleteEnsayo(ensayo)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Eliminar acta de ensayo</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSaveEnsayoComplete(ensayo)}
                          disabled={savingEnsayoId === fechaKey || currentRegistros.length === 0}
                          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs font-semibold tracking-wide shadow-xs transition-colors disabled:opacity-50"
                        >
                          <Save className="w-4 h-4" />
                          <span>
                            {savingEnsayoId === fechaKey
                              ? "Guardando..."
                              : "Guardar ensayo y asistencia"}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
