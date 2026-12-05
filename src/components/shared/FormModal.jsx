import React, { useId } from "react";
import { Check, Loader2, AlertCircle } from "lucide-react";
import Modal from "./Modal";

/**
 * Modal estándar para formularios de creación y edición (IMPCH Pulmahue).
 *
 * Incluye:
 * - Protección contra cierre accidental cuando isDirty === true
 * - Bloqueo de envíos duplicados mientras submitting === true
 * - Banner de error claro sin perder los datos ingresados
 * - Botones Cancelar y Guardar siempre visibles en el pie fijo
 */
export default function FormModal({
  isOpen,
  onClose,
  onSubmit,
  title,
  description,
  icon,
  size = "md",
  isDirty = false,
  submitting = false,
  submitLabel = "Guardar",
  cancelLabel = "Cancelar",
  error = "",
  zIndexClass = "z-[140]",
  children,
}) {
  const formId = useId();

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (submitting) return;
    onSubmit?.(e);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      description={description}
      icon={icon}
      size={size}
      isDirty={isDirty}
      preventClose={submitting}
      zIndexClass={zIndexClass}
      footer={({ requestClose }) => (
        <>
          <button
            type="button"
            onClick={requestClose}
            disabled={submitting}
            className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="submit"
            form={formId}
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#1B2A47] hover:bg-[#2A5FA0] shadow-xs transition-colors disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Guardando...</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                <span>{submitLabel}</span>
              </>
            )}
          </button>
        </>
      )}
    >
      <form id={formId} onSubmit={handleFormSubmit} className="space-y-4">
        {error && (
          <div className="px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-medium flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
        {children}
      </form>
    </Modal>
  );
}
