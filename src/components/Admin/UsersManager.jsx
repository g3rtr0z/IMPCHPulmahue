import React, { useState, useEffect } from "react";
import {
  collection,
  getDocs,
  doc,
  setDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db, firebaseConfig } from "../../firebase";
import { initializeApp } from "firebase/app";
import { getAuth, createUserWithEmailAndPassword } from "firebase/auth";
import {
  Search,
  Filter,
  UserPlus,
  Trash2,
  Shield,
  Lock,
  X,
} from "lucide-react";
import FormModal from "../shared/FormModal";
import ConfirmModal from "../shared/ConfirmModal";

export default function UsersManager() {
  const [users, setUsers] = useState([]);
  const [rolesList, setRolesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  // Form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("user");
  const [fullName, setFullName] = useState("");
  const [formLoading, setFormLoading] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [deleteConfirm, setDeleteConfirm] = useState({
    isOpen: false,
    user: null,
    loading: false,
  });

  const isFormDirty =
    Boolean(fullName.trim()) ||
    Boolean(email.trim()) ||
    Boolean(password) ||
    role !== "user";

  const showTempFeedback = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback({ type: "", text: "" }), 4000);
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      // Fetch users
      const usersSnap = await getDocs(collection(db, "users"));
      const uList = [];
      usersSnap.forEach((doc) => {
        uList.push({ id: doc.id, ...doc.data() });
      });
      setUsers(uList);

      // Fetch roles (if needed for the dropdowns)
      const rolesSnap = await getDocs(collection(db, "roles"));
      const rList = [];
      rolesSnap.forEach((doc) => rList.push({ id: doc.id, ...doc.data() }));

      // Fallback default roles if empty, and always ensure jefe_coro_instrumental is selectable
      const baseRoles = [
        { id: "admin", nombre: "Administrador" },
        { id: "pastor", nombre: "Pastor" },
        { id: "comunicaciones", nombre: "Comunicaciones" },
        { id: "jefe_coro_instrumental", nombre: "Jefe de Coro Instrumental" },
        { id: "user", nombre: "Usuario Base" },
      ];
      if (rList.length === 0) {
        setRolesList(baseRoles);
      } else {
        const existingIds = new Set(rList.map((r) => r.id));
        const merged = [...rList, ...baseRoles.filter((b) => !existingIds.has(b.id))];
        setRolesList(merged);
      }
    } catch (err) {
      console.error("Error fetching data:", err);
      setError("Error al cargar los datos.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateUser = async () => {
    setFormLoading(true);
    setError("");

    try {
      const secondaryApp = initializeApp(
        firebaseConfig,
        "Secondary" + Date.now(),
      );
      const secondaryAuth = getAuth(secondaryApp);

      const userCredential = await createUserWithEmailAndPassword(
        secondaryAuth,
        email,
        password,
      );
      const newUser = userCredential.user;

      await setDoc(doc(db, "users", newUser.uid), {
        email: newUser.email,
        nombre: fullName || "Sin Nombre",
        role: role,
        estado: "activo",
        createdAt: serverTimestamp(),
      });

      await secondaryAuth.signOut();

      setShowModal(false);
      resetForm();
      showTempFeedback("success", "Usuario creado exitosamente.");
      fetchData();
    } catch (err) {
      console.error("Error al crear usuario:", err);
      setError(err.message || "No se pudo crear el usuario.");
    } finally {
      setFormLoading(false);
    }
  };

  const resetForm = () => {
    setEmail("");
    setPassword("");
    setRole("user");
    setFullName("");
    setError("");
  };

  const handleUpdateRole = async (userId, newRole) => {
    try {
      await setDoc(
        doc(db, "users", userId),
        { role: newRole },
        { merge: true },
      );
      setUsers(
        users.map((u) => (u.id === userId ? { ...u, role: newRole } : u)),
      );
      showTempFeedback("success", "Rol de usuario actualizado.");
    } catch (err) {
      console.error("Error updating role:", err);
      showTempFeedback("error", "No se pudo actualizar el rol.");
    }
  };

  const handleDeleteUserDoc = (userObj) => {
    setDeleteConfirm({ isOpen: true, user: userObj, loading: false });
  };

  const executeDeleteUserDoc = async () => {
    const userObj = deleteConfirm.user;
    if (!userObj) return;
    setDeleteConfirm((prev) => ({ ...prev, loading: true }));
    try {
      await deleteDoc(doc(db, "users", userObj.id));
      setUsers(users.filter((u) => u.id !== userObj.id));
      setDeleteConfirm({ isOpen: false, user: null, loading: false });
      showTempFeedback("success", "Acceso de usuario eliminado del sistema.");
    } catch (err) {
      console.error("Error deleting user doc:", err);
      showTempFeedback("error", "No se pudo eliminar el acceso.");
      setDeleteConfirm((prev) => ({ ...prev, loading: false }));
    }
  };

  const roleColors = {
    admin: "bg-red-50 text-red-700 ring-red-600/20",
    pastor: "bg-blue-50 text-blue-700 ring-blue-600/20",
    comunicaciones: "bg-indigo-50 text-indigo-700 ring-indigo-600/20",
    jefe_coro_instrumental: "bg-[#F1F5FA] text-[#1B2A47] ring-[#2A5FA0]/25",
    user: "bg-slate-50 text-slate-700 ring-slate-600/20",
  };

  const getRoleName = (roleId) => {
    const found = rolesList.find((r) => r.id === roleId);
    return found ? found.nombre : roleId;
  };

  // Filter logic
  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      (u.email || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.nombre || "").toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = roleFilter === "all" || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 md:p-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 border-b border-slate-100 pb-6">
        <div>
          <h2 className="text-2xl font-serif font-bold text-slate-900 flex items-center gap-2">
            <Shield className="w-6 h-6 text-primary" />
            Directorio de Accesos
          </h2>
          <p className="text-slate-500 mt-1">
            Administra los usuarios del sistema y sus niveles de acceso.
          </p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="bg-primary text-white px-5 py-2.5 rounded-lg font-semibold hover:bg-primary-hover shadow-sm transition-colors flex items-center gap-2"
        >
          <UserPlus className="w-5 h-5" />
          Agregar Usuario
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

      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
            <Search className="h-5 w-5 text-slate-400" aria-hidden="true" />
          </div>
          <input
            type="text"
            placeholder="Buscar por nombre o correo..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="block w-full rounded-xl border-0 py-2.5 pl-10 ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-primary sm:text-sm sm:leading-6 bg-slate-50"
          />
        </div>
        <div className="relative sm:max-w-xs w-full">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
            <Filter className="h-5 w-5 text-slate-400" aria-hidden="true" />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="block w-full rounded-xl border-0 py-2.5 pl-10 pr-10 ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-primary sm:text-sm sm:leading-6 bg-slate-50 appearance-none text-slate-700"
          >
            <option value="all">Todos los roles</option>
            {rolesList.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nombre}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-20">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th
                  scope="col"
                  className="py-3.5 pl-4 pr-3 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500 sm:pl-6"
                >
                  Usuario
                </th>
                <th
                  scope="col"
                  className="px-3 py-3.5 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500"
                >
                  Rol
                </th>
                <th
                  scope="col"
                  className="px-3 py-3.5 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500"
                >
                  Estado
                </th>
                <th
                  scope="col"
                  className="px-3 py-3.5 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500"
                >
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan="4" className="py-12 text-center text-slate-500">
                    No se encontraron usuarios que coincidan con la búsqueda.
                  </td>
                </tr>
              )}
              {filteredUsers.map((u) => (
                <tr
                  key={u.id}
                  className="hover:bg-slate-50/50 transition-colors"
                >
                  <td className="whitespace-nowrap py-4 pl-4 pr-3 sm:pl-6">
                    <div className="flex items-center">
                      <div className="h-10 w-10 flex-shrink-0 bg-primary/10 rounded-full flex items-center justify-center text-primary font-bold">
                        {(u.nombre
                          ? u.nombre.charAt(0)
                          : u.email?.substring(0, 1) || "?"
                        ).toUpperCase()}
                      </div>
                      <div className="ml-4">
                        <div className="font-medium text-slate-900">
                          {u.nombre || "Sin Nombre"}
                        </div>
                        <div className="text-slate-500 text-sm">
                          {u.email || u.id}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-4 text-sm text-slate-500">
                    <span
                      className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${roleColors[u.role] || roleColors["user"]}`}
                    >
                      {getRoleName(u.role)}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-4 text-sm text-slate-500">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 ring-1 ring-inset ring-emerald-600/20`}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                        aria-hidden="true"
                      ></span>
                      {u.estado || "Activo"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-4 text-sm text-slate-500">
                    <div className="flex items-center gap-3">
                      {/* Role select directly mapped to actions for speed */}
                      <select
                        value={u.role}
                        onChange={(e) => handleUpdateRole(u.id, e.target.value)}
                        className="bg-white border text-xs border-slate-200 text-slate-700 rounded-lg focus:ring-primary focus:border-primary block p-1.5 outline-none shadow-sm"
                      >
                        {rolesList.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.nombre}
                          </option>
                        ))}
                      </select>

                      <button
                        onClick={() => handleDeleteUserDoc(u)}
                        className="text-slate-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-lg transition-colors"
                        title="Eliminar acceso"
                        aria-label="Eliminar acceso"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal for Creating User */}
      <FormModal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          resetForm();
        }}
        onSubmit={handleCreateUser}
        title="Agregar Nuevo Usuario"
        description="Registre una cuenta de acceso para el personal administrativo o ministerial."
        icon={<UserPlus className="w-4 h-4 text-white" />}
        size="sm"
        isDirty={isFormDirty}
        submitting={formLoading}
        error={error}
        submitLabel="Crear acceso"
      >
        <div>
          <label className="block text-xs font-semibold mb-1.5 text-[#1B2A47]">
            Nombre Completo <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            autoFocus
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-[#2A5FA0] transition-all bg-[#F8FAFC] focus:bg-white"
            placeholder="Ej. Juan Pérez"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1.5 text-[#1B2A47]">
            Correo Electrónico <span className="text-red-500">*</span>
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-[#2A5FA0] transition-all bg-[#F8FAFC] focus:bg-white"
            placeholder="ejemplo@correo.com"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1.5 text-[#1B2A47] flex items-center gap-1">
            <Lock className="w-3.5 h-3.5 text-slate-400" />
            <span>Contraseña Temporal</span>
            <span className="text-red-500">*</span>
          </label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-[#2A5FA0] transition-all bg-[#F8FAFC] focus:bg-white"
            placeholder="Mínimo 6 caracteres"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1.5 text-[#1B2A47]">
            Asignar Rol Inicial
          </label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-[#2A5FA0] transition-all bg-[#F8FAFC] focus:bg-white text-[#1B2A47]"
          >
            {rolesList.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nombre}
              </option>
            ))}
          </select>
        </div>
      </FormModal>

      {/* Confirmación para Eliminar Acceso */}
      <ConfirmModal
        isOpen={deleteConfirm.isOpen}
        onClose={() => setDeleteConfirm({ isOpen: false, user: null, loading: false })}
        onConfirm={executeDeleteUserDoc}
        loading={deleteConfirm.loading}
        variant="danger"
        title="Eliminar acceso de usuario"
        message={`¿Estás seguro de que deseas eliminar el acceso de "${deleteConfirm.user?.nombre || deleteConfirm.user?.email || "este usuario"}" del sistema?`}
        confirmLabel="Eliminar acceso"
      />
    </div>
  );
}
