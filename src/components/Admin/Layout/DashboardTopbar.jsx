import { Menu, Home } from "lucide-react";
import RoleBadge from "../../shared/RoleBadge";
import { useAuth } from "../../../context/AuthContext";
import { ALL_ADMIN_NAVIGATION } from "../adminNavigation";

/**
 * Barra superior común de los tres portales internos.
 * Da contexto de la sección activa y agrupa rol + salida al sitio.
 */
export default function DashboardTopbar({ activeTab, onOpenSidebar }) {
  const { userRole } = useAuth();
  const currentSection = ALL_ADMIN_NAVIGATION.find((item) => item.id === activeTab);
  const sectionName = currentSection?.name || "Portal de gestión";

  return (
    <header className="z-30 flex h-20 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="-ml-2 rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-900 lg:hidden"
          aria-label="Abrir menú de navegación"
        >
          <Menu className="h-6 w-6" aria-hidden="true" />
        </button>

        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-500">
            Portal de gestión
          </p>
          <h1 className="truncate text-base font-semibold text-slate-900 sm:text-lg">
            {sectionName}
          </h1>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <div className="hidden sm:block">
          <RoleBadge roleId={userRole} />
        </div>

        <a
          href="/"
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
          title="Volver al sitio web"
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          <span className="hidden md:inline">Ver sitio</span>
        </a>
      </div>
    </header>
  );
}
