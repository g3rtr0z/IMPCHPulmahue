import React, { useState } from "react";
import { BookOpen, Music } from "lucide-react";
import FormModal from "../shared/FormModal";

/**
 * Popup reutilizable para agregar o editar un Himno o una Alabanza Especial.
 * Construido sobre FormModal con zIndexClass elevado para poder apilarse
 * sobre otros popups (como Crear Ensayo o Programar Culto).
 */
export default function CancionModal({
  isOpen,
  type = "himno",
  initialData = null,
  coristas = [],
  onClose,
  onSave,
}) {
  if (!isOpen) return null;

  return (
    <CancionModalContent
      key={`${type}-${initialData ? initialData.titulo || "edit" : "new"}`}
      type={type}
      initialData={initialData}
      coristas={coristas}
      onClose={onClose}
      onSave={onSave}
    />
  );
}

function CancionModalContent({
  type,
  initialData,
  coristas,
  onClose,
  onSave,
}) {
  const isHimno = type === "himno";
  const isEditing = Boolean(initialData);

  const initNumero = initialData?.numero || "";
  const initTitulo = initialData?.titulo || "";
  const initResponsable = initialData?.responsable || "";
  const initObservaciones = initialData?.observaciones || "";

  const [numero, setNumero] = useState(initNumero);
  const [titulo, setTitulo] = useState(initTitulo);
  const [responsable, setResponsable] = useState(initResponsable);
  const [observaciones, setObservaciones] = useState(initObservaciones);
  const [error, setError] = useState("");

  const isDirty =
    numero !== initNumero ||
    titulo !== initTitulo ||
    responsable !== initResponsable ||
    observaciones !== initObservaciones;

  const handleSubmit = () => {
    const cleanNum = numero.trim();
    const cleanTit = titulo.trim();
    const cleanResp = responsable.trim();
    const cleanObs = observaciones.trim();

    if (isHimno) {
      if (!cleanTit && !cleanNum) {
        setError("Ingrese el nombre o número del himno.");
        return;
      }
      onSave?.({
        numero: cleanNum,
        titulo: cleanTit || `Himno N.º ${cleanNum}`,
        observaciones: cleanObs,
      });
    } else {
      if (!cleanTit) {
        setError("Ingrese el nombre de la alabanza especial.");
        return;
      }
      onSave?.({
        titulo: cleanTit,
        responsable: cleanResp,
        observaciones: cleanObs,
      });
    }
    onClose?.();
  };

  return (
    <FormModal
      isOpen
      onClose={onClose}
      onSubmit={handleSubmit}
      title={
        isEditing
          ? isHimno
            ? "Editar Himno"
            : "Editar Alabanza Especial"
          : isHimno
            ? "Agregar Himno"
            : "Agregar Alabanza Especial"
      }
      description={
        isHimno
          ? "Complete los datos del himno congregacional"
          : "Complete los datos de la alabanza especial"
      }
      icon={
        isHimno ? (
          <BookOpen className="w-4 h-4 text-white" />
        ) : (
          <Music className="w-4 h-4 text-white" />
        )
      }
      size="sm"
      zIndexClass="z-[160]"
      isDirty={isDirty}
      error={error}
      submitLabel={
        isEditing
          ? "Guardar cambios"
          : isHimno
            ? "Agregar himno"
            : "Agregar alabanza"
      }
    >
      {isHimno ? (
        <div className="flex flex-col sm:flex-row gap-3.5">
          <div className="w-full sm:w-28 shrink-0">
            <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
              N.º <span className="font-normal text-slate-400">(Opc.)</span>
            </label>
            <input
              type="text"
              value={numero}
              onChange={(e) => {
                setNumero(e.target.value);
                if (error) setError("");
              }}
              placeholder="Ej. 120"
              autoFocus
              className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] font-semibold focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
            />
          </div>

          <div className="flex-1">
            <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
              Nombre del Himno <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={titulo}
              onChange={(e) => {
                setTitulo(e.target.value);
                if (error) setError("");
              }}
              placeholder="Ej. Sublime Gracia"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] font-medium focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
            />
          </div>
        </div>
      ) : (
        <>
          <div>
            <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
              Nombre de la Alabanza <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={titulo}
              onChange={(e) => {
                setTitulo(e.target.value);
                if (error) setError("");
              }}
              placeholder="Ej. En tu presencia"
              autoFocus
              className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] font-medium focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
              Responsable o Solista{" "}
              <span className="font-normal text-slate-400">(Opcional)</span>
            </label>
            <input
              type="text"
              list="cancion-modal-coristas"
              value={responsable}
              onChange={(e) => setResponsable(e.target.value)}
              placeholder="Nombre del hermano(a)..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
            />
            {coristas.length > 0 && (
              <datalist id="cancion-modal-coristas">
                {coristas.map((c) => (
                  <option key={c.id} value={c.nombre} />
                ))}
              </datalist>
            )}
          </div>
        </>
      )}

      <div>
        <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
          Observaciones{" "}
          <span className="font-normal text-slate-400">(Opcional)</span>
        </label>
        <textarea
          rows={2}
          value={observaciones}
          onChange={(e) => setObservaciones(e.target.value)}
          placeholder="Ej. Tonalidad, nota de interpretación, coro..."
          className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-slate-300 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0] resize-y"
        />
      </div>
    </FormModal>
  );
}
