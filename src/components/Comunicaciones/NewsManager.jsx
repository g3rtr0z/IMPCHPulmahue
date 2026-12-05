import React, { useState, useEffect } from "react";
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../../firebase";
import { useAuth } from "../../context/AuthContext";
import {
  Plus,
  Trash2,
  Edit2,
  Link,
  Image as ImageIcon,
  Calendar,
  Newspaper,
  X,
} from "lucide-react";
import FormModal from "../shared/FormModal";
import ConfirmModal from "../shared/ConfirmModal";

const EMPTY_POST = {
  titulo: "",
  resumen: "",
  contenido: "",
  imagen: "",
  autor: "Comunicaciones",
};

export default function NewsManager() {
  const { isComms } = useAuth();
  const [news, setNews] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // Configuración de Cloudinary
  const CLOUDINARY_CLOUD_NAME = "dzvfo7b7c";
  const CLOUDINARY_UPLOAD_PRESET = "impchpulmahue";

  const [newPost, setNewPost] = useState(EMPTY_POST);
  const [initialPost, setInitialPost] = useState(EMPTY_POST);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [modalError, setModalError] = useState("");
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [deleteConfirm, setDeleteConfirm] = useState({
    isOpen: false,
    item: null,
    loading: false,
  });

  const isDirty =
    showForm &&
    (JSON.stringify(newPost) !== JSON.stringify(initialPost) || Boolean(imageFile));

  const showTempFeedback = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback({ type: "", text: "" }), 4500);
  };

  useEffect(() => {
    const q = query(collection(db, "noticias"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(
      q,
      (querySnapshot) => {
        const newsArray = [];
        querySnapshot.forEach((docSnap) => {
          newsArray.push({ id: docSnap.id, ...docSnap.data() });
        });
        setNews(newsArray);
        setIsLoading(false);
      },
      (error) => {
        console.error("Error al obtener noticias: ", error);
        setIsLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const openNewModal = () => {
    setEditingId(null);
    setNewPost(EMPTY_POST);
    setInitialPost(EMPTY_POST);
    setImageFile(null);
    setImagePreview(null);
    setModalError("");
    setShowForm(true);
  };

  const openEditModal = (item) => {
    const data = {
      titulo: item.titulo || "",
      resumen: item.resumen || "",
      contenido: item.contenido || "",
      imagen: item.imagen || "",
      autor: item.autor || "Comunicaciones",
    };
    setEditingId(item.id);
    setNewPost(data);
    setInitialPost(data);
    setImageFile(null);
    setImagePreview(item.imagen || null);
    setModalError("");
    setShowForm(true);
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const uploadToCloudinary = async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

    try {
      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        if (errorData.error?.message?.includes("unsigned")) {
          throw new Error(
            "El preset 'impchpulmahue' debe estar configurado como UNSIGNED en tu panel de Cloudinary."
          );
        }
        throw new Error(errorData.error?.message || "Error al subir a la nube");
      }

      const data = await response.json();
      return data.secure_url;
    } catch (error) {
      if (error.message.includes("UNSIGNED")) throw error;
      throw new Error(
        "No se pudo conectar con Cloudinary. Verifique la configuración del preset 'impchpulmahue'."
      );
    }
  };

  const handleSave = async () => {
    if (!isComms) return;
    if (!newPost.titulo.trim() || !newPost.resumen.trim() || !newPost.contenido.trim()) {
      setModalError("Por favor completa todos los campos obligatorios.");
      return;
    }

    setIsSaving(true);
    setModalError("");
    try {
      let finalImageUrl = newPost.imagen;

      if (imageFile) {
        finalImageUrl = await uploadToCloudinary(imageFile);
      }

      if (editingId) {
        await updateDoc(doc(db, "noticias", editingId), {
          titulo: newPost.titulo.trim(),
          resumen: newPost.resumen.trim(),
          contenido: newPost.contenido.trim(),
          autor: newPost.autor.trim() || "Comunicaciones",
          imagen:
            finalImageUrl ||
            "https://images.unsplash.com/photo-1490122417551-6ee9691429d0?w=800&h=500&fit=crop",
          updatedAt: serverTimestamp(),
        });
        showTempFeedback("success", "Noticia actualizada correctamente.");
      } else {
        await addDoc(collection(db, "noticias"), {
          titulo: newPost.titulo.trim(),
          resumen: newPost.resumen.trim(),
          contenido: newPost.contenido.trim(),
          autor: newPost.autor.trim() || "Comunicaciones",
          fecha_display: new Date().toLocaleDateString("es-CL"),
          createdAt: serverTimestamp(),
          imagen:
            finalImageUrl ||
            "https://images.unsplash.com/photo-1490122417551-6ee9691429d0?w=800&h=500&fit=crop",
        });
        showTempFeedback("success", "Noticia publicada exitosamente.");
      }

      setNewPost(EMPTY_POST);
      setInitialPost(EMPTY_POST);
      setImageFile(null);
      setImagePreview(null);
      setEditingId(null);
      setShowForm(false);
    } catch (error) {
      setModalError("Error al guardar la noticia: " + error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const executeDelete = async () => {
    const item = deleteConfirm.item;
    if (!isComms || !item) return;
    setDeleteConfirm((prev) => ({ ...prev, loading: true }));
    try {
      await deleteDoc(doc(db, "noticias", item.id));
      setDeleteConfirm({ isOpen: false, item: null, loading: false });
      showTempFeedback("success", "Noticia eliminada correctamente.");
    } catch (error) {
      showTempFeedback("error", "Error al eliminar la noticia: " + error.message);
      setDeleteConfirm((prev) => ({ ...prev, loading: false }));
    }
  };

  return (
    <div className="space-y-6">
      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div>
          <h2 className="text-2xl font-serif font-bold text-slate-900">
            Gestión de Noticias
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Administra las noticias y anuncios que aparecen en la página principal.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewModal}
          className="flex items-center gap-2 bg-[#1B2A47] hover:bg-[#2A5FA0] text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Nueva Noticia
        </button>
      </div>

      {feedback.text && (
        <div
          className={`px-4 py-3 rounded-xl text-sm font-medium border flex items-center justify-between ${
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

      {/* Lista de Noticias */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {isLoading ? (
          <div className="p-10 text-center text-slate-500 animate-pulse">
            Cargando noticias...
          </div>
        ) : news.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
              <Newspaper className="w-8 h-8 text-slate-300" />
            </div>
            <h3 className="text-lg font-bold text-slate-700">No hay noticias</h3>
            <p className="text-slate-500 mt-1 max-w-sm">
              Aún no has publicado ninguna noticia. Haz clic en «Nueva Noticia» para crear la
              primera.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-max text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100">
                  <th className="py-4 px-6 text-[11px] font-bold text-slate-500 uppercase tracking-[0.12em]">
                    Noticia
                  </th>
                  <th className="py-4 px-6 text-[11px] font-bold text-slate-500 uppercase tracking-[0.12em]">
                    Fecha / Autor
                  </th>
                  <th className="py-4 px-6 text-[11px] font-bold text-slate-500 uppercase tracking-[0.12em] text-right">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {news.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/50 transition-colors group"
                  >
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-4">
                        <div className="flex-shrink-0 w-16 h-12 rounded-lg bg-slate-100 overflow-hidden border border-slate-200">
                          {item.imagen ? (
                            <img
                              src={item.imagen}
                              alt="Miniatura"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <ImageIcon className="w-5 h-5 m-auto text-slate-300 mt-3" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900 group-hover:text-[#2A5FA0] transition-colors line-clamp-1">
                            {item.titulo}
                          </p>
                          <p className="text-xs text-slate-500 line-clamp-1 mt-0.5 max-w-md">
                            {item.resumen}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex flex-col gap-1">
                        <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          {item.fecha_display}
                        </span>
                        <span className="text-xs font-medium text-[#1B2A47] bg-[#F1F5FA] px-2 py-0.5 rounded w-fit">
                          {item.autor}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <a
                          href={`/noticia/${item.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="p-2 text-slate-400 hover:text-[#2A5FA0] hover:bg-[#F1F5FA] rounded-lg transition-colors"
                          title="Ver en la web"
                          aria-label={`Ver ${item.titulo} en la web`}
                        >
                          <Link className="w-4 h-4" />
                        </a>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="p-2 text-slate-400 hover:text-[#1B2A47] hover:bg-[#F1F5FA] rounded-lg transition-colors"
                          title="Editar noticia"
                          aria-label={`Editar ${item.titulo}`}
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteConfirm({ isOpen: true, item, loading: false })
                          }
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Eliminar noticia"
                          aria-label={`Eliminar ${item.titulo}`}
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
      </div>

      {/* Popup para Redactar / Editar Noticia */}
      <FormModal
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        onSubmit={handleSave}
        title={editingId ? "Editar Noticia" : "Redactar Nueva Noticia"}
        description="Complete el título, resumen, cuerpo e imagen destacada para publicar en el portal."
        icon={<Newspaper className="w-4 h-4 text-white" />}
        size="xl"
        isDirty={isDirty}
        submitting={isSaving}
        error={modalError}
        submitLabel={editingId ? "Guardar cambios" : "Publicar ahora"}
      >
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
                Título de la Noticia <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                autoFocus
                value={newPost.titulo}
                onChange={(e) => setNewPost({ ...newPost, titulo: e.target.value })}
                className="w-full px-4 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl focus:bg-white focus:border-[#2A5FA0] outline-none text-sm font-medium"
                placeholder="Ej: Gran Servicio de Acción de Gracias..."
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
                Resumen de Portada <span className="text-red-500">*</span>
              </label>
              <textarea
                required
                rows={2}
                value={newPost.resumen}
                onChange={(e) => setNewPost({ ...newPost, resumen: e.target.value })}
                className="w-full px-4 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl focus:bg-white focus:border-[#2A5FA0] outline-none text-sm resize-none font-medium"
                placeholder="Un texto corto y llamativo para la miniatura..."
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
                Cuerpo de la Noticia <span className="text-red-500">*</span>
              </label>
              <textarea
                required
                rows={8}
                value={newPost.contenido}
                onChange={(e) => setNewPost({ ...newPost, contenido: e.target.value })}
                className="w-full px-4 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl focus:bg-white focus:border-[#2A5FA0] outline-none text-sm resize-y font-medium"
                placeholder="Escribe aquí toda la información del evento..."
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="p-4 bg-[#F8FAFC] rounded-xl border border-slate-200">
              <label className="block text-xs font-semibold text-[#1B2A47] mb-3 flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-[#2A5FA0]" />
                Imagen Destacada
              </label>
              <div className="flex flex-col items-center">
                <label className="w-full h-44 border-2 border-dashed border-slate-300 rounded-xl hover:bg-white hover:border-[#2A5FA0] cursor-pointer transition-all overflow-hidden relative flex flex-col items-center justify-center bg-white">
                  {imagePreview ? (
                    <img
                      src={imagePreview}
                      className="w-full h-full object-cover"
                      alt="Preview"
                    />
                  ) : (
                    <div className="flex flex-col items-center text-slate-400">
                      <Plus className="w-6 h-6 mb-1" />
                      <span className="text-[11px] font-semibold text-slate-500">
                        Cargar imagen
                      </span>
                    </div>
                  )}
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*"
                    onChange={handleImageChange}
                  />
                </label>
                {imagePreview && (
                  <button
                    type="button"
                    onClick={() => {
                      setImageFile(null);
                      setImagePreview(null);
                      setNewPost((prev) => ({ ...prev, imagen: "" }));
                    }}
                    className="mt-2 text-xs font-semibold text-red-600 hover:text-red-700"
                  >
                    Quitar imagen
                  </button>
                )}
              </div>
            </div>

            <div className="p-4 bg-[#F8FAFC] rounded-xl border border-slate-200">
              <label className="block text-xs font-semibold text-[#1B2A47] mb-1.5">
                Autor / Departamento
              </label>
              <input
                type="text"
                value={newPost.autor}
                onChange={(e) => setNewPost({ ...newPost, autor: e.target.value })}
                className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl focus:border-[#2A5FA0] outline-none text-xs font-semibold"
                placeholder="Ej: Comunicaciones"
              />
            </div>
          </div>
        </div>
      </FormModal>

      {/* Confirmación para Eliminar Noticia */}
      <ConfirmModal
        isOpen={deleteConfirm.isOpen}
        onClose={() => setDeleteConfirm({ isOpen: false, item: null, loading: false })}
        onConfirm={executeDelete}
        loading={deleteConfirm.loading}
        variant="danger"
        title="Eliminar noticia"
        message={`¿Estás seguro de que deseas eliminar la noticia "${deleteConfirm.item?.titulo || ""}"? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar noticia"
      />
    </div>
  );
}
