import React, { useState, useEffect } from "react";
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../../firebase";
import {
  Users,
  UserPlus,
  Search,
  Filter,
  Edit2,
  Trash2,
  Power,
  Phone,
  MapPin,
  Calendar,
  CreditCard,
  X,
  FileText,
} from "lucide-react";
import { formatISOToDisplay } from "./coroUtils";
import FormModal from "../shared/FormModal";
import ConfirmModal from "../shared/ConfirmModal";

const EMPTY_FORM = {
  nombre: "",
  rut: "",
  fechaNacimiento: "",
  direccion: "",
  telefono: "",
  observaciones: "",
  estado: "activo",
};

/**
 * Formatea un RUT chileno mientras el usuario escribe (ej: 12.345.678-9)
 */
function formatRut(value) {
  const clean = (value || "").replace(/[^0-9kK]/g, "").toUpperCase();
  if (clean.length <= 1) return clean;
  const body = clean.slice(0, -1);
  const dv = clean.slice(-1);
  const formattedBody = body.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${formattedBody}-${dv}`;
}

export default function CoristasManager() {
  const [coristas, setCoristas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("todos");

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [initialFormData, setInitialFormData] = useState(EMPTY_FORM);
  const [modalError, setModalError] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  // ConfirmModal state
  const [confirmAction, setConfirmAction] = useState({
    isOpen: false,
    type: "", // 'delete' | 'toggle'
    corista: null,
    loading: false,
  });

  const isFormDirty =
    JSON.stringify(formData) !== JSON.stringify(initialFormData);

  useEffect(() => {
    const q = query(collection(db, "coro_coristas"), orderBy("nombre", "asc"));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setCoristas(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      (err) => {
        console.error("Error al obtener coristas:", err);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const showTempFeedback = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback({ type: "", text: "" }), 4000);
  };

  const handleOpenNew = () => {
    setEditingId(null);
    setFormData(EMPTY_FORM);
    setInitialFormData(EMPTY_FORM);
    setModalError("");
    setShowModal(true);
  };

  const handleOpenEdit = (corista) => {
    const nextData = {
      nombre: corista.nombre || "",
      rut: corista.rut || "",
      fechaNacimiento: corista.fechaNacimiento || "",
      direccion: corista.direccion || "",
      telefono: corista.telefono || "",
      observaciones: corista.observaciones || "",
      estado: corista.estado === "inactivo" ? "inactivo" : "activo",
    };
    setEditingId(corista.id);
    setFormData(nextData);
    setInitialFormData(nextData);
    setModalError("");
    setShowModal(true);
  };

  const handleSave = async () => {
    const cleanName = formData.nombre.trim();
    if (!cleanName) {
      setModalError("Ingrese el nombre y apellido del corista.");
      return;
    }

    setSaving(true);
    setModalError("");
    try {
      const payload = {
        nombre: cleanName,
        rut: formData.rut.trim(),
        fechaNacimiento: formData.fechaNacimiento.trim(),
        direccion: formData.direccion.trim(),
        telefono: formData.telefono.trim(),
        observaciones: formData.observaciones.trim(),
        estado: formData.estado === "inactivo" ? "inactivo" : "activo",
        updatedAt: serverTimestamp(),
      };

      if (editingId) {
        await updateDoc(doc(db, "coro_coristas", editingId), payload);
        showTempFeedback("success", "Datos del corista actualizados correctamente.");
      } else {
        await addDoc(collection(db, "coro_coristas"), {
          ...payload,
          createdAt: serverTimestamp(),
        });
        showTempFeedback("success", "Nuevo corista registrado exitosamente.");
      }
      setShowModal(false);
      setFormData(EMPTY_FORM);
      setInitialFormData(EMPTY_FORM);
      setEditingId(null);
    } catch (err) {
      console.error("Error guardando corista:", err);
      setModalError("No se pudo guardar la información del corista. Intente nuevamente.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleEstado = (corista) => {
    setConfirmAction({
      isOpen: true,
      type: "toggle",
      corista,
      loading: false,
    });
  };

  const handleDelete = (corista) => {
    setConfirmAction({
      isOpen: true,
      type: "delete",
      corista,
      loading: false,
    });
  };

  const executeConfirmAction = async () => {
    const { type, corista } = confirmAction;
    if (!corista) return;

    setConfirmAction((prev) => ({ ...prev, loading: true }));
    try {
      if (type === "toggle") {
        const isCurrentlyActive = corista.estado !== "inactivo";
        const nextEstado = isCurrentlyActive ? "inactivo" : "activo";
        await updateDoc(doc(db, "coro_coristas", corista.id), {
          estado: nextEstado,
          updatedAt: serverTimestamp(),
        });
        showTempFeedback(
          "success",
          `Corista ${isCurrentlyActive ? "desactivado" : "activado"} correctamente.`
        );
      } else if (type === "delete") {
        await deleteDoc(doc(db, "coro_coristas", corista.id));
        showTempFeedback("success", "Corista eliminado de la lista.");
      }
      setConfirmAction({ isOpen: false, type: "", corista: null, loading: false });
    } catch (err) {
      console.error("Error en acción sobre corista:", err);
      showTempFeedback(
        "error",
        type === "delete"
          ? "No se pudo eliminar el corista."
          : "No se pudo cambiar el estado del corista."
      );
      setConfirmAction((prev) => ({ ...prev, loading: false }));
    }
  };

  const filteredCoristas = coristas.filter((c) => {
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      (c.nombre || "").toLowerCase().includes(term) ||
      (c.rut || "").toLowerCase().includes(term) ||
      (c.direccion || "").toLowerCase().includes(term) ||
      (c.telefono || "").toLowerCase().includes(term) ||
      (c.observaciones || "").toLowerCase().includes(term);
    const estadoActual = c.estado === "inactivo" ? "inactivo" : "activo";
    const matchesStatus = statusFilter === "todos" || estadoActual === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalActivos = coristas.filter((c) => c.estado !== "inactivo").length;
  const totalInactivos = coristas.length - totalActivos;

  return (
    <div className="space-y-6">
      {/* Contenedor Principal */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
        {/* Buscador, Filtro por Estado y Botón Agregar en una sola barra limpia */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 pb-6 border-b border-slate-100">
          <div className="flex flex-col sm:flex-row flex-1 gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por nombre, RUT, dirección o teléfono..."
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
              />
            </div>

            <div className="relative sm:w-52">
              <Filter className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full pl-10 pr-8 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] font-medium focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
              >
                <option value="todos">Todos ({coristas.length})</option>
                <option value="activo">Activos ({totalActivos})</option>
                <option value="inactivo">Inactivos ({totalInactivos})</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenNew}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>Agregar Corista</span>
          </button>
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

        {/* Tabla de Coristas */}
        <div className="mt-6">
          {loading ? (
            <div className="flex justify-center py-16">
              <div className="w-8 h-8 border-[3px] border-slate-200 border-t-[#1B2A47] rounded-full animate-spin" />
            </div>
          ) : filteredCoristas.length === 0 ? (
            <div className="py-14 px-6 text-center rounded-2xl border border-dashed border-slate-200 bg-[#F8FAFC]">
              <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-semibold text-[#1B2A47]">
                {coristas.length === 0
                  ? "Aún no hay coristas registrados"
                  : "No se encontraron coristas con ese criterio"}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {coristas.length === 0
                  ? "Haga clic en «Agregar Corista» para registrar al primer integrante del coro."
                  : "Pruebe cambiando el texto de búsqueda o el filtro de estado."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-[#F8FAFC]">
                  <tr>
                    <th
                      scope="col"
                      className="py-3.5 pl-4 pr-3 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500 sm:pl-6"
                    >
                      Nombre / RUT
                    </th>
                    <th
                      scope="col"
                      className="px-3 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500"
                    >
                      Fecha Nacimiento
                    </th>
                    <th
                      scope="col"
                      className="px-3 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500"
                    >
                      Domicilio / Teléfono
                    </th>
                    <th
                      scope="col"
                      className="px-3 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500"
                    >
                      Estado
                    </th>
                    <th
                      scope="col"
                      className="py-3.5 pl-3 pr-4 text-right text-[11px] font-bold uppercase tracking-wider text-slate-500 sm:pr-6"
                    >
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {filteredCoristas.map((c) => {
                    const isActive = c.estado !== "inactivo";
                    return (
                      <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-4 pl-4 pr-3 sm:pl-6">
                          <div className="flex items-start gap-3">
                            <div
                              className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                                isActive
                                  ? "bg-[#F1F5FA] text-[#1B2A47]"
                                  : "bg-slate-100 text-slate-400"
                              }`}
                            >
                              {(c.nombre || "?").charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p
                                className={`text-sm font-semibold ${
                                  isActive ? "text-[#1B2A47]" : "text-slate-500"
                                }`}
                              >
                                {c.nombre}
                              </p>
                              {c.rut && (
                                <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                                  <CreditCard className="w-3 h-3 text-[#2A5FA0] shrink-0" />
                                  <span>RUT: {c.rut}</span>
                                </p>
                              )}
                              {c.observaciones && (
                                <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                                  <FileText className="w-3 h-3 text-slate-400 shrink-0" />
                                  <span>{c.observaciones}</span>
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-3 py-4 text-sm text-slate-600">
                          {c.fechaNacimiento ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                              <Calendar className="w-3.5 h-3.5 text-[#2A5FA0]" />
                              <span>{formatISOToDisplay(c.fechaNacimiento)}</span>
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">No registrada</span>
                          )}
                        </td>

                        <td className="px-3 py-4 text-sm text-slate-600">
                          <div className="space-y-1">
                            {c.direccion ? (
                              <p className="text-xs text-slate-700 flex items-center gap-1.5">
                                <MapPin className="w-3.5 h-3.5 text-[#2A5FA0] shrink-0" />
                                <span>{c.direccion}</span>
                              </p>
                            ) : (
                              <p className="text-xs text-slate-400">Sin dirección</p>
                            )}
                            {c.telefono ? (
                              <a
                                href={`tel:${c.telefono.replace(/\s+/g, "")}`}
                                className="inline-flex items-center gap-1.5 text-xs text-slate-600 hover:text-[#2A5FA0]"
                              >
                                <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span>{c.telefono}</span>
                              </a>
                            ) : (
                              <p className="text-xs text-slate-400">Sin teléfono</p>
                            )}
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-3 py-4 text-sm">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                              isActive
                                ? "bg-[#F1F5FA] text-[#2A5FA0] ring-1 ring-inset ring-[#2A5FA0]/25"
                                : "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/20"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                isActive ? "bg-[#2A5FA0]" : "bg-slate-400"
                              }`}
                            />
                            {isActive ? "Activo" : "Inactivo"}
                          </span>
                        </td>

                        <td className="whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm sm:pr-6">
                          <div className="inline-flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(c)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#F1F5FA] text-[#1B2A47] hover:bg-[#1B2A47] hover:text-white transition-colors"
                              title="Editar corista"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                              <span>Editar</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleToggleEstado(c)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                                isActive
                                  ? "border-slate-200 text-slate-600 hover:bg-slate-100"
                                  : "border-[#2A5FA0]/30 bg-[#F1F5FA] text-[#2A5FA0] hover:bg-[#1B2A47] hover:text-white"
                              }`}
                              title={isActive ? "Desactivar corista" : "Activar corista"}
                            >
                              <Power className="w-3.5 h-3.5" />
                              <span>{isActive ? "Desactivar" : "Activar"}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDelete(c)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                              title="Eliminar corista"
                              aria-label={`Eliminar a ${c.nombre}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modal Crear / Editar Corista */}
      <FormModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSubmit={handleSave}
        title={editingId ? "Editar Corista" : "Registrar Nuevo Corista"}
        description="Complete los datos personales y de contacto del integrante del Coro Instrumental."
        icon={<UserPlus className="w-4 h-4 text-white" />}
        size="md"
        isDirty={isFormDirty}
        submitting={saving}
        error={modalError}
        submitLabel={editingId ? "Guardar cambios" : "Registrar corista"}
      >
        <div>
          <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
            Nombre y Apellido <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            autoFocus
            value={formData.nombre}
            onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
            placeholder="Ej. Juan Pérez"
            className="w-full px-4 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
              RUT <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={formData.rut}
              onChange={(e) =>
                setFormData({ ...formData, rut: formatRut(e.target.value) })
              }
              placeholder="Ej. 12.345.678-9"
              maxLength={12}
              className="w-full px-4 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
              Fecha de Nacimiento <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              required
              value={formData.fechaNacimiento}
              onChange={(e) =>
                setFormData({ ...formData, fechaNacimiento: e.target.value })
              }
              className="w-full px-4 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
            Dirección de Domicilio <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            value={formData.direccion}
            onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
            placeholder="Ej. Los Queltehues 1230, Padre Las Casas"
            className="w-full px-4 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
              Teléfono <span className="font-normal text-slate-400">(Opcional)</span>
            </label>
            <input
              type="tel"
              value={formData.telefono}
              onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
              placeholder="Ej. +56 9 1234 5678"
              className="w-full px-4 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
              Estado
            </label>
            <select
              value={formData.estado}
              onChange={(e) => setFormData({ ...formData, estado: e.target.value })}
              className="w-full px-4 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] font-medium focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
            >
              <option value="activo">Activo</option>
              <option value="inactivo">Inactivo</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
            Observaciones <span className="font-normal text-slate-400">(Opcional)</span>
          </label>
          <textarea
            rows={2}
            value={formData.observaciones}
            onChange={(e) => setFormData({ ...formData, observaciones: e.target.value })}
            placeholder="Ej. Instrumento, voz o nota adicional..."
            className="w-full px-4 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0] resize-y"
          />
        </div>
      </FormModal>

      {/* Confirmación para Eliminar o Cambiar Estado */}
      <ConfirmModal
        isOpen={confirmAction.isOpen}
        onClose={() =>
          setConfirmAction({ isOpen: false, type: "", corista: null, loading: false })
        }
        onConfirm={executeConfirmAction}
        loading={confirmAction.loading}
        variant={confirmAction.type === "delete" ? "danger" : "warning"}
        title={
          confirmAction.type === "delete"
            ? "Eliminar corista"
            : confirmAction.corista?.estado !== "inactivo"
              ? "Desactivar corista"
              : "Activar corista"
        }
        message={
          confirmAction.type === "delete"
            ? `¿Estás seguro de que deseas eliminar definitivamente a "${confirmAction.corista?.nombre}" de la lista de coristas? Se recomienda usar "Desactivar" si deseas conservar su vínculo con el historial.`
            : confirmAction.corista?.estado !== "inactivo"
              ? `¿Deseas desactivar a "${confirmAction.corista?.nombre}"? Los registros históricos de asistencia se mantendrán intactos.`
              : `¿Deseas reactivar a "${confirmAction.corista?.nombre}" en la lista del coro?`
        }
        confirmLabel={
          confirmAction.type === "delete"
            ? "Eliminar corista"
            : confirmAction.corista?.estado !== "inactivo"
              ? "Desactivar"
              : "Activar"
        }
      />
    </div>
  );
}
