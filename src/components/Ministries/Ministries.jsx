import React, { useState, useEffect } from 'react';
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
} from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../context/AuthContext';
import { ministerios as defaultMinisterios } from '../../data/siteData';
import MinistryCard from './MinistryCard';
import { Plus, X, Users, Calendar, User, Check } from 'lucide-react';

const EMPTY_DEPT = {
  titulo: '',
  subtitulo: '',
  descripcion: '',
  imagen: '',
  lider: '',
  horario: '',
  miembros: '',
  mision: '',
};

export default function Ministries() {
  const { userRole } = useAuth();
  const canManage =
    userRole === 'admin' || userRole === 'pastor' || userRole === 'comunicaciones';

  const [customDepts, setCustomDepts] = useState([]);
  const [selectedMinistry, setSelectedMinistry] = useState(null);
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingDeptId, setEditingDeptId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_DEPT);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'departamentos'), orderBy('createdAt', 'asc'));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setCustomDepts(snap.docs.map((d) => ({ id: d.id, ...d.data(), isFirestore: true })));
      },
      (err) => {
        console.error('Error cargando departamentos:', err);
      }
    );
    return () => unsubscribe();
  }, []);

  const displayedMinisterios = customDepts.length > 0 ? customDepts : defaultMinisterios;

  const handleOpenNew = () => {
    setEditingDeptId(null);
    setFormData(EMPTY_DEPT);
    setShowFormModal(true);
  };

  const handleOpenEdit = (dept) => {
    setEditingDeptId(dept.isFirestore ? dept.id : null);
    setFormData({
      titulo: dept.titulo || '',
      subtitulo: dept.subtitulo || '',
      descripcion: dept.descripcion || '',
      imagen: dept.imagen || '',
      lider: dept.detalle?.lider || dept.lider || '',
      horario: dept.detalle?.horario || dept.horario || '',
      miembros: dept.detalle?.miembros || dept.miembros || '',
      mision: dept.detalle?.mision || dept.mision || '',
    });
    setShowFormModal(true);
  };

  const handleSaveDept = async (e) => {
    e.preventDefault();
    if (!canManage || !formData.titulo.trim()) return;

    setSaving(true);
    try {
      const payload = {
        titulo: formData.titulo.trim(),
        subtitulo: formData.subtitulo.trim() || 'Departamento',
        descripcion: formData.descripcion.trim(),
        imagen:
          formData.imagen.trim() ||
          'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?w=800&h=550&fit=crop',
        detalle: {
          lider: formData.lider.trim() || 'Encargado de Departamento',
          horario: formData.horario.trim() || 'Reuniones semanales',
          miembros: formData.miembros.trim() || 'Hermanos de la congregación',
          mision: formData.mision.trim(),
        },
        updatedAt: serverTimestamp(),
      };

      if (editingDeptId) {
        await updateDoc(doc(db, 'departamentos', editingDeptId), payload);
      } else {
        await addDoc(collection(db, 'departamentos'), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      setShowFormModal(false);
      setFormData(EMPTY_DEPT);
      setEditingDeptId(null);
    } catch (err) {
      console.error('Error guardando departamento:', err);
      alert('No se pudo guardar el departamento.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDept = async (dept) => {
    if (!canManage || !dept.isFirestore) return;
    if (!window.confirm(`¿Desea eliminar el departamento "${dept.titulo}"?`)) return;
    try {
      await deleteDoc(doc(db, 'departamentos', dept.id));
    } catch (err) {
      console.error('Error eliminando departamento:', err);
    }
  };

  return (
    <section
      id="departamentos"
      className="min-h-[calc(100svh-72px)] lg:min-h-[calc(100svh-80px)] flex items-center py-14 sm:py-20 bg-white border-b border-slate-200/80"
    >
      <div className="max-w-[1280px] mx-auto w-full px-5 sm:px-8 lg:px-10">
        {/* Encabezado en Estándar Flexbox (Título y subtítulo juntos) */}
        <div
          className={`mb-10 sm:mb-12 flex flex-col ${
            canManage
              ? 'sm:flex-row sm:items-end justify-between text-left'
              : 'items-center text-center max-w-2xl mx-auto'
          } gap-4`}
        >
          <div className={canManage ? 'max-w-2xl' : ''}>
            <span className="section-tag mb-2">Cuerpos y Ministerios</span>
            <h2 className="font-bold text-2xl sm:text-4xl text-[#1B2A47] mb-3">
              Nuestros departamentos
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Contamos con diversos departamentos donde niños, jóvenes, damas, varones y músicos
              pueden servir a Dios y crecer en comunión.
            </p>
          </div>

          {canManage && (
            <button
              type="button"
              onClick={handleOpenNew}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors shrink-0 self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Agregar Departamento</span>
            </button>
          )}
        </div>

        {/* Tarjetas en Estándar Flexbox (flex-wrap + items-stretch) */}
        <div className="flex flex-wrap items-stretch gap-6 lg:gap-7">
          {displayedMinisterios.map((m) => (
            <div
              key={m.id || m.titulo}
              className="w-full sm:w-[calc(50%-0.75rem)] lg:w-[calc(33.333%-1.167rem)] flex"
            >
              <MinistryCard
                m={m}
                onSelect={() => setSelectedMinistry(m)}
                canManage={canManage}
                onEdit={() => handleOpenEdit(m)}
                onDelete={m.isFirestore ? () => handleDeleteDept(m) : null}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Modal de Detalle del Departamento ("Conocer más") */}
      {selectedMinistry && (
        <div
          className="fixed inset-0 z-[180] flex items-center justify-center p-4 bg-[#0F1A2E]/60 backdrop-blur-xs animate-fadeIn"
          onClick={() => setSelectedMinistry(null)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-56 sm:h-64 bg-slate-100">
              <img
                src={selectedMinistry.imagen}
                alt={selectedMinistry.titulo}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0F1A2E]/85 via-[#0F1A2E]/30 to-transparent" />
              <button
                type="button"
                onClick={() => setSelectedMinistry(null)}
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/90 text-[#1B2A47] hover:bg-white flex items-center justify-center shadow-sm transition-colors"
                aria-label="Cerrar detalle"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute bottom-4 left-6 right-6 text-white">
                <span className="inline-block px-3 py-1 rounded-full bg-[#2A5FA0] text-[11px] font-semibold uppercase tracking-wider mb-2">
                  {selectedMinistry.subtitulo || 'Departamento'}
                </span>
                <h3 className="text-2xl font-bold">{selectedMinistry.titulo}</h3>
              </div>
            </div>

            <div className="p-6 sm:p-7 space-y-5">
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {selectedMinistry.descripcion}
              </p>

              {selectedMinistry.detalle?.mision && (
                <div className="p-4 rounded-xl bg-[#F1F5FA] border border-[#2A5FA0]/20 text-xs sm:text-sm text-[#1B2A47]">
                  <strong className="block text-[11px] uppercase tracking-wider text-[#2A5FA0] mb-1">
                    Propósito y Misión
                  </strong>
                  {selectedMinistry.detalle.mision}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80">
                  <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#2A5FA0] mb-1">
                    <User className="w-3.5 h-3.5" />
                    <span>Liderazgo</span>
                  </span>
                  <p className="font-semibold text-[#1B2A47]">
                    {selectedMinistry.detalle?.lider || 'Líder de Departamento'}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80">
                  <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#2A5FA0] mb-1">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Reuniones</span>
                  </span>
                  <p className="font-semibold text-[#1B2A47]">
                    {selectedMinistry.detalle?.horario || 'Reuniones semanales'}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80">
                  <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#2A5FA0] mb-1">
                    <Users className="w-3.5 h-3.5" />
                    <span>Integrantes</span>
                  </span>
                  <p className="font-semibold text-[#1B2A47]">
                    {selectedMinistry.detalle?.miembros || 'Congregación'}
                  </p>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <a
                  href="#contacto"
                  onClick={() => setSelectedMinistry(null)}
                  className="px-5 py-2.5 rounded-xl bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs sm:text-sm font-semibold transition-colors"
                >
                  Consultar sobre este departamento
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Administrable para Agregar / Editar Departamento */}
      {canManage && showFormModal && (
        <div className="fixed inset-0 z-[190] flex items-center justify-center p-4 bg-[#0F1A2E]/60 backdrop-blur-xs animate-fadeIn overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 sm:p-7 shadow-2xl border border-slate-200 relative my-8">
            <button
              type="button"
              onClick={() => setShowFormModal(false)}
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-[#1B2A47] mb-1">
              {editingDeptId ? 'Editar Departamento' : 'Nuevo Departamento'}
            </h3>
            <p className="text-xs text-slate-500 mb-5">
              Administre la información visible en la sección «Nuestros departamentos».
            </p>

            <form onSubmit={handleSaveDept} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                    Nombre del Departamento *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.titulo}
                    onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
                    placeholder="Ej. Coro Instrumental"
                    className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                    Subtítulo / Área
                  </label>
                  <input
                    type="text"
                    value={formData.subtitulo}
                    onChange={(e) => setFormData({ ...formData, subtitulo: e.target.value })}
                    placeholder="Ej. Ministerio de Alabanza"
                    className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                  Breve Descripción *
                </label>
                <textarea
                  rows={2}
                  required
                  value={formData.descripcion}
                  onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                  URL de Imagen
                </label>
                <input
                  type="url"
                  value={formData.imagen}
                  onChange={(e) => setFormData({ ...formData, imagen: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                    Responsable
                  </label>
                  <input
                    type="text"
                    value={formData.lider}
                    onChange={(e) => setFormData({ ...formData, lider: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                    Horario
                  </label>
                  <input
                    type="text"
                    value={formData.horario}
                    onChange={(e) => setFormData({ ...formData, horario: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                    Integrantes
                  </label>
                  <input
                    type="text"
                    value={formData.miembros}
                    onChange={(e) => setFormData({ ...formData, miembros: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#1B2A47] focus:bg-white focus:outline-none focus:border-[#2A5FA0]"
                  />
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-semibold text-white bg-[#1B2A47] hover:bg-[#2A5FA0] disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  <span>{saving ? 'Guardando...' : 'Guardar'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
