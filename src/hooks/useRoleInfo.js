import { useState, useEffect } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";

export const permissionLabels = {
    dashboard: "Resumen Ministerial",
    viewMembers: "Ver Miembros",
    createEvents: "Gestionar Noticias",
    peticiones: "Gestionar Solicitudes",
    redes: "Gestionar Redes Sociales",
    horarios: "Gestionar Horarios",
    calendario: "Gestionar Calendario",
    coroDashboard: "Panel de Coro Instrumental",
    coroCoristas: "Gestionar Mis Coristas",
    coroAsistencia: "Registrar Asistencia a Ensayos",
    coroProgramacion: "Programación de Himnos y Alabanzas",
    coroHistorial: "Historial y Reportes de Coro",
    coroInformeWord: "Generador de Informes Semestrales Word",
    editUsers: "Editar Usuarios",
    manageSystem: "Gestionar Roles y Permisos",
};

export const CHOIR_DEFAULT_PERMISSIONS = [
    "coroDashboard",
    "coroCoristas",
    "coroAsistencia",
    "coroProgramacion",
    "coroHistorial",
    "coroInformeWord",
];

const defaultRoles = {
    admin: {
        nombre: "Administrador",
        permisos: [
            "dashboard",
            "viewMembers",
            "createEvents",
            "peticiones",
            "horarios",
            "calendario",
            "redes",
            "coroInformeWord",
            "editUsers",
            "manageSystem",
        ],
    },
    pastor: {
        nombre: "Pastor",
        permisos: ["dashboard", "viewMembers", "peticiones", "horarios", "calendario", "coroInformeWord"],
    },
    comunicaciones: {
        nombre: "Comunicaciones",
        permisos: ["createEvents", "redes"],
    },
    jefe_coro_instrumental: {
        nombre: "Jefe de Coro Instrumental",
        permisos: CHOIR_DEFAULT_PERMISSIONS,
    },
    user: { nombre: "Usuario Base", permisos: [] },
};

/**
 * Returns { roleName, permissions[] } for a given roleId with REAL-TIME updates.
 */
export function useRoleInfo(roleId) {
    const [roleName, setRoleName] = useState(roleId || "—");
    const [permissions, setPermissions] = useState([]);
    const [rawPermissions, setRawPermissions] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!roleId) return;

        const unsubscribe = onSnapshot(
            doc(db, "roles", roleId),
            (snap) => {
                if (snap.exists()) {
                    const data = snap.data();
                    setRoleName(data.nombre || defaultRoles[roleId]?.nombre || roleId);
                    const storedPerms = Array.isArray(data.permisos) ? data.permisos : [];
                    // Si es jefe_coro_instrumental, garantizamos que incluya el generador de informes semestrales Word
                    let raw =
                        roleId === "jefe_coro_instrumental" && storedPerms.length === 0
                            ? CHOIR_DEFAULT_PERMISSIONS
                            : storedPerms;
                    if (
                        (roleId === "jefe_coro_instrumental" || roleId === "admin") &&
                        !raw.includes("coroInformeWord")
                    ) {
                        raw = [...raw, "coroInformeWord"];
                    }
                    setRawPermissions(raw);
                    setPermissions(raw.map((p) => permissionLabels[p] || p));
                } else {
                    const def = defaultRoles[roleId] || { nombre: roleId, permisos: [] };
                    setRoleName(def.nombre);
                    setRawPermissions(def.permisos);
                    setPermissions(def.permisos.map((p) => permissionLabels[p] || p));
                }
                setLoading(false);
            },
            (error) => {
                console.error("Error fetching real-time role info:", error);
                const def = defaultRoles[roleId] || { nombre: roleId, permisos: [] };
                setRoleName(def.nombre);
                setRawPermissions(def.permisos);
                setPermissions(def.permisos.map((p) => permissionLabels[p] || p));
                setLoading(false);
            }
        );

        return () => unsubscribe();
    }, [roleId]);

    return { roleName, permissions, rawPermissions, loading: roleId ? loading : false };
}
