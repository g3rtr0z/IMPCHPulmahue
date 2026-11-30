const TONES = {
  blue: {
    icon: "text-[#2A5FA0]",
    iconBg: "bg-[#F1F5FA]",
    bar: "bg-[#2A5FA0]",
  },
  navy: {
    icon: "text-[#1B2A47]",
    iconBg: "bg-[#F1F5FA]",
    bar: "bg-[#1B2A47]",
  },
  emerald: {
    icon: "text-[#2A5FA0]",
    iconBg: "bg-[#F1F5FA]",
    bar: "bg-[#2A5FA0]",
  },
  amber: {
    icon: "text-[#1B2A47]",
    iconBg: "bg-[#F1F5FA]",
    bar: "bg-[#1B2A47]",
  },
  violet: {
    icon: "text-[#2A5FA0]",
    iconBg: "bg-[#F1F5FA]",
    bar: "bg-[#2A5FA0]",
  },
  rose: {
    icon: "text-[#1B2A47]",
    iconBg: "bg-[#F1F5FA]",
    bar: "bg-[#1B2A47]",
  },
};

/**
 * Tarjeta de métrica única para todos los paneles internos.
 * Mantiene el mismo peso visual en Admin y Pastor.
 */
export default function StatCard({ label, value, hint, icon: Icon, tone = "blue" }) {
  const t = TONES[tone] || TONES.blue;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow duration-300 hover:shadow-md">
      <span className={`absolute inset-y-0 left-0 w-1 ${t.bar}`} aria-hidden="true" />
      <div className="flex items-start justify-between gap-4 pl-2">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
            {label}
          </p>
          <p className="mt-3 text-3xl font-bold leading-none tabular-nums text-slate-900">
            {value === null || value === undefined ? (
              <span className="inline-block h-8 w-12 animate-pulse rounded bg-slate-100" />
            ) : (
              value
            )}
          </p>
          {hint && <p className="mt-2 text-xs font-medium text-slate-500">{hint}</p>}
        </div>
        {Icon && (
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${t.iconBg}`}>
            <Icon className={`h-5 w-5 ${t.icon}`} aria-hidden="true" />
          </div>
        )}
      </div>
    </div>
  );
}
