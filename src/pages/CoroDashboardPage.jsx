import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import AdminSidebar from "../components/Admin/Layout/Sidebar";
import DashboardTopbar from "../components/Admin/Layout/DashboardTopbar";
import CoroDashboardStats from "../components/Coro/CoroDashboardStats";
import CoristasManager from "../components/Coro/CoristasManager";
import AsistenciaManager from "../components/Coro/AsistenciaManager";
import ProgramacionCultosManager from "../components/Coro/ProgramacionCultosManager";
import HistorialReportesCoro from "../components/Coro/HistorialReportesCoro";
import InformeSemestralGenerator from "../components/Coro/InformeSemestralGenerator";
import { useRoleInfo } from "../hooks/useRoleInfo";
import { ALL_ADMIN_NAVIGATION } from "../components/Admin/adminNavigation";

export default function CoroDashboardPage() {
  const { userRole } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("coroDashboard");
  const { rawPermissions: userPermsRaw, loading: loadingPerms } = useRoleInfo(userRole);

  const allowedNavigation = React.useMemo(() => {
    return ALL_ADMIN_NAVIGATION.filter((item) => userPermsRaw.includes(item.id));
  }, [userPermsRaw]);

  const currentTab = React.useMemo(() => {
    if (loadingPerms || allowedNavigation.length === 0) return activeTab;
    const isAllowed = allowedNavigation.some((item) => item.id === activeTab);
    return isAllowed ? activeTab : allowedNavigation[0].id;
  }, [loadingPerms, allowedNavigation, activeTab]);

  const renderContent = () => {
    if (loadingPerms) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[400px] bg-white rounded-2xl border border-slate-200 shadow-sm p-12">
          <div className="w-10 h-10 border-[3px] border-slate-200 border-t-primary rounded-full animate-spin mb-4" />
          <p className="text-slate-500 font-medium animate-pulse">
            Cargando módulo de Coro Instrumental...
          </p>
        </div>
      );
    }

    switch (currentTab) {
      case "coroDashboard":
        return <CoroDashboardStats onNavigate={setActiveTab} />;
      case "coroCoristas":
        return <CoristasManager />;
      case "coroAsistencia":
        return <AsistenciaManager />;
      case "coroProgramacion":
        return <ProgramacionCultosManager />;
      case "coroHistorial":
        return <HistorialReportesCoro />;
      case "coroInformeWord":
        return <InformeSemestralGenerator />;
      default:
        return <CoroDashboardStats onNavigate={setActiveTab} />;
    }
  };

  return (
    <div className="flex h-screen bg-[#F5F7FA] font-sans overflow-hidden">
      <AdminSidebar
        activeTab={currentTab}
        setActiveTab={setActiveTab}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      <div className="flex flex-col flex-1 overflow-hidden">
        <DashboardTopbar activeTab={currentTab} onOpenSidebar={() => setSidebarOpen(true)} />

        <main className="flex-1 overflow-y-auto w-full p-4 sm:p-6 lg:p-8 relative scrollbar-thin scrollbar-thumb-slate-200">
          <div className="mx-auto max-w-[1200px]">{renderContent()}</div>
        </main>
      </div>
    </div>
  );
}

