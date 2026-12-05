import React from "react";
import { AlertTriangle, Trash2, CheckCircle2, Loader2 } from "lucide-react";
import Modal from "./Modal";

/**
 * Ventana de confirmación reutilizable para acciones destructivas o importantes.
 *
 * Props:
 * - isOpen: boolean
 * - onClose: () => void
 * - onConfirm: () => void | Promise<void>
 * - title: string
 * - message: string | ReactNode
 * - confirmLabel?: string
 * - cancelLabel?: string
 * - variant?: 'danger' | 'primary' | 'warning'
 * - loading?: boolean
 */
export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title = "Confirmar acción",
  message = "¿Estás seguro de que deseas continuar?",
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  variant = "danger",
  loading = false,
}) {
  const isDanger = variant === "danger";
  const isWarning = variant === "warning";

  const icon = isDanger ? (
    <Trash2 className="w-4 h-4 text-white" />
  ) : isWarning ? (
    <AlertTriangle className="w-4 h-4 text-white" />
  ) : (
    <CheckCircle2 className="w-4 h-4 text-white" />
  );

  const confirmBtnClass = isDanger
    ? "bg-red-600 hover:bg-red-700 text-white"
    : "bg-[#1B2A47] hover:bg-[#2A5FA0] text-white";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      icon={icon}
      size="sm"
      zIndexClass="z-[180]"
      preventClose={loading}
      headerVariant={isDanger ? "danger" : "institutional"}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold shadow-xs transition-colors disabled:opacity-60 ${confirmBtnClass}`}
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{loading ? "Procesando..." : confirmLabel}</span>
          </button>
        </>
      }
    >
      <div className="flex items-start gap-3.5 py-1">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
            isDanger
              ? "bg-red-50 text-red-600 border border-red-100"
              : "bg-[#F1F5FA] text-[#1B2A47] border border-slate-200/80"
          }`}
        >
          {isDanger ? (
            <AlertTriangle className="w-5 h-5" />
          ) : (
            <CheckCircle2 className="w-5 h-5" />
          )}
        </div>
        <div className="text-sm text-slate-700 leading-relaxed">{message}</div>
      </div>
    </Modal>
  );
}

