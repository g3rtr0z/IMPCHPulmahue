import React, { useState } from "react";
import { Shield, ChevronDown } from "lucide-react";
import { useRoleInfo } from "../../hooks/useRoleInfo";

/**
 * Shows the current user's role badge in the topbar.
 * Clicking it opens a small popover with the list of active permissions.
 */
export default function RoleBadge({ roleId }) {
    const { roleName, permissions, loading } = useRoleInfo(roleId);
    const [open, setOpen] = useState(false);

    if (loading) return null;

    return (
        <div className="relative">
            <button
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
            >
                <Shield className="h-4 w-4 text-slate-400" aria-hidden="true" />
                {roleName}
                <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
            </button>

            {open && (
                <>
                    {/* Backdrop */}
                    <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />

                    {/* Dropdown */}
                    <div className="absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
                        <div className="border-b border-slate-100 px-4 py-3">
                            <p className="mb-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">Rol asignado</p>
                            <p className="text-sm font-semibold text-slate-900">{roleName}</p>
                        </div>
                        <div className="px-4 py-3">
                            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">Permisos activos</p>
                            {permissions.length > 0 ? (
                                <ul className="space-y-1.5">
                                    {permissions.map((perm) => (
                                        <li key={perm} className="flex items-center gap-2 text-xs font-medium text-slate-700">
                                            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                                            {perm}
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-xs italic text-slate-500">Sin permisos especiales</p>
                            )}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
