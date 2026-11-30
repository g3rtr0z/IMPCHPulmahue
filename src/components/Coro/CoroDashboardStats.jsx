import React, { useState, useEffect } from "react";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { db } from "../../firebase";
import StatCard from "../Admin/StatCard";
import {
  Users,
  UserCheck,
  ClipboardCheck,
  Calendar,
  ListMusic,
  BarChart3,
  ArrowRight,
  Music,
  CheckCircle2,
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
      description: "Registrar, editar o actualizar el estado de los integrantes del coro.",
      icon: Users,
    },
    {
      id: "coroAsistencia",
      title: "Registrar Asistencia",
      description: "Pasar lista rápidamente en el ensayo del coro instrumental.",
      icon: ClipboardCheck,
    },
    {
      id: "coroProgramacion",
      title: "Programación de Cultos",
      description: "Organizar himnos y alabanzas especiales para jueves y domingo.",
      icon: ListMusic,
    },
    {
      id: "coroHistorial",
      title: "Historial de Asistencia",
      description: "Consultar porcentajes individuales, ensayos y cultos anteriores.",
      icon: BarChart3,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Encabezado del Panel */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F1F5FA] text-xs font-semibold text-[#2A5FA0]">
            <Music className="w-3.5 h-3.5" />
            <span>Coro Instrumental · IMPCH Pulmahue</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#1B2A47]">
            Panel del Jefe de Coro Instrumental
          </h2>
          <p className="text-sm text-slate-600 max-w-2xl">
            Gestione los integrantes del coro, registre la asistencia a los ensayos y organice los
            himnos y alabanzas especiales para los cultos generales.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate?.("coroAsistencia")}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors"
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>Pasar Asistencia</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate?.("coroProgramacion")}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#F1F5FA] hover:bg-[#1B2A47] text-[#1B2A47] hover:text-white border border-[#2A5FA0]/20 text-xs sm:text-sm font-semibold transition-colors"
          >
            <ListMusic className="w-4 h-4" />
            <span>Programar Culto</span>
          </button>
        </div>
      </div>

      {/* Indicadores Generales (5 métricas requeridas) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          label="Total Coristas"
          value={loading ? null : totalCoristas}
          hint="Integrantes registrados"
          icon={Users}
          tone="blue"
        />
        <StatCard
          label="Coristas Activos"
          value={loading ? null : coristasActivos}
          hint={`${totalCoristas - coristasActivos} inactivos`}
          icon={UserCheck}
          tone="emerald"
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
              ? `${ultimoEnsayo.presentesCount || 0}/${ultimoEnsayo.totalCoristas || 0} · ${formatFullDateLabel(ultimoEnsayo.fecha)}`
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
          tone="amber"
        />
        <StatCard
          label="Repertorio Próximo"
          value={loading ? null : totalCancionesProximo}
          hint={
            proximoCulto
              ? `${himnosProximo} himnos · ${alabanzasProximo} alabanzas`
              : "Programar jueves o domingo"
          }
          icon={ListMusic}
          tone="violet"
        />
      </div>

      {/* Accesos Directos */}
      <div>
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-4">
          Accesos Directos
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {shortcuts.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate?.(item.id)}
                className="group text-left rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md hover:border-[#2A5FA0]/50 hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="w-11 h-11 rounded-xl bg-[#F1F5FA] text-[#1B2A47] group-hover:bg-[#1B2A47] group-hover:text-white flex items-center justify-center transition-colors">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-base text-[#1B2A47] group-hover:text-[#2A5FA0] transition-colors">
                      {item.title}
                    </h4>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2A5FA0]">
                  <span>Abrir módulo</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Resumen Rápido: Próximo Culto y Último Ensayo */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Tarjeta Próximo Culto */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#2A5FA0]">
                  Próxima Participación
                </span>
                <h3 className="text-lg font-bold text-[#1B2A47]">
                  {proximoCulto
                    ? `${proximoCulto.tipoCulto || "Culto General"} — ${formatFullDateLabel(proximoCulto.fecha)}`
                    : "Próximo Culto General"}
                </h3>
                {proximoCulto && (
                  <p className="text-xs text-slate-500 mt-0.5">
                    Ensayo previo:{" "}
                    <strong className="font-semibold text-[#1B2A47]">
                      {formatFullDateLabel(
                        proximoCulto.fechaEnsayo || getRehearsalDateBeforeCulto(proximoCulto.fecha)
                      )}{" "}
                      · {proximoCulto.horaEnsayo || DEFAULT_REHEARSAL_TIME} hrs
                    </strong>
                  </p>
                )}
              </div>
              <ListMusic className="w-5 h-5 text-[#2A5FA0] shrink-0" />
            </div>

            {proximoCulto ? (
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Himnos ({himnosProximo})
                  </p>
                  {himnosProximo > 0 ? (
                    <ol className="space-y-1.5 text-sm text-slate-700">
                      {proximoCulto.himnos.map((h, i) => (
                        <li
                          key={h.id || i}
                          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F8FAFC] border border-slate-200/70"
                        >
                          <span className="w-5 h-5 rounded-full bg-[#1B2A47] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                            {i + 1}
                          </span>
                          <span className="font-medium text-[#1B2A47]">
                            {h.numero ? `Himno N.º ${h.numero} - ` : ""}
                            {h.titulo}
                          </span>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="text-xs text-slate-400">Sin himnos registrados.</p>
                  )}
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Alabanzas Especiales ({alabanzasProximo})
                  </p>
                  {alabanzasProximo > 0 ? (
                    <ol className="space-y-1.5 text-sm text-slate-700">
                      {proximoCulto.alabanzas.map((a, i) => (
                        <li
                          key={a.id || i}
                          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F1F5FA]/60 border border-[#2A5FA0]/15"
                        >
                          <span className="w-5 h-5 rounded-full bg-[#2A5FA0] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                            {i + 1}
                          </span>
                          <span className="font-medium text-[#1B2A47]">{a.titulo}</span>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="text-xs text-slate-400">Sin alabanzas especiales registradas.</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="py-8 text-center">
                <p className="text-sm text-slate-500 mb-3">
                  Aún no hay una programación registrada para los próximos cultos de jueves o
                  domingo.
                </p>
              </div>
            )}
          </div>

          <div className="pt-4 mt-5 border-t border-slate-100 flex justify-end">
            <button
              type="button"
              onClick={() => onNavigate?.("coroProgramacion")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2A5FA0] hover:text-[#1B2A47]"
            >
              <span>Ir a Programación de Cultos</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Tarjeta Última Asistencia */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#2A5FA0]">
                  Control de Ensayos
                </span>
                <h3 className="text-lg font-bold text-[#1B2A47]">
                  {ultimoEnsayo
                    ? `Ensayo — ${formatFullDateLabel(ultimoEnsayo.fecha)} · ${ultimoEnsayo.hora || DEFAULT_REHEARSAL_TIME} hrs`
                    : "Último Ensayo Registrado"}
                </h3>
              </div>
              <CheckCircle2 className="w-5 h-5 text-[#2A5FA0] shrink-0" />
            </div>

            {ultimoEnsayo ? (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-center">
                    <p className="text-xl font-bold text-[#1B2A47]">
                      {ultimoEnsayo.totalCoristas || 0}
                    </p>
                    <p className="text-[11px] font-medium text-slate-500 mt-0.5">Convocados</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F1F5FA] border border-[#2A5FA0]/20 text-center">
                    <p className="text-xl font-bold text-[#2A5FA0]">
                      {ultimoEnsayo.presentesCount || 0}
                    </p>
                    <p className="text-[11px] font-medium text-slate-600 mt-0.5">Presentes</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-center">
                    <p className="text-xl font-bold text-slate-700">
                      {ultimoEnsayo.ausentesCount || 0}
                    </p>
                    <p className="text-[11px] font-medium text-slate-500 mt-0.5">Ausentes</p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-600">Porcentaje de asistencia</span>
                    <span className="text-[#1B2A47]">{ultimoEnsayo.porcentajeAsistencia ?? 0}%</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#2A5FA0] rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, ultimoEnsayo.porcentajeAsistencia || 0)}%` }}
                    />
                  </div>
                </div>

                {(ultimoEnsayo.devocionalCita ||
                  ultimoEnsayo.devocional?.cita ||
                  ultimoEnsayo.devocionalEncargado ||
                  ultimoEnsayo.devocional?.encargado) && (
                  <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-xs space-y-1">
                    <p className="font-bold uppercase tracking-wider text-[#2A5FA0] text-[10px]">
                      Palabra Devocional del Ensayo
                    </p>
                    <p className="font-semibold text-[#1B2A47]">
                      {ultimoEnsayo.devocionalCita || ultimoEnsayo.devocional?.cita || "Devocional"}
                      {ultimoEnsayo.devocionalEncargado || ultimoEnsayo.devocional?.encargado
                        ? ` — ${ultimoEnsayo.devocionalEncargado || ultimoEnsayo.devocional?.encargado}`
                        : ""}
                    </p>
                    {(ultimoEnsayo.devocionalMensaje || ultimoEnsayo.devocional?.mensaje) && (
                      <p className="text-slate-600 line-clamp-2">
                        {ultimoEnsayo.devocionalMensaje || ultimoEnsayo.devocional?.mensaje}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="py-8 text-center">
                <p className="text-sm text-slate-500 mb-3">
                  Todavía no se han registrado asistencias de ensayos.
                </p>
              </div>
            )}
          </div>

          <div className="pt-4 mt-5 border-t border-slate-100 flex justify-between items-center">
            <button
              type="button"
              onClick={() => onNavigate?.("coroHistorial")}
              className="text-xs font-semibold text-slate-500 hover:text-[#1B2A47]"
            >
              Ver historial completo
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.("coroAsistencia")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2A5FA0] hover:text-[#1B2A47]"
            >
              <span>Registrar o editar asistencia</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

