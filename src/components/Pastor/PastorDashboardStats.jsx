import React, { useState, useEffect } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../../firebase";
import { Users, HandHeart, CheckCircle, CalendarDays, BarChart3, TrendingUp } from "lucide-react";
import StatCard from "../Admin/StatCard";

export default function PastorDashboardStats() {
  const [stats, setStats] = useState([
    {
      label: "Total de miembros",
      value: "...",
      hint: "Registrados en el directorio",
      icon: Users,
      tone: "blue",
    },
    {
      label: "Peticiones pendientes",
      value: "...",
      hint: "Por contactar",
      icon: HandHeart,
      tone: "amber",
    },
    {
      label: "Peticiones respondidas",
      value: "...",
      hint: "Con seguimiento completado",
      icon: CheckCircle,
      tone: "emerald",
    },
    {
      label: "Nuevos registros",
      value: "...",
      hint: "Últimos 30 días",
      icon: CalendarDays,
      tone: "rose",
    },
  ]);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Fetch members
        const membersSnap = await getDocs(collection(db, "miembros"));
        const membersCount = membersSnap.size;

        let repCount = 0;
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        membersSnap.forEach((doc) => {
          const data = doc.data();
          if (data.fechaIngreso) {
            const joined = new Date(data.fechaIngreso);
            if (joined >= thirtyDaysAgo) {
              repCount++;
            }
          }
        });

        // Fetch requests
        const requestsSnap = await getDocs(
          collection(db, "peticiones_oracion"),
        );
        let pendingCount = 0;
        let answeredCount = 0;

        requestsSnap.forEach((doc) => {
          const data = doc.data();
          if (data.estado === "pendiente" || !data.estado) pendingCount++;
          if (data.estado === "respondida") answeredCount++;
        });

        setStats([
          {
            label: "Total de miembros",
            value: membersCount.toString(),
            hint: "Registrados en el directorio",
            icon: Users,
            tone: "blue",
          },
          {
            label: "Peticiones pendientes",
            value: pendingCount.toString(),
            hint: "Por contactar",
            icon: HandHeart,
            tone: "amber",
          },
          {
            label: "Peticiones respondidas",
            value: answeredCount.toString(),
            hint: "Con seguimiento completado",
            icon: CheckCircle,
            tone: "emerald",
          },
          {
            label: "Nuevos registros",
            value: repCount.toString(),
            hint: "Últimos 30 días",
            icon: CalendarDays,
            tone: "rose",
          },
        ]);
      } catch (err) {
        console.error("Error fetching stats:", err);
      }
    };

    fetchStats();
  }, []);

  const today = new Date().toLocaleDateString("es-CL", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-impch-blue">
            Resumen pastoral
          </p>
          <h2 className="mt-2 font-serif text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Bendiciones, Pastor
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500">
            Un panorama de la vida congregacional y de las solicitudes recibidas.
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold capitalize text-slate-600">
          <CalendarDays className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          {today}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 pt-2 md:grid-cols-2">
        <UpcomingPanel
          icon={BarChart3}
          title="Métricas semanales"
          description="Aquí podrá visualizar la asistencia a cultos y actividades de la congregación."
        />
        <UpcomingPanel
          icon={TrendingUp}
          title="Crecimiento ministerial"
          description="Integración en proceso con la base de datos de actividades y departamentos."
        />
      </div>
    </div>
  );
}

function UpcomingPanel({ icon: PanelIcon, title, description }) {
  return (
    <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/60 p-8 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
        <PanelIcon className="h-7 w-7" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-slate-800">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-500">{description}</p>
      <span className="mt-4 rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
        Próximamente
      </span>
    </div>
  );
}
