import { LogOut, X } from "lucide-react";
import { ALL_ADMIN_NAVIGATION } from "../adminNavigation";
import { useAuth } from "../../../context/AuthContext";
import { useRoleInfo } from "../../../hooks/useRoleInfo";

const ROLE_LABELS = {
  admin: "Administrador",
  pastor: "Pastor",
  comunicaciones: "Comunicaciones",
  jefe_coro_instrumental: "Jefe de Coro Instrumental",
  user: "Usuario",
};

export default function Sidebar({
  activeTab,
  setActiveTab,
  sidebarOpen,
  setSidebarOpen,
}) {
  const { logout, userRole, currentUser, userData } = useAuth();

  // Obtenemos los permisos crudos de la base de datos para el Sidebar
  const { rawPermissions: userPermsRaw, loading } = useRoleInfo(userRole);

  // Filtramos: El admin siempre ve roles. Los demás ven según sus permisos técnicos.
  const navigation = ALL_ADMIN_NAVIGATION.filter((item) => {
    return userPermsRaw.includes(item.id);
  });

  const displayName = userData?.nombre || currentUser?.email?.split("@")[0] || "Usuario";
  const roleLabel = ROLE_LABELS[userRole] || userRole || "Sin rol";
  const initial = displayName.charAt(0).toUpperCase();

  const handleLogout = async () => {
    try {
      await logout();
      window.location.href = "/";
    } catch (error) {
      console.error("Error al cerrar sesión", error);
    }
  };

  return (
    <>
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={`fixed inset-y-0 left-0 z-50 flex h-full w-72 flex-col border-r border-slate-200 bg-white shadow-2xl transition-transform duration-300 ease-in-out lg:static lg:inset-0 lg:translate-x-0 lg:shadow-none ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Sidebar Header */}
        <div className="flex h-20 shrink-0 items-center justify-between border-b border-slate-100 px-5">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              window.location.href = "/";
            }}
            className="flex min-w-0 items-center gap-3"
            aria-label="IMPCH Pulmahue — Ir al sitio web"
          >
            <img
              src="/logo-impch.png"
              alt=""
              className="h-12 w-12 shrink-0 object-contain"
            />
            <div className="min-w-0">
              <span className="block truncate font-serif text-lg font-bold leading-none text-slate-900">
                IMPCH <span className="italic text-primary">Pulmahue</span>
              </span>
              <span className="mt-1.5 block text-[9px] font-bold uppercase tracking-[0.2em] text-slate-500">
                Portal de gestión
              </span>
            </div>
          </a>
          <button
            type="button"
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-50 hover:text-slate-700 lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Cerrar menú"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Navigation Area */}
        <nav className="flex-1 overflow-y-auto px-3 py-6 scrollbar-thin scrollbar-thumb-slate-200">
          <p className="px-3 pb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
            Módulos
          </p>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 opacity-60">
              <div className="mb-3 h-7 w-7 animate-spin rounded-full border-[3px] border-slate-200 border-t-primary" />
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                Verificando accesos...
              </span>
            </div>
          ) : (
            <div className="space-y-1">
              {navigation.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.name}
                    onClick={() => {
                      setActiveTab(item.id);
                      setSidebarOpen(false);
                    }}
                    aria-current={isActive ? "page" : undefined}
                    className={`group flex w-full items-center gap-3 rounded-lg border-l-2 px-3 py-2.5 text-left text-sm font-semibold transition-colors duration-200 ${
                      isActive
                        ? "border-primary bg-impch-blue-pale text-primary"
                        : "border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <item.icon
                      className={`h-5 w-5 shrink-0 transition-colors ${
                        isActive
                          ? "text-primary"
                          : "text-slate-400 group-hover:text-slate-600"
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.name}</span>
                  </button>
                );
              })}

              {navigation.length === 0 && (
                <p className="px-3 py-6 text-sm text-slate-500">
                  Tu rol no tiene módulos asignados.
                </p>
              )}
            </div>
          )}
        </nav>

        {/* Footer actions */}
        <div className="border-t border-slate-100 p-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-impch-blue-pale text-sm font-bold text-primary"
              aria-hidden="true"
            >
              {initial}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold leading-tight text-slate-900">
                {displayName}
              </p>
              <p className="mt-0.5 truncate text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                {roleLabel}
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="shrink-0 rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
            >
              <LogOut className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
