import React, { useState, useEffect } from "react";
import {
  collection,
  getDocs,
  doc,
  setDoc,
  deleteDoc,
} from "firebase/firestore";
import { db } from "../../firebase";
import { Plus, Edit2, Trash2, Check, X, Shield, Lock } from "lucide-react";
import { permissionLabels, CHOIR_DEFAULT_PERMISSIONS } from "../../hooks/useRoleInfo";
import FormModal from "../shared/FormModal";
import ConfirmModal from "../shared/ConfirmModal";

const INITIAL_PERMISSIONS_STATE = {
  dashboard: false,
  viewMembers: false,
  createEvents: false,
  peticiones: false,
  redes: false,
  horarios: false,
  calendario: false,
  coroDashboard: false,
  coroCoristas: false,
  coroAsistencia: false,
  coroProgramacion: false,
  coroHistorial: false,
  coroInformeWord: false,
  editUsers: false,
  manageSystem: false,
};

export default function RolesManager() {
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  // Form state
  const [roleName, setRoleName] = useState("");
  const [permissions, setPermissions] = useState(INITIAL_PERMISSIONS_STATE);
  const [editingRoleId, setEditingRoleId] = useState(null);
  const [initialSnapshot, setInitialSnapshot] = useState("");
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState("");
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [deleteConfirm, setDeleteConfirm] = useState({
    isOpen: false,
    role: null,
    loading: false,
  });

  const isFormDirty =
    showModal &&
    initialSnapshot !== "" &&
    JSON.stringify({ roleName, permissions }) !== initialSnapshot;

  const showTempFeedback = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback({ type: "", text: "" }), 4000);
  };

  const fetchRoles = async () => {
    try {
      setLoading(true);
      const querySnapshot = await getDocs(collection(db, "roles"));
      const rolesList = [];
      querySnapshot.forEach((doc) => {
        rolesList.push({ id: doc.id, ...doc.data() });
      });

      // Always ensure the system roles exist, adding only the ones missing
      const systemRoles = [
        {
          id: "admin",
          nombre: "Administrador",
          permisos: ["viewMembers", "createEvents", "peticiones", "calendario", "editUsers", "manageSystem"],
        },
        {
          id: "pastor",
          nombre: "Pastor",
          permisos: ["viewMembers", "peticiones", "calendario"],
        },
        {
          id: "comunicaciones",
          nombre: "Comunicaciones",
          permisos: ["createEvents", "redes"],
        },
        {
          id: "jefe_coro_instrumental",
          nombre: "Jefe de Coro Instrumental",
          permisos: CHOIR_DEFAULT_PERMISSIONS,
        },
        { id: "user", nombre: "Usuario Base", permisos: [] },
      ];

      const existingIds = new Set(rolesList.map((r) => r.id));
      const missing = systemRoles.filter((r) => !existingIds.has(r.id));

      if (missing.length > 0) {
        await Promise.all(
          missing.map((r) =>
            setDoc(doc(db, "roles", r.id), { nombre: r.nombre, permisos: r.permisos })
          )
        );
        // Merge missing into the list
        setRoles([...rolesList, ...missing]);
      } else {
        setRoles(rolesList);
      }
    } catch (err) {
      console.error("Error fetching roles:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoles();
  }, []);

  const handleSaveRole = async () => {
    if (!roleName.trim()) {
      setModalError("Ingrese un nombre para el rol.");
      return;
    }

    const permsArray = Object.keys(permissions).filter(
      (key) => permissions[key],
    );

    const roleId =
      editingRoleId || roleName.trim().toLowerCase().replace(/\s+/g, "_");

    setSaving(true);
    setModalError("");
    try {
      await setDoc(doc(db, "roles", roleId), {
        nombre: roleName.trim(),
        permisos: permsArray,
      });
      setShowModal(false);
      resetForm();
      showTempFeedback(
        "success",
        editingRoleId
          ? "Rol actualizado correctamente."
          : "Nuevo rol creado correctamente.",
      );
      fetchRoles();
    } catch (err) {
      console.error("Error saving role:", err);
      setModalError("No se pudo guardar el rol. Intente nuevamente.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRole = (roleObj) => {
    setDeleteConfirm({ isOpen: true, role: roleObj, loading: false });
  };

  const executeDeleteRole = async () => {
    const roleObj = deleteConfirm.role;
    if (!roleObj) return;
    setDeleteConfirm((prev) => ({ ...prev, loading: true }));
    try {
      await deleteDoc(doc(db, "roles", roleObj.id));
      setDeleteConfirm({ isOpen: false, role: null, loading: false });
      showTempFeedback("success", "Rol eliminado del sistema.");
      fetchRoles();
    } catch (err) {
      console.error("Error deleting role:", err);
      showTempFeedback("error", "No se pudo eliminar el rol.");
      setDeleteConfirm((prev) => ({ ...prev, loading: false }));
    }
  };

  const resetForm = () => {
    setRoleName("");
    setPermissions(INITIAL_PERMISSIONS_STATE);
    setEditingRoleId(null);
    setModalError("");
    setInitialSnapshot(
      JSON.stringify({ roleName: "", permissions: INITIAL_PERMISSIONS_STATE }),
    );
  };

  const editRole = (role) => {
    setRoleName(role.nombre);
    setEditingRoleId(role.id);

    const rolePerms = role.permisos || [];
    const nextPerms = {};
    Object.keys(INITIAL_PERMISSIONS_STATE).forEach((key) => {
      nextPerms[key] = rolePerms.includes(key);
    });
    setPermissions(nextPerms);
    setModalError("");
    setInitialSnapshot(
      JSON.stringify({ roleName: role.nombre, permissions: nextPerms }),
    );
    setShowModal(true);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 md:p-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 border-b border-slate-100 pb-6">
        <div>
          <h2 className="text-2xl font-serif font-bold text-slate-900 flex items-center gap-2">
            <Shield className="w-6 h-6 text-primary" />
            Gestión de Roles y Permisos
          </h2>
          <p className="text-slate-500 mt-1">
            Configura el control de acceso (RBAC) para el portal.
          </p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="bg-primary text-white px-5 py-2.5 rounded-lg font-semibold hover:bg-primary-hover shadow-sm transition-colors flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Nuevo Rol
        </button>
      </div>

      {feedback.text && (
        <div
          className={`mb-5 px-4 py-3 rounded-xl text-sm font-medium border flex items-center justify-between ${
            feedback.type === "error"
              ? "bg-red-50 text-red-700 border-red-200"
              : "bg-[#F1F5FA] text-[#1B2A47] border-[#2A5FA0]/25"
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback({ type: "", text: "" })}
            className="text-slate-400 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center items-center py-20">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {roles.map((role) => (
            <div
              key={role.id}
              className="border border-slate-100 rounded-2xl p-6 bg-slate-50/50 hover:bg-white hover:shadow-md hover:border-slate-200 transition-all group relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-primary to-blue-300"></div>
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  {role.nombre}
                  {role.id === "admin" && (
                    <Lock className="w-4 h-4 text-amber-500" />
                  )}
                </h3>
                <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                  <button
                    onClick={() => editRole(role)}
                    className="p-1.5 text-slate-400 hover:text-blue-600 bg-white rounded-lg shadow-sm ring-1 ring-slate-200"
                    aria-label={`Editar rol ${role.nombre}`}
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  {role.id !== "admin" && (
                    <button
                      onClick={() => handleDeleteRole(role)}
                      className="p-1.5 text-slate-400 hover:text-red-600 bg-white rounded-lg shadow-sm ring-1 ring-slate-200"
                      aria-label={`Eliminar rol ${role.nombre}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
                  Permisos Activos
                </h4>
                <ul className="space-y-2">
                  {role.permisos && role.permisos.length > 0 ? (
                    role.permisos.map((perm, idx) => (
                      <li
                        key={idx}
                        className="flex items-center gap-2 text-sm text-slate-600 bg-white px-3 py-1.5 rounded-lg border border-slate-100 shadow-sm"
                      >
                        <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                        <span className="truncate">
                          {permissionLabels[perm] || perm}
                        </span>
                      </li>
                    ))
                  ) : (
                    <li className="text-sm text-slate-500 italic bg-white px-3 py-1.5 rounded-lg border border-slate-100 shadow-sm flex items-center gap-2">
                      <X className="w-4 h-4 text-slate-300" /> Sin permisos
                    </li>
                  )}
                </ul>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal for Creating/Editing Role */}
      <FormModal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          resetForm();
        }}
        onSubmit={handleSaveRole}
        title={editingRoleId ? "Editar Rol" : "Crear Nuevo Rol"}
        description="Defina el nombre del rol y seleccione los permisos de acceso habilitados."
        icon={<Shield className="w-4 h-4 text-white" />}
        size="md"
        isDirty={isFormDirty}
        submitting={saving}
        error={modalError}
        submitLabel={editingRoleId ? "Guardar cambios" : "Crear rol"}
      >
        <div>
          <label className="block text-xs font-semibold mb-1.5 text-[#1B2A47]">
            Nombre del Rol <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            autoFocus
            value={roleName}
            onChange={(e) => setRoleName(e.target.value)}
            className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-[#2A5FA0] transition-all bg-[#F8FAFC] focus:bg-white"
            placeholder="Ej. Jefe de Coro"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold mb-2 text-[#1B2A47]">
            Asignar Permisos
          </label>
          <div className="space-y-3 bg-[#F8FAFC] p-4 rounded-xl border border-slate-200">
            <label className="flex items-center gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={permissions.dashboard}
                onChange={(e) =>
                  setPermissions({
                    ...permissions,
                    dashboard: e.target.checked,
                  })
                }
                className="w-4 h-4 text-[#1B2A47] border-slate-300 rounded"
              />
              <span className="text-sm font-medium text-slate-700 group-hover:text-[#1B2A47]">
                Ver Resumen Ministerial (Estadísticas)
              </span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={permissions.viewMembers}
                onChange={(e) =>
                  setPermissions({
                    ...permissions,
                    viewMembers: e.target.checked,
                  })
                }
                className="w-4 h-4 text-[#1B2A47] border-slate-300 rounded"
              />
              <span className="text-sm font-medium text-slate-700 group-hover:text-[#1B2A47]">
                Visualizar Directorio de Miembros
              </span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={permissions.createEvents}
                onChange={(e) =>
                  setPermissions({
                    ...permissions,
                    createEvents: e.target.checked,
                  })
                }
                className="w-4 h-4 text-[#1B2A47] border-slate-300 rounded"
              />
              <span className="text-sm font-medium text-slate-700 group-hover:text-[#1B2A47]">
                Publicar y Editar Noticias
              </span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={permissions.peticiones}
                onChange={(e) =>
                  setPermissions({
                    ...permissions,
                    peticiones: e.target.checked,
                  })
                }
                className="w-4 h-4 text-[#1B2A47] border-slate-300 rounded"
              />
              <span className="text-sm font-medium text-slate-700 group-hover:text-[#1B2A47]">
                Gestionar Solicitudes de Ingreso
              </span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={permissions.redes}
                onChange={(e) =>
                  setPermissions({
                    ...permissions,
                    redes: e.target.checked,
                  })
                }
                className="w-4 h-4 text-[#1B2A47] border-slate-300 rounded"
              />
              <span className="text-sm font-medium text-slate-700 group-hover:text-[#1B2A47]">
                Gestionar Redes Sociales
              </span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={permissions.horarios}
                onChange={(e) =>
                  setPermissions({
                    ...permissions,
                    horarios: e.target.checked,
                  })
                }
                className="w-4 h-4 text-[#1B2A47] border-slate-300 rounded"
              />
              <span className="text-sm font-medium text-slate-700 group-hover:text-[#1B2A47]">
                Gestionar Horarios de Servicios
              </span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={permissions.calendario}
                onChange={(e) =>
                  setPermissions({
                    ...permissions,
                    calendario: e.target.checked,
                  })
                }
                className="w-4 h-4 text-[#1B2A47] border-slate-300 rounded"
              />
              <span className="text-sm font-medium text-slate-700 group-hover:text-[#1B2A47]">
                Administrar Calendario Ministerial
              </span>
            </label>
            <div className="pt-2 border-t border-slate-200/80">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                Módulo Coro Instrumental
              </p>
              <div className="space-y-2.5">
                {CHOIR_DEFAULT_PERMISSIONS.map((permKey) => (
                  <label key={permKey} className="flex items-center gap-3 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={Boolean(permissions[permKey])}
                      onChange={(e) =>
                        setPermissions({
                          ...permissions,
                          [permKey]: e.target.checked,
                        })
                      }
                      className="w-4 h-4 text-[#1B2A47] border-slate-300 rounded"
                    />
                    <span className="text-sm font-medium text-slate-700 group-hover:text-[#1B2A47]">
                      {permissionLabels[permKey]}
                    </span>
                  </label>
                ))}
              </div>
            </div>
            <label className="flex items-center gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={permissions.editUsers}
                onChange={(e) =>
                  setPermissions({
                    ...permissions,
                    editUsers: e.target.checked,
                  })
                }
                className="w-4 h-4 text-[#1B2A47] border-slate-300 rounded"
              />
              <span className="text-sm font-medium text-slate-700 group-hover:text-[#1B2A47]">
                Modificar Accesos de Usuarios
              </span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={permissions.manageSystem}
                onChange={(e) =>
                  setPermissions({
                    ...permissions,
                    manageSystem: e.target.checked,
                  })
                }
                className="w-4 h-4 text-[#1B2A47] border-slate-300 rounded"
              />
              <span className="text-sm font-medium text-slate-700 group-hover:text-[#1B2A47]">
                Gestionar Roles y Permisos (Control Total)
              </span>
            </label>
          </div>
        </div>
      </FormModal>

      {/* Confirmación para Eliminar Rol */}
      <ConfirmModal
        isOpen={deleteConfirm.isOpen}
        onClose={() => setDeleteConfirm({ isOpen: false, role: null, loading: false })}
        onConfirm={executeDeleteRole}
        loading={deleteConfirm.loading}
        variant="danger"
        title="Eliminar rol del sistema"
        message={`¿Estás seguro de que deseas eliminar el rol "${deleteConfirm.role?.nombre || ""}"? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar rol"
      />
    </div>
  );
}
