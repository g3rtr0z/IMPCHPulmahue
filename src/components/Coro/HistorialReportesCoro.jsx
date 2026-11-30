import React, { useState, useEffect, useMemo } from "react";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { db } from "../../firebase";
import {
  BarChart3,
  Calendar,
  Users,
  ClipboardCheck,
  ListMusic,
  BookOpen,
  Music,
  ChevronDown,
  ChevronUp,
  RotateCcw,
} from "lucide-react";
import {
  DEFAULT_REHEARSAL_TIME,
  formatFullDateLabel,
} from "./coroUtils";

export default function HistorialReportesCoro() {
  const [coristas, setCoristas] = useState([]);
  const [ensayos, setEnsayos] = useState([]);
  const [programaciones, setProgramaciones] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filtros por rango de fechas y por integrante
  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");
  const [selectedCoristaId, setSelectedCoristaId] = useState("todos");
  const [activeSubTab, setActiveSubTab] = useState("individual"); // 'individual' | 'ensayos' | 'cultos'
  const [expandedEnsayoId, setExpandedEnsayoId] = useState(null);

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
      query(collection(db, "coro_programaciones"), orderBy("fecha", "desc")),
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

  // Filtrado por fechas para ensayos
  const filteredEnsayos = useMemo(() => {
    return ensayos.filter((e) => {
      const f = e.fecha || "";
      if (fechaDesde && f < fechaDesde) return false;
      if (fechaHasta && f > fechaHasta) return false;
      if (selectedCoristaId !== "todos") {
        const hasMember = (e.registros || []).some((r) => r.coristaId === selectedCoristaId);
        if (!hasMember) return false;
      }
      return true;
    });
  }, [ensayos, fechaDesde, fechaHasta, selectedCoristaId]);

  // Filtrado por fechas para programaciones de cultos
  const filteredProgramaciones = useMemo(() => {
    return programaciones.filter((p) => {
      const f = p.fecha || "";
      if (fechaDesde && f < fechaDesde) return false;
      if (fechaHasta && f > fechaHasta) return false;
      return true;
    });
  }, [programaciones, fechaDesde, fechaHasta]);

  // Cálculo de asistencia individual (incluye coristas actuales y coristas históricos en los ensayos filtrados)
  const individualStats = useMemo(() => {
    const map = new Map();

    coristas.forEach((c) => {
      map.set(c.id, {
        coristaId: c.id,
        nombre: c.nombre,
        estado: c.estado === "inactivo" ? "inactivo" : "activo",
        convocados: 0,
        asistidos: 0,
      });
    });

    // Recorremos los ensayos dentro del rango de fechas
    const dateFilteredEnsayos = ensayos.filter((e) => {
      const f = e.fecha || "";
      if (fechaDesde && f < fechaDesde) return false;
      if (fechaHasta && f > fechaHasta) return false;
      return true;
    });

    dateFilteredEnsayos.forEach((e) => {
      (e.registros || []).forEach((reg) => {
        if (!reg.coristaId) return;
        if (!map.has(reg.coristaId)) {
          map.set(reg.coristaId, {
            coristaId: reg.coristaId,
            nombre: reg.nombre || "Corista histórico",
            estado: "inactivo",
            convocados: 0,
            asistidos: 0,
          });
        }
        const entry = map.get(reg.coristaId);
        entry.convocados += 1;
        if (reg.presente) entry.asistidos += 1;
      });
    });

    let list = Array.from(map.values()).map((item) => ({
      ...item,
      porcentaje:
        item.convocados > 0 ? Math.round((item.asistidos / item.convocados) * 100) : 0,
    }));

    if (selectedCoristaId !== "todos") {
      list = list.filter((item) => item.coristaId === selectedCoristaId);
    }

    return list.sort((a, b) => b.porcentaje - a.porcentaje || a.nombre.localeCompare(b.nombre));
  }, [coristas, ensayos, fechaDesde, fechaHasta, selectedCoristaId]);

  // Repertorio interpretado (Himnos y Alabanzas en las programaciones filtradas)
  const repertorioStats = useMemo(() => {
    const himnosMap = new Map();
    const alabanzasMap = new Map();

    filteredProgramaciones.forEach((prog) => {
      (prog.himnos || []).forEach((h) => {
        const label = `${h.numero ? `Himno N.º ${h.numero} - ` : ""}${h.titulo}`.trim();
        if (!label) return;
        const prev = himnosMap.get(label) || { label, count: 0, ultimaFecha: prog.fecha };
        prev.count += 1;
        if ((prog.fecha || "") > (prev.ultimaFecha || "")) prev.ultimaFecha = prog.fecha;
        himnosMap.set(label, prev);
      });

      (prog.alabanzas || []).forEach((a) => {
        const label = (a.titulo || "").trim();
        if (!label) return;
        const prev = alabanzasMap.get(label) || { label, count: 0, ultimaFecha: prog.fecha };
        prev.count += 1;
        if ((prog.fecha || "") > (prev.ultimaFecha || "")) prev.ultimaFecha = prog.fecha;
        alabanzasMap.set(label, prev);
      });
    });

    return {
      himnos: Array.from(himnosMap.values()).sort((a, b) => b.count - a.count),
      alabanzas: Array.from(alabanzasMap.values()).sort((a, b) => b.count - a.count),
    };
  }, [filteredProgramaciones]);

  const handleClearFilters = () => {
    setFechaDesde("");
    setFechaHasta("");
    setSelectedCoristaId("todos");
  };

  return (
    <div className="space-y-6">
      {/* Cabecera y Filtros */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div>
            <h2 className="text-2xl font-bold text-[#1B2A47] flex items-center gap-2.5">
              <BarChart3 className="w-6 h-6 text-[#2A5FA0]" />
              <span>Historial y Reportes</span>
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Consulte el rendimiento de asistencia individual, registro histórico de ensayos y
              programaciones de cultos anteriores.
            </p>
          </div>

          {(fechaDesde || fechaHasta || selectedCoristaId !== "todos") && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F1F5FA] text-[#1B2A47] hover:bg-[#1B2A47] hover:text-white text-xs font-semibold transition-colors shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Limpiar filtros</span>
            </button>
          )}
        </div>

        {/* Barra de Filtros por Fechas e Integrante */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
              Desde Fecha
            </label>
            <input
              type="date"
              value={fechaDesde}
              onChange={(e) => setFechaDesde(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
              Hasta Fecha
            </label>
            <input
              type="date"
              value={fechaHasta}
              onChange={(e) => setFechaHasta(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
              Filtrar por Integrante
            </label>
            <select
              value={selectedCoristaId}
              onChange={(e) => setSelectedCoristaId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] font-medium focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
            >
              <option value="todos">Todos los coristas</option>
              {coristas.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre} {c.estado === "inactivo" ? "(Inactivo)" : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Sub-pestañas de Reporte */}
        <div className="mt-6 flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
          <button
            type="button"
            onClick={() => setActiveSubTab("individual")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
              activeSubTab === "individual"
                ? "bg-[#1B2A47] text-white"
                : "bg-[#F8FAFC] text-slate-600 hover:text-[#1B2A47]"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Asistencia por Corista ({individualStats.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("ensayos")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
              activeSubTab === "ensayos"
                ? "bg-[#1B2A47] text-white"
                : "bg-[#F8FAFC] text-slate-600 hover:text-[#1B2A47]"
            }`}
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>Asistencias por Fecha ({filteredEnsayos.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("cultos")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
              activeSubTab === "cultos"
                ? "bg-[#1B2A47] text-white"
                : "bg-[#F8FAFC] text-slate-600 hover:text-[#1B2A47]"
            }`}
          >
            <ListMusic className="w-4 h-4" />
            <span>Cultos y Repertorio ({filteredProgramaciones.length})</span>
          </button>
        </div>

        {/* Contenido según Sub-pestaña */}
        <div className="mt-6">
          {loading ? (
            <div className="flex justify-center py-14">
              <div className="w-8 h-8 border-[3px] border-slate-200 border-t-[#1B2A47] rounded-full animate-spin" />
            </div>
          ) : activeSubTab === "individual" ? (
            /* 1. Reporte de Asistencia Individual */
            individualStats.length === 0 ? (
              <p className="text-sm text-slate-500 py-10 text-center">
                No hay registros de coristas para mostrar con los filtros seleccionados.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="min-w-full divide-y divide-slate-200">
                  <thead className="bg-[#F8FAFC]">
                    <tr>
                      <th className="py-3.5 pl-4 pr-3 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500 sm:pl-6">
                        Corista
                      </th>
                      <th className="px-3 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Estado
                      </th>
                      <th className="px-3 py-3.5 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Ensayos Asistidos
                      </th>
                      <th className="py-3.5 pl-3 pr-4 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500 sm:pr-6">
                        % Asistencia Individual
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {individualStats.map((item) => (
                      <tr key={item.coristaId} className="hover:bg-slate-50/70">
                        <td className="py-3.5 pl-4 pr-3 sm:pl-6 text-sm font-semibold text-[#1B2A47]">
                          {item.nombre}
                        </td>
                        <td className="px-3 py-3.5 text-xs">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-semibold ${
                              item.estado === "activo"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {item.estado === "activo" ? "Activo" : "Inactivo"}
                          </span>
                        </td>
                        <td className="px-3 py-3.5 text-center text-sm font-semibold text-slate-700 tabular-nums">
                          {item.asistidos} / {item.convocados}
                        </td>
                        <td className="py-3.5 pl-3 pr-4 sm:pr-6">
                          <div className="flex items-center gap-3 max-w-xs">
                            <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#2A5FA0] rounded-full"
                                style={{ width: `${Math.min(100, item.porcentaje)}%` }}
                              />
                            </div>
                            <span className="text-xs font-bold text-[#1B2A47] w-10 text-right tabular-nums">
                              {item.porcentaje}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : activeSubTab === "ensayos" ? (
            /* 2. Historial de Asistencias por Fecha */
            filteredEnsayos.length === 0 ? (
              <p className="text-sm text-slate-500 py-10 text-center">
                No se encontraron ensayos en el rango de fechas seleccionado.
              </p>
            ) : (
              <div className="space-y-3">
                {filteredEnsayos.map((ensayo) => {
                  const isExpanded = expandedEnsayoId === ensayo.id;
                  const registros = ensayo.registros || [];
                  const memberRecord =
                    selectedCoristaId !== "todos"
                      ? registros.find((r) => r.coristaId === selectedCoristaId)
                      : null;

                  return (
                    <div
                      key={ensayo.id}
                      className="rounded-xl border border-slate-200 bg-white overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedEnsayoId(isExpanded ? null : ensayo.id)
                        }
                        className="w-full p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left hover:bg-[#F8FAFC] transition-colors"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-[#2A5FA0]" />
                            <span className="font-bold text-base text-[#1B2A47]">
                              Ensayo — {formatFullDateLabel(ensayo.fecha)} ·{" "}
                              {ensayo.hora || DEFAULT_REHEARSAL_TIME} hrs
                            </span>
                          </div>
                          {(ensayo.devocionalCita ||
                            ensayo.devocional?.cita ||
                            ensayo.devocionalEncargado ||
                            ensayo.devocional?.encargado) && (
                            <p className="text-xs text-[#2A5FA0] font-semibold mt-1 flex items-center gap-1.5">
                              <BookOpen className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                Palabra Devocional:{" "}
                                {ensayo.devocionalCita || ensayo.devocional?.cita || "Registrada"}
                                {ensayo.devocionalEncargado || ensayo.devocional?.encargado
                                  ? ` · Por ${ensayo.devocionalEncargado || ensayo.devocional?.encargado}`
                                  : ""}
                              </span>
                            </p>
                          )}
                          {ensayo.observaciones && (
                            <p className="text-xs text-slate-500 mt-0.5">
                              {ensayo.observaciones}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          {memberRecord && (
                            <span
                              className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                                memberRecord.presente
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {memberRecord.nombre}:{" "}
                              {memberRecord.presente ? "Presente" : "Ausente"}
                            </span>
                          )}
                          <span className="text-xs font-semibold text-slate-600">
                            Presentes:{" "}
                            <strong className="text-[#1B2A47]">
                              {ensayo.presentesCount || 0}/{ensayo.totalCoristas || 0}
                            </strong>
                          </span>
                          <span className="px-3 py-1 rounded-lg bg-[#F1F5FA] text-xs font-bold text-[#2A5FA0]">
                            {ensayo.porcentajeAsistencia ?? 0}%
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="p-4 sm:p-5 bg-[#F8FAFC] border-t border-slate-200 space-y-4">
                          {(ensayo.devocionalCita ||
                            ensayo.devocional?.cita ||
                            ensayo.devocionalEncargado ||
                            ensayo.devocional?.encargado ||
                            ensayo.devocionalMensaje ||
                            ensayo.devocional?.mensaje) && (
                            <div className="p-3.5 rounded-xl bg-white border border-slate-200/90 space-y-1 text-xs">
                              <p className="text-[10px] font-bold uppercase tracking-wider text-[#2A5FA0]">
                                Palabra Devocional del Ensayo
                              </p>
                              <p className="font-semibold text-[#1B2A47]">
                                {ensayo.devocionalCita || ensayo.devocional?.cita || "Pasaje bíblico"}
                                {ensayo.devocionalEncargado || ensayo.devocional?.encargado
                                  ? ` — Entregada por: ${ensayo.devocionalEncargado || ensayo.devocional?.encargado}`
                                  : ""}
                              </p>
                              {(ensayo.devocionalMensaje || ensayo.devocional?.mensaje) && (
                                <p className="text-slate-600 leading-relaxed pt-0.5">
                                  {ensayo.devocionalMensaje || ensayo.devocional?.mensaje}
                                </p>
                              )}
                            </div>
                          )}

                          <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                              Detalle de asistencia del ensayo
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                              {registros.map((r) => (
                                <div
                                  key={r.coristaId}
                                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-white border border-slate-200/80 text-xs"
                                >
                                  <span className="font-medium text-[#1B2A47] truncate">
                                    {r.nombre}
                                  </span>
                                  <span
                                    className={`font-semibold ${
                                      r.presente ? "text-emerald-700" : "text-slate-400"
                                    }`}
                                  >
                                    {r.presente ? "Presente" : "Ausente"}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            /* 3. Historial de Programaciones, Himnos y Alabanzas Interpretadas */
            <div className="space-y-8">
              {/* Resumen de Himnos y Alabanzas Interpretadas */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-[#1B2A47] flex items-center gap-2 mb-4">
                    <BookOpen className="w-4 h-4 text-[#2A5FA0]" />
                    <span>Himnos Interpretados ({repertorioStats.himnos.length})</span>
                  </h3>
                  {repertorioStats.himnos.length === 0 ? (
                    <p className="text-xs text-slate-500">Sin himnos en este período.</p>
                  ) : (
                    <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {repertorioStats.himnos.map((h) => (
                        <li
                          key={h.label}
                          className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white border border-slate-200/80 text-xs"
                        >
                          <span className="font-semibold text-[#1B2A47] truncate">{h.label}</span>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#F1F5FA] text-[#2A5FA0] font-bold shrink-0">
                            {h.count} {h.count === 1 ? "vez" : "veces"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-[#2A5FA0] flex items-center gap-2 mb-4">
                    <Music className="w-4 h-4 text-[#2A5FA0]" />
                    <span>
                      Alabanzas Especiales Interpretadas ({repertorioStats.alabanzas.length})
                    </span>
                  </h3>
                  {repertorioStats.alabanzas.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Sin alabanzas especiales en este período.
                    </p>
                  ) : (
                    <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {repertorioStats.alabanzas.map((a) => (
                        <li
                          key={a.label}
                          className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white border border-slate-200/80 text-xs"
                        >
                          <span className="font-semibold text-[#1B2A47] truncate">{a.label}</span>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#F1F5FA] text-[#2A5FA0] font-bold shrink-0">
                            {a.count} {a.count === 1 ? "vez" : "veces"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {/* Lista Histórica de Programaciones de Cultos */}
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Detalle de Programaciones por Fecha ({filteredProgramaciones.length})
                </h3>
                {filteredProgramaciones.length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 text-center">
                    No hay programaciones de cultos registradas en este período.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredProgramaciones.map((prog) => (
                      <div
                        key={prog.id}
                        className="p-5 rounded-2xl border border-slate-200 bg-white space-y-3"
                      >
                        <div className="pb-2.5 border-b border-slate-100">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#2A5FA0]">
                            {prog.tipoCulto || "Culto general"}
                          </span>
                          <h4 className="font-bold text-base text-[#1B2A47]">
                            {formatFullDateLabel(prog.fecha)}
                          </h4>
                        </div>

                        <div className="text-xs space-y-2">
                          <div>
                            <strong className="text-[#1B2A47] uppercase">Himnos: </strong>
                            {prog.himnos && prog.himnos.length > 0 ? (
                              <span className="text-slate-600">
                                {prog.himnos
                                  .map(
                                    (h, i) =>
                                      `${i + 1}. ${h.numero ? `N.º ${h.numero} ` : ""}${h.titulo}`
                                  )
                                  .join(" · ")}
                              </span>
                            ) : (
                              <span className="text-slate-400">Ninguno</span>
                            )}
                          </div>

                          <div>
                            <strong className="text-[#2A5FA0] uppercase">
                              Alabanzas Especiales:{" "}
                            </strong>
                            {prog.alabanzas && prog.alabanzas.length > 0 ? (
                              <span className="text-slate-600">
                                {prog.alabanzas.map((a, i) => `${i + 1}. ${a.titulo}`).join(" · ")}
                              </span>
                            ) : (
                              <span className="text-slate-400">Ninguna</span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

