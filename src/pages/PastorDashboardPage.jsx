import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import MembersManager from "../components/Pastor/MembersManager";
import PrayerRequestsManager from "../components/Pastor/PrayerRequestsManager";
import PastorDashboardStats from "../components/Pastor/PastorDashboardStats";
import CalendarManager from "../components/Pastor/CalendarManager";
import ScheduleManager from "../components/Pastor/ScheduleManager";
import InformeSemestralGenerator from "../components/Coro/InformeSemestralGenerator";
import AdminSidebar from "../components/Admin/Layout/Sidebar";
import DashboardTopbar from "../components/Admin/Layout/DashboardTopbar";
import { useRoleInfo } from "../hooks/useRoleInfo";
import { ALL_ADMIN_NAVIGATION } from "../components/Admin/adminNavigation";

export default function PastorDashboard() {
  const { userRole } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("dashboard");
  const { rawPermissions: userPermsRaw, loading: loadingPerms } = useRoleInfo(userRole);

  // Filtrado dinámico basado estrictamente en permisos
  const allowedNavigation = React.useMemo(() => {
    return ALL_ADMIN_NAVIGATION.filter(item => {
      return userPermsRaw.includes(item.id);
    });
  }, [userPermsRaw]);

  // Salto inteligente al primer módulo HABILITADO (derivado, sin efectos)
  const currentTab = React.useMemo(() => {
    if (loadingPerms || allowedNavigation.length === 0) return activeTab;
    const firstTabId = allowedNavigation[0].id;
    return activeTab === "dashboard" && activeTab !== firstTabId ? firstTabId : activeTab;
  }, [loadingPerms, allowedNavigation, activeTab]);

  const renderContent = () => {
    if (loadingPerms) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[400px] bg-white rounded-2xl border border-slate-200 shadow-sm p-12">
          <div className="w-10 h-10 border-[3px] border-slate-200 border-t-primary rounded-full animate-spin mb-4" />
          <p className="text-slate-500 font-medium animate-pulse">Sincronizando portal...</p>
        </div>
      );
    }

    switch (currentTab) {
      case "dashboard":
        return <PastorDashboardStats />;
      case "viewMembers":
        return <MembersManager />;
      case "calendario":
        return <CalendarManager />;
      case "peticiones":
        return <PrayerRequestsManager />;
      case "horarios":
        return <ScheduleManager />;
      case "coroInformeWord":
        return <InformeSemestralGenerator />;
      default:
        return (
          <div className="flex flex-col items-center justify-center min-h-[400px] bg-white rounded-2xl border border-slate-200 shadow-sm p-12 text-center">
            <div className="w-16 h-16 bg-slate-50 text-slate-300 rounded-xl flex items-center justify-center mx-auto mb-4">
               <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
              </svg>
            </div>
            <h3 className="text-xl font-serif font-bold text-slate-900 mb-2">Módulo en Desarrollo</h3>
            <p className="text-slate-500 max-w-sm mx-auto">La sección administrativa "{currentTab}" estará disponible pronto.</p>
          </div>
        );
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

      {/* Main column */}
      <div className="flex flex-col flex-1 overflow-hidden">
        <DashboardTopbar activeTab={currentTab} onOpenSidebar={() => setSidebarOpen(true)} />

        {/* Main content area */}
        <main className="flex-1 overflow-y-auto w-full p-4 sm:p-6 lg:p-8 relative scrollbar-thin scrollbar-thumb-slate-200">
          <div className="mx-auto max-w-[1200px]">{renderContent()}</div>
        </main>
      </div>
    </div>
  );
}
