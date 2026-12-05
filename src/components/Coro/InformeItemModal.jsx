import React, { useState } from "react";
import { FileText } from "lucide-react";
import FormModal from "../shared/FormModal";

const SECTION_META = {
  actividadesEspirituales: {
    addTitle: "Agregar Actividad Espiritual",
    editTitle: "Editar Actividad Espiritual",
    subtitle: "Ensayos, cultos y actividades espirituales del semestre",
  },
  actividadesMateriales: {
    addTitle: "Agregar Actividad Material",
    editTitle: "Editar Actividad Material",
    subtitle: "Trabajos, mejoras o actividades materiales del departamento",
  },
  beneficios: {
    addTitle: "Agregar Beneficio",
    editTitle: "Editar Beneficio",
    subtitle: "Beneficios obtenidos durante el semestre",
  },
  ofrendas: {
    addTitle: "Agregar Ofrenda",
    editTitle: "Editar Ofrenda",
    subtitle: "Ofrenda recibida en ensayo o actividad",
  },
  gastosTesoreria: {
    addTitle: "Agregar Gasto",
    editTitle: "Editar Gasto",
    subtitle: "Movimiento de egreso en tesorería interna",
  },
  otrasActividades: {
    addTitle: "Agregar Otra Actividad",
    editTitle: "Editar Otra Actividad",
    subtitle: "Actividades adicionales o planificadas por realizarse",
  },
};

export default function InformeItemModal({
  isOpen,
  sectionKey,
  initialData,
  isEditing = false,
  onClose,
  onSave,
}) {
  if (!isOpen || !sectionKey) return null;

  return (
    <InformeItemModalContent
      key={`${sectionKey}-${isEditing ? initialData?.id || "edit" : "new"}`}
      sectionKey={sectionKey}
      initialData={initialData}
      isEditing={isEditing}
      onClose={onClose}
      onSave={onSave}
    />
  );
}

function InformeItemModalContent({
  sectionKey,
  initialData,
  isEditing,
  onClose,
  onSave,
}) {
  const initialObj = initialData || {};
  const [form, setForm] = useState(() => initialObj);

  const isDirty = JSON.stringify(form) !== JSON.stringify(initialObj);

  const meta = SECTION_META[sectionKey] || {
    addTitle: "Agregar Registro",
    editTitle: "Editar Registro",
    subtitle: "",
  };

  const setField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = () => {
    onSave?.(form);
    onClose?.();
  };

  return (
    <FormModal
      isOpen
      onClose={onClose}
      onSubmit={handleSubmit}
      title={isEditing ? meta.editTitle : meta.addTitle}
      description={meta.subtitle}
      icon={<FileText className="w-4 h-4 text-white" />}
      size="lg"
      isDirty={isDirty}
      submitLabel={isEditing ? "Guardar cambios" : "Agregar al informe"}
    >
          {sectionKey === "actividadesEspirituales" && (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                  Título de la Actividad <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={form.titulo || ""}
                  onChange={(e) => setField("titulo", e.target.value)}
                  placeholder="Ej. ENSAYO DE CORO – SÁBADO 28 DE NOVIEMBRE"
                  className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] font-semibold focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                    Fecha
                  </label>
                  <input
                    type="text"
                    value={form.fecha || ""}
                    onChange={(e) => setField("fecha", e.target.value)}
                    placeholder="Ej. Sábado 28/11/2026"
                    className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>
                <div className="w-full sm:w-36">
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                    Hora
                  </label>
                  <input
                    type="text"
                    value={form.hora || ""}
                    onChange={(e) => setField("hora", e.target.value)}
                    placeholder="Ej. 17:30"
                    className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                    Predicador o Responsable
                  </label>
                  <input
                    type="text"
                    value={form.predicador || ""}
                    onChange={(e) => setField("predicador", e.target.value)}
                    placeholder="Nombre del hermano(a)..."
                    className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                    Palabra de Dios / Versículo
                  </label>
                  <input
                    type="text"
                    value={form.palabra || ""}
                    onChange={(e) => setField("palabra", e.target.value)}
                    placeholder="Ej. Salmos 150:6"
                    className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                  Desarrollo de la actividad / Oración inicial
                </label>
                <textarea
                  rows={2}
                  value={form.desarrollo || ""}
                  onChange={(e) => setField("desarrollo", e.target.value)}
                  placeholder="Ej. Se empieza ensayo de coro con el versículo..."
                  className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                    Himnos (uno por línea)
                  </label>
                  <textarea
                    rows={2}
                    value={form.himnos || ""}
                    onChange={(e) => setField("himnos", e.target.value)}
                    placeholder="Himno N.º 120 - Sublime Gracia"
                    className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                    Alabanzas (una por línea)
                  </label>
                  <textarea
                    rows={2}
                    value={form.alabanzas || ""}
                    onChange={(e) => setField("alabanzas", e.target.value)}
                    placeholder="Él es mi padre"
                    className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                    Participantes / Asistencia
                  </label>
                  <input
                    type="text"
                    value={form.participantes || ""}
                    onChange={(e) => setField("participantes", e.target.value)}
                    placeholder="Ej. 18 coristas presentes de 20."
                    className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                    Oración de término / Observaciones
                  </label>
                  <input
                    type="text"
                    value={form.observaciones || ""}
                    onChange={(e) => setField("observaciones", e.target.value)}
                    placeholder="Ej. Se da término con oración por labios de..."
                    className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>
              </div>
            </>
          )}

          {sectionKey === "actividadesMateriales" && (
            <>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                    Nombre de la Actividad <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={form.nombre || ""}
                    onChange={(e) => setField("nombre", e.target.value)}
                    placeholder="Ej. Reparación de atriles o instrumentos"
                    className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] font-semibold focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>
                <div className="sm:w-40">
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                    Fecha
                  </label>
                  <input
                    type="text"
                    value={form.fecha || ""}
                    onChange={(e) => setField("fecha", e.target.value)}
                    placeholder="Ej. 15/10/2026"
                    className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                    Materiales utilizados
                  </label>
                  <input
                    type="text"
                    value={form.materiales || ""}
                    onChange={(e) => setField("materiales", e.target.value)}
                    placeholder="Ej. Cuerdas, carpetas, cables..."
                    className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>
                <div className="sm:w-40">
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                    Gastos ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.gastos || ""}
                    onChange={(e) => setField("gastos", e.target.value)}
                    placeholder="0"
                    className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                  Descripción y Observaciones
                </label>
                <textarea
                  rows={3}
                  value={form.descripcion || ""}
                  onChange={(e) => setField("descripcion", e.target.value)}
                  placeholder="Detalle de la actividad realizada..."
                  className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                />
              </div>
            </>
          )}

          {sectionKey === "beneficios" && (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                  Descripción del Beneficio <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={form.descripcion || ""}
                  onChange={(e) => setField("descripcion", e.target.value)}
                  placeholder="Ej. Venta de empanadas pro-instrumentos"
                  className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] font-semibold focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                    Fecha
                  </label>
                  <input
                    type="text"
                    value={form.fecha || ""}
                    onChange={(e) => setField("fecha", e.target.value)}
                    placeholder="Ej. Sábado 12/09/2026"
                    className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                    Monto ($) <span className="font-normal text-slate-400">(Opcional)</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.monto || ""}
                    onChange={(e) => setField("monto", e.target.value)}
                    placeholder="Ej. 45000"
                    className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                  Observaciones
                </label>
                <input
                  type="text"
                  value={form.observaciones || ""}
                  onChange={(e) => setField("observaciones", e.target.value)}
                  placeholder="Opcional..."
                  className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                />
              </div>
            </>
          )}

          {sectionKey === "ofrendas" && (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                  Actividad / Ensayo Asociado <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={form.actividad || ""}
                  onChange={(e) => setField("actividad", e.target.value)}
                  placeholder="Ej. ENSAYO DE CORO – 28 DE JUNIO"
                  className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] font-semibold focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                    Fecha
                  </label>
                  <input
                    type="text"
                    value={form.fecha || ""}
                    onChange={(e) => setField("fecha", e.target.value)}
                    placeholder="Ej. 28 de junio"
                    className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                    Monto Recibido ($) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={form.monto || ""}
                    onChange={(e) => setField("monto", e.target.value)}
                    placeholder="Ej. 2000"
                    className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] font-semibold focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>
              </div>
            </>
          )}

          {sectionKey === "gastosTesoreria" && (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                  Concepto del Gasto <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={form.concepto || ""}
                  onChange={(e) => setField("concepto", e.target.value)}
                  placeholder="Ej. Compra de cuerdas y fotocopias de himnarios"
                  className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] font-semibold focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                    Fecha
                  </label>
                  <input
                    type="text"
                    value={form.fecha || ""}
                    onChange={(e) => setField("fecha", e.target.value)}
                    placeholder="Ej. 15/11/2026"
                    className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                    Monto ($) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={form.monto || ""}
                    onChange={(e) => setField("monto", e.target.value)}
                    placeholder="Ej. 1500"
                    className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] font-semibold focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>
              </div>
            </>
          )}

          {sectionKey === "otrasActividades" && (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                  Nombre de la Actividad <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={form.titulo || ""}
                  onChange={(e) => setField("titulo", e.target.value)}
                  placeholder="Ej. SERVICIO MATINAL DÍA SÁBADO DE ORACIÓN Y ADORACIÓN"
                  className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] font-semibold focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                    Fecha
                  </label>
                  <input
                    type="text"
                    value={form.fecha || ""}
                    onChange={(e) => setField("fecha", e.target.value)}
                    placeholder="por confirmar"
                    className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                    Hora
                  </label>
                  <input
                    type="text"
                    value={form.hora || ""}
                    onChange={(e) => setField("hora", e.target.value)}
                    placeholder="por confirmar"
                    className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                  Propósito
                </label>
                <input
                  type="text"
                  value={form.proposito || ""}
                  onChange={(e) => setField("proposito", e.target.value)}
                  placeholder="Propósito de la actividad..."
                  className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                  Descripción
                </label>
                <textarea
                  rows={2}
                  value={form.descripcion || ""}
                  onChange={(e) => setField("descripcion", e.target.value)}
                  placeholder="Detalle o invitación..."
                  className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                    Departamentos / Iglesias invitadas (uno por línea)
                  </label>
                  <textarea
                    rows={2}
                    value={form.invitados || ""}
                    onChange={(e) => setField("invitados", e.target.value)}
                    placeholder="Por confirmar"
                    className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                    Orden del servicio (uno por línea)
                  </label>
                  <textarea
                    rows={2}
                    value={form.ordenServicio || ""}
                    onChange={(e) => setField("ordenServicio", e.target.value)}
                    placeholder="Inicio dando las glorias a Dios&#10;Primer himno..."
                    className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>
              </div>
            </>
          )}

    </FormModal>
  );
}
