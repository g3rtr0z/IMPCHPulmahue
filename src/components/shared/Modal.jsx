import React, { useState, useEffect, useId } from "react";
import { createPortal } from "react-dom";
import { X, AlertTriangle } from "lucide-react";

// Pila global para que la tecla Escape cierre únicamente el modal superior
const modalStack = [];
let openModalCount = 0;

const SIZE_CLASSES = {
  sm: "max-w-md",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-3xl",
  "2xl": "max-w-4xl",
};

/**
 * Componente base reutilizable de Modal institucional (IMPCH Pulmahue).
 *
 * Props:
 * - isOpen: boolean
 * - onClose: () => void
 * - title: string
 * - description?: string
 * - icon?: ReactNode
 * - size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl'
 * - isDirty?: boolean (protege cambios sin guardar al intentar cerrar)
 * - preventClose?: boolean (bloquea el cierre mientras se envía una acción)
 * - footer?: ReactNode
 * - zIndexClass?: string (default 'z-[140]')
 * - headerVariant?: 'institutional' | 'danger' | 'warning'
 * - children: ReactNode
 */
export default function Modal({
  isOpen,
  onClose,
  title,
  description,
  icon,
  size = "md",
  isDirty = false,
  preventClose = false,
  footer,
  zIndexClass = "z-[140]",
  headerVariant = "institutional",
  children,
}) {
  if (!isOpen) return null;

  return (
    <ModalInner
      onClose={onClose}
      title={title}
      description={description}
      icon={icon}
      size={size}
      isDirty={isDirty}
      preventClose={preventClose}
      footer={footer}
      zIndexClass={zIndexClass}
      headerVariant={headerVariant}
    >
      {children}
    </ModalInner>
  );
}

function ModalInner({
  onClose,
  title,
  description,
  icon,
  size,
  isDirty,
  preventClose,
  footer,
  zIndexClass,
  headerVariant,
  children,
}) {
  const modalId = useId();
  const [showUnsavedPrompt, setShowUnsavedPrompt] = useState(false);

  const requestClose = () => {
    if (preventClose) return;
    if (isDirty) {
      setShowUnsavedPrompt(true);
      return;
    }
    onClose?.();
  };

  const handleBackdropClick = () => {
    if (preventClose) return;
    // Permitir cerrar haciendo clic fuera solo cuando no existen cambios sin guardar
    if (isDirty) return;
    onClose?.();
  };

  // Bloqueo de scroll en body con contador de modales apilados
  useEffect(() => {
    openModalCount += 1;
    if (openModalCount === 1) {
      document.body.style.overflow = "hidden";
    }
    return () => {
      openModalCount = Math.max(0, openModalCount - 1);
      if (openModalCount === 0) {
        document.body.style.overflow = "";
      }
    };
  }, []);

  // Registro en pila y manejo de tecla Escape solo para el modal superior
  useEffect(() => {
    modalStack.push(modalId);
    const handleKeyDown = (e) => {
      if (e.key !== "Escape") return;
      if (modalStack[modalStack.length - 1] !== modalId) return;
      e.stopPropagation();
      if (preventClose) return;
      if (showUnsavedPrompt) {
        setShowUnsavedPrompt(false);
        return;
      }
      if (isDirty) {
        setShowUnsavedPrompt(true);
        return;
      }
      onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      const idx = modalStack.lastIndexOf(modalId);
      if (idx !== -1) modalStack.splice(idx, 1);
    };
  }, [modalId, isDirty, preventClose, showUnsavedPrompt, onClose]);

  const headerBg =
    headerVariant === "danger"
      ? "bg-red-700 text-white"
      : headerVariant === "warning"
        ? "bg-[#1B2A47] text-white"
        : "bg-[#1B2A47] text-white";

  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return createPortal(
    <div
      className={`fixed inset-0 ${zIndexClass} flex items-center justify-center p-2 sm:p-4 bg-[#0F1A2E]/55 backdrop-blur-xs animate-fadeIn`}
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${modalId}-title`}
    >
      <div
        className={`relative bg-white rounded-2xl w-full ${sizeClass} max-h-[92vh] sm:max-h-[90vh] shadow-2xl border border-slate-200/90 flex flex-col overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera */}
        <div
          className={`px-4 sm:px-6 py-4 ${headerBg} flex items-center justify-between gap-3 shrink-0`}
        >
          <div className="flex items-center gap-3 min-w-0">
            {icon && (
              <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              <h3
                id={`${modalId}-title`}
                className="text-base sm:text-lg font-bold leading-snug truncate"
              >
                {title}
              </h3>
              {description && (
                <p className="text-xs text-white/80 leading-snug mt-0.5 line-clamp-2">
                  {description}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={requestClose}
            disabled={preventClose}
            className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/15 transition-colors disabled:opacity-40 shrink-0"
            aria-label="Cerrar ventana"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido desplazable */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5">
          {children}
        </div>

        {/* Pie fijo opcional */}
        {footer && (
          <div className="px-4 sm:px-6 py-3.5 bg-[#F8FAFC] border-t border-slate-200/80 flex flex-wrap items-center justify-end gap-2.5 shrink-0">
            {typeof footer === "function" ? footer({ requestClose }) : footer}
          </div>
        )}

        {/* Advertencia de cambios sin guardar */}
        {showUnsavedPrompt && (
          <div
            className="absolute inset-0 z-20 bg-[#0F1A2E]/60 backdrop-blur-[2px] flex items-center justify-center p-4 animate-fadeIn"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full p-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#F1F5FA] text-[#1B2A47] flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-[#1B2A47]">
                    Cambios sin guardar
                  </h4>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Tienes información ingresada que aún no se ha guardado. Si
                    cierras esta ventana, perderás los cambios realizados.
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowUnsavedPrompt(false)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-[#1B2A47] bg-[#F1F5FA] hover:bg-slate-200/70 transition-colors"
                >
                  Seguir editando
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowUnsavedPrompt(false);
                    onClose?.();
                  }}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-red-600 hover:bg-red-700 transition-colors"
                >
                  Descartar y cerrar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
