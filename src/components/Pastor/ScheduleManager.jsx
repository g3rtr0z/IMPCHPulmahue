import React, { useState, useEffect } from "react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../../firebase";
import { Clock, Plus, Trash2, Edit2, Calendar, CheckCircle2, X } from "lucide-react";
import FormModal from "../shared/FormModal";
import ConfirmModal from "../shared/ConfirmModal";

const EMPTY_SCHEDULE = { dia: "", hora: "", servicio: "" };

export default function ScheduleManager() {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  // Popup para Agregar / Editar Horario
  const [modalOpen, setModalOpen] = useState(false);
  const [editIndex, setEditIndex] = useState(null);
  const [formData, setFormData] = useState(EMPTY_SCHEDULE);
  const [initialForm, setInitialForm] = useState(EMPTY_SCHEDULE);
  const [modalError, setModalError] = useState("");

  // ConfirmModal para Eliminar Horario
  const [deleteConfirm, setDeleteConfirm] = useState({
    isOpen: false,
    index: null,
    item: null,
    loading: false,
  });

  const isDirty =
    modalOpen && JSON.stringify(formData) !== JSON.stringify(initialForm);

  useEffect(() => {
    const fetchSchedules = async () => {
      try {
        const docRef = doc(db, "config", "schedules");
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setSchedules(docSnap.data().items || []);
        }
      } catch (err) {
        console.error("Error fetching schedules:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchSchedules();
  }, []);

  const showTempMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: "", text: "" }), 4000);
  };

  const openModal = (index = null, item = null) => {
    setModalError("");
    if (index !== null && item) {
      const next = {
        dia: item.dia || "",
        hora: item.hora || "",
        servicio: item.servicio || "",
      };
      setEditIndex(index);
      setFormData(next);
      setInitialForm(next);
    } else {
      setEditIndex(null);
      setFormData(EMPTY_SCHEDULE);
      setInitialForm(EMPTY_SCHEDULE);
    }
    setModalOpen(true);
  };

  const persistSchedules = async (nextList, successText) => {
    setSaving(true);
    try {
      await setDoc(doc(db, "config", "schedules"), { items: nextList });
      setSchedules(nextList);
      showTempMessage("success", successText);
      return true;
    } catch (err) {
      console.error("Error saving schedules:", err);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveModal = async () => {
    const clean = {
      dia: formData.dia.trim(),
      hora: formData.hora.trim(),
      servicio: formData.servicio.trim(),
    };
    if (!clean.dia || !clean.hora || !clean.servicio) {
      setModalError("Complete el día, la hora y el nombre del servicio.");
      return;
    }

    setModalError("");
    const nextList =
      editIndex !== null
        ? schedules.map((item, idx) => (idx === editIndex ? clean : item))
        : [...schedules, clean];

    const ok = await persistSchedules(
      nextList,
      editIndex !== null
        ? "Horario actualizado correctamente."
        : "Nuevo horario agregado correctamente."
    );
    if (ok) {
      setModalOpen(false);
    } else {
      setModalError("No se pudieron guardar los cambios. Intente nuevamente.");
    }
  };

  const executeDelete = async () => {
    if (deleteConfirm.index === null) return;
    setDeleteConfirm((prev) => ({ ...prev, loading: true }));
    const nextList = schedules.filter((_, i) => i !== deleteConfirm.index);
    const ok = await persistSchedules(nextList, "Horario eliminado correctamente.");
    if (!ok) {
      showTempMessage("error", "No se pudo eliminar el horario.");
    }
    setDeleteConfirm({ isOpen: false, index: null, item: null, loading: false });
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 md:p-8 w-full">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 border-b border-slate-100 pb-6">
        <div>
          <h2 className="text-2xl font-serif font-bold text-slate-900 flex items-center gap-2">
            <Clock className="w-6 h-6 text-primary" />
            Horarios de Servicios
          </h2>
          <p className="text-slate-500 mt-1">
            Configura los días y horas de los cultos semanales publicados en el sitio.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openModal()}
          className="flex items-center gap-2 bg-[#1B2A47] hover:bg-[#2A5FA0] text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Agregar Horario
        </button>
      </div>

      {message.text && (
        <div
          className={`mb-6 px-4 py-3 rounded-xl flex items-center justify-between gap-3 border text-sm font-medium ${
            message.type === "success"
              ? "bg-[#F1F5FA] text-[#1B2A47] border-[#2A5FA0]/25"
              : "bg-red-50 text-red-700 border-red-200"
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#2A5FA0]" />
            <span>{message.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setMessage({ type: "", text: "" })}
            className="text-slate-400 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : schedules.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-slate-200 rounded-xl bg-[#F8FAFC]">
          <Calendar className="w-9 h-9 text-slate-300 mx-auto mb-2.5" />
          <p className="text-sm font-semibold text-[#1B2A47]">
            No hay horarios configurados
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Haz clic en «Agregar Horario» para registrar el primer culto semanal.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {schedules.map((item, index) => (
            <div
              key={index}
              className="p-5 bg-[#F8FAFC] hover:bg-white hover:shadow-md border border-slate-200/80 rounded-2xl transition-all flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F1F5FA] text-xs font-bold uppercase tracking-wider text-[#2A5FA0]">
                    <Calendar className="w-3.5 h-3.5" />
                    {item.dia || "Sin día"}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B2A47] bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                    <Clock className="w-3.5 h-3.5 text-[#2A5FA0]" />
                    {item.hora || "--:--"}
                  </span>
                </div>
                <h3 className="text-base font-bold text-[#1B2A47] pt-1">
                  {item.servicio || "Servicio"}
                </h3>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200/70">
                <button
                  type="button"
                  onClick={() => openModal(index, item)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-[#1B2A47] hover:bg-[#1B2A47] hover:text-white transition-colors"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDeleteConfirm({ isOpen: true, index, item, loading: false })
                  }
                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                  aria-label={`Eliminar horario ${item.servicio}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Popup para Agregar / Editar Horario */}
      <FormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveModal}
        title={editIndex !== null ? "Editar Horario de Servicio" : "Agregar Horario de Servicio"}
        description="Indique el día, horario y nombre del culto semanal."
        icon={<Clock className="w-4 h-4 text-white" />}
        size="sm"
        isDirty={isDirty}
        submitting={saving}
        error={modalError}
        submitLabel={editIndex !== null ? "Guardar cambios" : "Agregar horario"}
      >
        <div>
          <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
            Día <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            autoFocus
            value={formData.dia}
            onChange={(e) => setFormData({ ...formData, dia: e.target.value })}
            placeholder="Ej. Domingos"
            className="w-full px-4 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
            Hora <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            value={formData.hora}
            onChange={(e) => setFormData({ ...formData, hora: e.target.value })}
            placeholder="Ej. 16:30 hrs"
            className="w-full px-4 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
            Nombre del Servicio <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            value={formData.servicio}
            onChange={(e) => setFormData({ ...formData, servicio: e.target.value })}
            placeholder="Ej. Culto General"
            className="w-full px-4 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
          />
        </div>
      </FormModal>

      {/* Confirmación para Eliminar Horario */}
      <ConfirmModal
        isOpen={deleteConfirm.isOpen}
        onClose={() =>
          setDeleteConfirm({ isOpen: false, index: null, item: null, loading: false })
        }
        onConfirm={executeDelete}
        loading={deleteConfirm.loading}
        variant="danger"
        title="Eliminar horario"
        message={`¿Estás seguro de que deseas eliminar el horario "${deleteConfirm.item?.servicio || ""} (${deleteConfirm.item?.dia || ""})"?`}
        confirmLabel="Eliminar horario"
      />
    </div>
  );
}
