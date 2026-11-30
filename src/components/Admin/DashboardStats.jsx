import React, { useEffect, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../../firebase";
import { Users, UserCog, ShieldCheck, UserCheck } from "lucide-react";
import StatCard from "./StatCard";

export default function DashboardStats() {
  const [counts, setCounts] = useState({
    miembros: null,
    miembrosActivos: null,
    usuarios: null,
    roles: null,
  });

  useEffect(() => {
    // Real-time listener for miembros
    const unsubMiembros = onSnapshot(collection(db, "miembros"), (snap) => {
      const all = snap.docs.map((d) => d.data());
      setCounts((prev) => ({
        ...prev,
        miembros: snap.size,
        miembrosActivos: all.filter((m) => m.estado === "activo").length,
      }));
    });

    // Real-time listener for users (portal access)
    const unsubUsers = onSnapshot(collection(db, "users"), (snap) => {
      setCounts((prev) => ({ ...prev, usuarios: snap.size }));
    });

    // Real-time listener for roles
    const unsubRoles = onSnapshot(collection(db, "roles"), (snap) => {
      setCounts((prev) => ({ ...prev, roles: snap.size }));
    });

    return () => {
      unsubMiembros();
      unsubUsers();
      unsubRoles();
    };
  }, []);

  const stats = [
    {
      label: "Total miembros",
      value: counts.miembros,
      hint: `${counts.miembrosActivos ?? "—"} activos`,
      icon: Users,
      tone: "blue",
    },
    {
      label: "Miembros activos",
      value: counts.miembrosActivos,
      hint: "En comunión activa",
      icon: UserCheck,
      tone: "emerald",
    },
    {
      label: "Usuarios del portal",
      value: counts.usuarios,
      hint: "Con acceso al sistema",
      icon: UserCog,
      tone: "amber",
    },
    {
      label: "Roles configurados",
      value: counts.roles,
      hint: "Niveles de acceso",
      icon: ShieldCheck,
      tone: "violet",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Encabezado de sección */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-impch-blue">
            Resumen general
          </p>
          <h2 className="mt-2 font-serif text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Panel de Administración
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500">
            Estado actual de la congregación y del portal. Las métricas se actualizan en tiempo real.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 self-start rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 sm:self-auto">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" aria-hidden="true" />
          En vivo
        </span>
      </div>

      {/* Métricas */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => (
          <StatCard key={item.label} {...item} />
        ))}
      </div>

      <MembersPreview />
    </div>
  );
}

function MembersPreview() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "miembros"), (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (a.nombre || "").localeCompare(b.nombre || ""))
        .slice(0, 5);
      setMembers(list);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-2 border-b border-slate-200 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Últimos miembros registrados</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Actualizado en tiempo real desde el Portal Pastor
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" aria-hidden="true" />
          En vivo
        </span>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-slate-200 border-t-primary" />
        </div>
      ) : members.length === 0 ? (
        <div className="px-6 py-12 text-center text-sm text-slate-500">
          Aún no hay miembros registrados. El Pastor puede agregarlos desde su portal.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="py-3 pl-6 pr-3 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
                  Nombre
                </th>
                <th className="px-3 py-3 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
                  Ministerio
                </th>
                <th className="px-3 py-3 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
                  Estado
                </th>
                <th className="px-3 py-3 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
                  Ingreso
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {members.map((m) => (
                <tr key={m.id} className="transition-colors hover:bg-slate-50/60">
                  <td className="py-3.5 pl-6 pr-3 text-sm font-semibold text-slate-900">
                    {m.nombre || "—"}
                    {m.email && <p className="text-xs font-normal text-slate-500">{m.email}</p>}
                  </td>
                  <td className="px-3 py-3.5 text-sm text-slate-600">{m.ministerio || "—"}</td>
                  <td className="px-3 py-3.5">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold ${
                        m.estado === "activo"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          m.estado === "activo" ? "bg-emerald-500" : "bg-slate-400"
                        }`}
                      />
                      {m.estado === "activo" ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3.5 text-sm text-slate-500">
                    {m.fechaIngreso
                      ? new Date(m.fechaIngreso + "T12:00:00").toLocaleDateString("es-CL")
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
