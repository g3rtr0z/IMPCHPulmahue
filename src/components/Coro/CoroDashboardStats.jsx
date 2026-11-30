import React, { useState, useEffect } from "react";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { db } from "../../firebase";
import StatCard from "../Admin/StatCard";
import {
  Users,
  ClipboardCheck,
  Calendar,
  ListMusic,
  BarChart3,
  ArrowRight,
  BookOpen,
  Clock,
  FileText,
} from "lucide-react";
import {
  DEFAULT_REHEARSAL_TIME,
  formatFullDateLabel,
  getTodayISO,
  getRehearsalDateBeforeCulto,
} from "./coroUtils";

export default function CoroDashboardStats({ onNavigate }) {
  const [coristas, setCoristas] = useState([]);
  const [ensayos, setEnsayos] = useState([]);
  const [programaciones, setProgramaciones] = useState([]);
  const [loading, setLoading] = useState(true);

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
      query(collection(db, "coro_programaciones"), orderBy("fecha", "asc")),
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

  const totalCoristas = coristas.length;
  const coristasActivos = coristas.filter((c) => c.estado !== "inactivo").length;

  const ultimoEnsayo = ensayos.length > 0 ? ensayos[0] : null;
  const todayISO = getTodayISO();
  const proximosCultos = programaciones.filter((p) => (p.fecha || "") >= todayISO);
  const proximoCulto = proximosCultos.length > 0 ? proximosCultos[0] : null;

  const himnosProximo = proximoCulto?.himnos?.length || 0;
  const alabanzasProximo = proximoCulto?.alabanzas?.length || 0;
  const totalCancionesProximo = himnosProximo + alabanzasProximo;

  const shortcuts = [
    {
      id: "coroCoristas",
      title: "Lista de Coristas",
      icon: Users,
    },
    {
      id: "coroAsistencia",
      title: "Registrar Asistencia",
      icon: ClipboardCheck,
    },
    {
      id: "coroProgramacion",
      title: "Programación de Cultos",
      icon: ListMusic,
    },
    {
      id: "coroHistorial",
      title: "Historial de Asistencia",
      icon: BarChart3,
    },
    {
      id: "coroInformeWord",
      title: "Informe Semestral Word",
      icon: FileText,
    },
  ];

  const devocionalCita =
    ultimoEnsayo?.devocionalTema ||
    ultimoEnsayo?.devocionalCita ||
    ultimoEnsayo?.devocional?.tema ||
    ultimoEnsayo?.devocional?.cita ||
    "";
  const devocionalEncargado =
    ultimoEnsayo?.devocionalEncargado || ultimoEnsayo?.devocional?.encargado || "";
  const devocionalMensaje =
    ultimoEnsayo?.devocionalObservaciones ||
    ultimoEnsayo?.devocionalMensaje ||
    ultimoEnsayo?.devocional?.observaciones ||
    ultimoEnsayo?.devocional?.mensaje ||
    "";

  return (
    <div className="space-y-6">
      {/* 1. Indicadores Generales (Colores institucionales IMPCH Pulmahue) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Coristas Activos"
          value={loading ? null : coristasActivos}
          hint={`${totalCoristas} registrados en total`}
          icon={Users}
          tone="navy"
        />
        <StatCard
          label="Última Asistencia"
          value={
            loading
              ? null
              : ultimoEnsayo
                ? `${ultimoEnsayo.porcentajeAsistencia ?? 0}%`
                : "—"
          }
          hint={
            ultimoEnsayo
              ? `${ultimoEnsayo.presentesCount || 0} de ${ultimoEnsayo.totalCoristas || 0} · ${formatFullDateLabel(ultimoEnsayo.fecha)}`
              : "Sin ensayos registrados"
          }
          icon={ClipboardCheck}
          tone="blue"
        />
        <StatCard
          label="Próximo Culto"
          value={
            loading
              ? null
              : proximoCulto
                ? proximoCulto.diaSemana || "Culto"
                : "—"
          }
          hint={
            proximoCulto
              ? formatFullDateLabel(proximoCulto.fecha)
              : "Sin culto programado"
          }
          icon={Calendar}
          tone="navy"
        />
        <StatCard
          label="Repertorio Próximo"
          value={loading ? null : totalCancionesProximo}
          hint={
            proximoCulto
              ? `${himnosProximo} himnos · ${alabanzasProximo} alabanzas`
              : "Sin canciones asignadas"
          }
          icon={ListMusic}
          tone="blue"
        />
      </div>

      {/* 2. Accesos Directos Compactos (Una sola barra limpia) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {shortcuts.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate?.(item.id)}
              className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-xs hover:border-[#2A5FA0] hover:bg-[#F1F5FA]/50 transition-all text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-[#F1F5FA] text-[#1B2A47] group-hover:bg-[#1B2A47] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-xs sm:text-sm font-semibold text-[#1B2A47] truncate">
                  {item.title}
                </span>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#2A5FA0] group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>
          );
        })}
      </div>

      {/* 3. Detalle Contextual (Sin repetir los números de las tarjetas superiores) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Repertorio detallado del próximo culto */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-[#1B2A47]">
                Canciones del Próximo Culto
              </h3>
              {proximoCulto && (
                <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#2A5FA0]" />
                  <span>
                    Ensayo previo:{" "}
                    <strong className="font-semibold text-[#1B2A47]">
                      {formatFullDateLabel(
                        proximoCulto.fechaEnsayo || getRehearsalDateBeforeCulto(proximoCulto.fecha)
                      )}{" "}
                      · {proximoCulto.horaEnsayo || DEFAULT_REHEARSAL_TIME} hrs
                    </strong>
                  </span>
                </p>
              )}
            </div>
            <ListMusic className="w-5 h-5 text-[#2A5FA0] shrink-0" />
          </div>

          {proximoCulto ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Himnos
                </p>
                {himnosProximo > 0 ? (
                  <ol className="space-y-1.5 text-xs sm:text-sm">
                    {proximoCulto.himnos.map((h, i) => (
                      <li
                        key={h.id || i}
                        className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F8FAFC] border border-slate-200/70"
                      >
                        <span className="font-bold text-[#2A5FA0]">{i + 1}.</span>
                        <span className="font-medium text-[#1B2A47] truncate">
                          {h.numero ? `N.º ${h.numero} - ` : ""}
                          {h.titulo}
                        </span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-xs text-slate-400">Sin himnos.</p>
                )}
              </div>

              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Alabanzas Especiales
                </p>
                {alabanzasProximo > 0 ? (
                  <ol className="space-y-1.5 text-xs sm:text-sm">
                    {proximoCulto.alabanzas.map((a, i) => (
                      <li
                        key={a.id || i}
                        className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F1F5FA]/60 border border-[#2A5FA0]/15"
                      >
                        <span className="font-bold text-[#2A5FA0]">{i + 1}.</span>
                        <span className="font-medium text-[#1B2A47] truncate">{a.titulo}</span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-xs text-slate-400">Sin alabanzas especiales.</p>
                )}
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-6 text-center">
              No hay programación activa para el próximo jueves o domingo.
            </p>
          )}
        </div>

        {/* Palabra Devocional y Notas del Último Ensayo (sin repetir los contadores de asistencia) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-[#1B2A47]">
                Palabra Devocional del Último Ensayo
              </h3>
              {ultimoEnsayo && (
                <p className="text-xs text-slate-500 mt-0.5">
                  {formatFullDateLabel(ultimoEnsayo.fecha)} ·{" "}
                  {ultimoEnsayo.hora || DEFAULT_REHEARSAL_TIME} hrs
                </p>
              )}
            </div>
            <BookOpen className="w-5 h-5 text-[#2A5FA0] shrink-0" />
          </div>

          {ultimoEnsayo ? (
            <div className="space-y-3">
              {devocionalCita || devocionalEncargado || devocionalMensaje ? (
                <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200/80 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#1B2A47]">
                      {devocionalCita || "Pasaje bíblico"}
                    </span>
                    {devocionalEncargado && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F1F5FA] text-xs font-semibold text-[#2A5FA0]">
                        {devocionalEncargado}
                      </span>
                    )}
                  </div>
                  {devocionalMensaje && (
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {devocionalMensaje}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-400 py-3">
                  No se registró cita devocional en este ensayo.
                </p>
              )}

              {ultimoEnsayo.observaciones && (
                <p className="text-xs text-slate-600 px-1">
                  <strong className="font-semibold text-[#1B2A47]">Observaciones: </strong>
                  {ultimoEnsayo.observaciones}
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-6 text-center">
              Todavía no se han registrado ensayos.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
