import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { storage, db } from '../../firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useAuth } from '../../context/AuthContext';
import { ChevronRight, Upload, X, Newspaper, Calendar, ArrowRight } from 'lucide-react';
import FormModal from '../shared/FormModal';
import ConfirmModal from '../shared/ConfirmModal';

export default function News() {
  const { isComms } = useAuth();
  const [news, setNews] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [newPost, setNewPost] = useState({
    titulo: '',
    resumen: '',
    contenido: '',
    autor: 'Comunicaciones',
  });
  const [modalError, setModalError] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState({
    isOpen: false,
    item: null,
    loading: false,
  });
  const navigate = useNavigate();

  const isDirty =
    showForm &&
    (Boolean(newPost.titulo.trim()) ||
      Boolean(newPost.resumen.trim()) ||
      Boolean(newPost.contenido.trim()) ||
      Boolean(imageFile));

  useEffect(() => {
    const q = query(collection(db, 'noticias'), orderBy('createdAt', 'desc'));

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
        console.error('Error al obtener noticias: ', error);
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleCreate = async () => {
    if (!isComms) return;
    if (!newPost.titulo.trim() || !newPost.resumen.trim() || !imageFile) {
      setModalError('Por favor completa todos los campos y selecciona una imagen.');
      return;
    }

    setIsUploading(true);
    setModalError('');

    try {
      const storageRef = ref(storage, `noticias/${Date.now()}_${imageFile.name}`);
      const uploadResult = await uploadBytes(storageRef, imageFile);
      const downloadURL = await getDownloadURL(uploadResult.ref);

      const post = {
        ...newPost,
        imagen: downloadURL,
        fecha_display: new Date().toLocaleDateString('es-CL'),
        createdAt: serverTimestamp(),
      };

      await addDoc(collection(db, 'noticias'), post);

      setNewPost({ titulo: '', resumen: '', contenido: '', autor: 'Comunicaciones' });
      setImageFile(null);
      setImagePreview(null);
      setShowForm(false);
    } catch (error) {
      setModalError('Error al guardar noticia: ' + error.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = (item) => {
    if (!isComms) return;
    setDeleteConfirm({ isOpen: true, item, loading: false });
  };

  const executeDelete = async () => {
    const item = deleteConfirm.item;
    if (!item) return;
    setDeleteConfirm((prev) => ({ ...prev, loading: true }));
    try {
      await deleteDoc(doc(db, 'noticias', item.id));
      setDeleteConfirm({ isOpen: false, item: null, loading: false });
    } catch (error) {
      console.error('Error al eliminar noticia:', error);
      setDeleteConfirm((prev) => ({ ...prev, loading: false }));
    }
  };

  const displayedNews = news.slice(0, 6);

  return (
    <section
      id="noticias"
      className="min-h-[calc(100svh-72px)] lg:min-h-[calc(100svh-80px)] flex items-center py-14 sm:py-20 bg-[#F8FAFC] border-b border-slate-200/80"
    >
      <div className="max-w-[1280px] mx-auto w-full px-5 sm:px-8 lg:px-10">
        {/* Encabezado en Estándar Flexbox */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10 sm:mb-12">
          <div className="flex-1 lg:max-w-[58%]">
            <span className="section-tag mb-2">Actualidad Congregacional</span>
            <h2 className="font-bold text-2xl sm:text-4xl text-[#1B2A47] mb-2">
              Noticias y actividades
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Manténgase informado sobre nuestros cultos especiales, aniversarios, encuentros de
              coros y actividades congregacionales.
            </p>
          </div>

          <div className="flex flex-wrap items-center lg:justify-end gap-3 shrink-0">
            {isComms && (
              <button
                type="button"
                onClick={() => {
                  setModalError('');
                  setShowForm(true);
                }}
                className="text-xs sm:text-sm font-semibold px-5 py-2.5 bg-[#2A5FA0] text-white hover:bg-[#1B2A47] transition-colors rounded-xl"
              >
                Nueva Noticia
              </button>
            )}

            <button
              type="button"
              onClick={() => navigate('/noticias')}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold px-5 py-2.5 bg-white text-[#1B2A47] border border-slate-200 hover:border-[#2A5FA0] hover:bg-[#F1F5FA] transition-colors rounded-xl shadow-2xs"
            >
              <span>Ver todas las noticias</span>
              <ArrowRight className="w-4 h-4 text-[#2A5FA0]" />
            </button>
          </div>
        </div>

        {/* Tarjetas de Noticias en Estándar Flexbox */}
        {isLoading ? (
          <div className="flex justify-center py-14">
            <div className="w-7 h-7 border-2 border-[#2A5FA0] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="flex flex-wrap items-stretch gap-6 lg:gap-7">
            {displayedNews.length > 0 ? (
              displayedNews.map((item) => (
                <article
                  key={item.id}
                  onClick={() => navigate(`/noticia/${item.id}`)}
                  className="w-full sm:w-[calc(50%-0.75rem)] lg:w-[calc(33.333%-1.167rem)] group cursor-pointer bg-white border border-slate-200/90 rounded-2xl overflow-hidden flex flex-col shadow-[0_2px_12px_-2px_rgba(27,42,71,0.04)] hover:shadow-[0_14px_30px_-8px_rgba(27,42,71,0.10)] hover:-translate-y-1 hover:border-[#2A5FA0]/40 transition-all duration-300"
                >
                  {/* Fotografía de Portada */}
                  <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                    {isComms && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(item);
                        }}
                        className="absolute top-3 right-3 z-20 w-8 h-8 flex items-center justify-center bg-white/95 rounded-full text-slate-600 hover:text-[#1B2A47] border border-slate-200 shadow-xs"
                        aria-label="Eliminar noticia"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                    <img
                      src={item.imagen}
                      alt={item.titulo}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>

                  {/* Contenido: Fecha, Título, Descripción breve y Botón "Leer más" */}
                  <div className="flex flex-col flex-grow p-6 sm:p-7">
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F1F5FA] text-[11px] font-semibold text-[#2A5FA0]">
                        <Calendar className="w-3 h-3" />
                        <time>{item.fecha_display}</time>
                      </span>
                      <span className="text-xs font-medium text-slate-500">{item.autor}</span>
                    </div>

                    <h3 className="font-bold text-lg sm:text-xl text-[#1B2A47] mb-2.5 leading-snug group-hover:text-[#2A5FA0] transition-colors">
                      {item.titulo}
                    </h3>
                    <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed mb-5">
                      {item.resumen}
                    </p>
                    <div className="mt-auto pt-4 border-t border-slate-100">
                      <span className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F1F5FA] group-hover:bg-[#1B2A47] text-[#1B2A47] group-hover:text-white border border-[#2A5FA0]/20 group-hover:border-[#1B2A47] text-xs font-semibold transition-all duration-200 w-full sm:w-fit">
                        <span>Leer más</span>
                        <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </div>
                </article>
              ))
            ) : (
              <div className="w-full py-16 px-6 text-center bg-white border border-slate-200/90 rounded-2xl flex flex-col items-center">
                <div className="w-12 h-12 rounded-2xl bg-[#F1F5FA] flex items-center justify-center mb-4">
                  <Newspaper className="w-6 h-6 text-[#2A5FA0]" />
                </div>
                <p className="text-sm font-semibold text-[#1B2A47] mb-1">
                  Aún no hay noticias publicadas
                </p>
                <p className="text-xs sm:text-sm text-slate-500 max-w-sm">
                  Próximamente compartiremos aquí las novedades y actividades de nuestra iglesia.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Popup para Nueva Noticia (Solo Comunicaciones) */}
      {isComms && (
        <>
          <FormModal
            isOpen={showForm}
            onClose={() => {
              setShowForm(false);
              setModalError('');
            }}
            onSubmit={handleCreate}
            title="Redactar Comunicado o Noticia"
            description="Publica una noticia oficial en la sección de actualidad congregacional."
            icon={<Newspaper className="w-4 h-4 text-white" />}
            size="lg"
            isDirty={isDirty}
            submitting={isUploading}
            error={modalError}
            submitLabel="Publicar noticia"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold mb-1.5 text-[#1B2A47]">
                  Título de la Noticia <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  autoFocus
                  value={newPost.titulo}
                  onChange={(e) => setNewPost({ ...newPost, titulo: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-200 focus:outline-none focus:border-[#2A5FA0] rounded-xl bg-[#F8FAFC] focus:bg-white text-sm"
                  required
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold mb-1.5 text-[#1B2A47]">
                  Breve Resumen <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={newPost.resumen}
                  onChange={(e) => setNewPost({ ...newPost, resumen: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-200 focus:outline-none focus:border-[#2A5FA0] rounded-xl bg-[#F8FAFC] focus:bg-white text-sm"
                  required
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold mb-1.5 text-[#1B2A47]">
                  Contenido del Artículo <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={newPost.contenido}
                  onChange={(e) => setNewPost({ ...newPost, contenido: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-200 focus:outline-none focus:border-[#2A5FA0] rounded-xl bg-[#F8FAFC] focus:bg-white text-sm min-h-[130px]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5 text-[#1B2A47]">
                  Imagen Portada <span className="text-red-500">*</span>
                </label>
                <input
                  type="file"
                  id="img-upload-news-modal"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <label
                  htmlFor="img-upload-news-modal"
                  className="flex items-center justify-center gap-2 w-full px-4 py-2.5 border border-dashed border-slate-300 hover:border-[#2A5FA0] rounded-xl bg-[#F8FAFC] cursor-pointer transition-colors"
                >
                  <Upload className="w-4 h-4 text-slate-500" />
                  <span className="text-xs font-medium text-slate-600 truncate">
                    {imageFile ? imageFile.name : 'Seleccionar imagen'}
                  </span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5 text-[#1B2A47]">
                  Autor / Departamento
                </label>
                <input
                  type="text"
                  value={newPost.autor}
                  onChange={(e) => setNewPost({ ...newPost, autor: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-200 focus:outline-none focus:border-[#2A5FA0] rounded-xl bg-[#F8FAFC] focus:bg-white text-sm"
                />
              </div>

              {imagePreview && (
                <div className="md:col-span-2">
                  <div className="relative w-36 h-24 rounded-xl overflow-hidden border border-slate-200">
                    <img src={imagePreview} alt="Vista previa" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        setImageFile(null);
                        setImagePreview(null);
                      }}
                      className="absolute top-1.5 right-1.5 bg-white p-1 rounded-full border border-slate-200 text-slate-700 shadow-xs"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </FormModal>

          <ConfirmModal
            isOpen={deleteConfirm.isOpen}
            onClose={() => setDeleteConfirm({ isOpen: false, item: null, loading: false })}
            onConfirm={executeDelete}
            loading={deleteConfirm.loading}
            variant="danger"
            title="Eliminar noticia"
            message={`¿Estás seguro de que deseas eliminar la noticia "${deleteConfirm.item?.titulo || ''}"?`}
            confirmLabel="Eliminar noticia"
          />
        </>
      )}
    </section>
  );
}
