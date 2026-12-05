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
import { Plus, Users, Calendar, User } from 'lucide-react';
import Modal from '../shared/Modal';
import FormModal from '../shared/FormModal';
import ConfirmModal from '../shared/ConfirmModal';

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
  const [initialForm, setInitialForm] = useState(EMPTY_DEPT);
  const [modalError, setModalError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState({
    isOpen: false,
    dept: null,
    loading: false,
  });

  const isFormDirty =
    showFormModal && JSON.stringify(formData) !== JSON.stringify(initialForm);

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
    setInitialForm(EMPTY_DEPT);
    setModalError('');
    setShowFormModal(true);
  };

  const handleOpenEdit = (dept) => {
    const next = {
      titulo: dept.titulo || '',
      subtitulo: dept.subtitulo || '',
      descripcion: dept.descripcion || '',
      imagen: dept.imagen || '',
      lider: dept.detalle?.lider || dept.lider || '',
      horario: dept.detalle?.horario || dept.horario || '',
      miembros: dept.detalle?.miembros || dept.miembros || '',
      mision: dept.detalle?.mision || dept.mision || '',
    };
    setEditingDeptId(dept.isFirestore ? dept.id : null);
    setFormData(next);
    setInitialForm(next);
    setModalError('');
    setShowFormModal(true);
  };

  const handleSaveDept = async () => {
    if (!canManage || !formData.titulo.trim()) {
      setModalError('Ingrese el nombre del departamento.');
      return;
    }

    setSaving(true);
    setModalError('');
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
      setInitialForm(EMPTY_DEPT);
      setEditingDeptId(null);
    } catch (err) {
      console.error('Error guardando departamento:', err);
      setModalError('No se pudo guardar el departamento. Intente nuevamente.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDept = (dept) => {
    if (!canManage || !dept.isFirestore) return;
    setDeleteConfirm({ isOpen: true, dept, loading: false });
  };

  const executeDeleteDept = async () => {
    const dept = deleteConfirm.dept;
    if (!dept) return;
    setDeleteConfirm((prev) => ({ ...prev, loading: true }));
    try {
      await deleteDoc(doc(db, 'departamentos', dept.id));
      setDeleteConfirm({ isOpen: false, dept: null, loading: false });
    } catch (err) {
      console.error('Error eliminando departamento:', err);
      setDeleteConfirm((prev) => ({ ...prev, loading: false }));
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
      <Modal
        isOpen={Boolean(selectedMinistry)}
        onClose={() => setSelectedMinistry(null)}
        title={selectedMinistry?.titulo || ''}
        description={selectedMinistry?.subtitulo || 'Departamento'}
        icon={<Users className="w-4 h-4 text-white" />}
        size="lg"
        footer={
          <a
            href="#contacto"
            onClick={() => setSelectedMinistry(null)}
            className="px-5 py-2.5 rounded-xl bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs sm:text-sm font-semibold transition-colors"
          >
            Consultar sobre este departamento
          </a>
        }
      >
        {selectedMinistry && (
          <div className="space-y-5">
            {selectedMinistry.imagen && (
              <div className="h-52 sm:h-60 rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                <img
                  src={selectedMinistry.imagen}
                  alt={selectedMinistry.titulo}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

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
          </div>
        )}
      </Modal>

      {/* Modal Administrable para Agregar / Editar Departamento */}
      {canManage && (
        <>
          <FormModal
            isOpen={showFormModal}
            onClose={() => setShowFormModal(false)}
            onSubmit={handleSaveDept}
            title={editingDeptId ? 'Editar Departamento' : 'Nuevo Departamento'}
            description="Administre la información visible en la sección «Nuestros departamentos»."
            icon={<Users className="w-4 h-4 text-white" />}
            size="md"
            isDirty={isFormDirty}
            submitting={saving}
            error={modalError}
            submitLabel={editingDeptId ? 'Guardar cambios' : 'Crear departamento'}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#1B2A47] mb-1">
                  Nombre del Departamento <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  autoFocus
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
                Breve Descripción <span className="text-red-500">*</span>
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
          </FormModal>

          <ConfirmModal
            isOpen={deleteConfirm.isOpen}
            onClose={() => setDeleteConfirm({ isOpen: false, dept: null, loading: false })}
            onConfirm={executeDeleteDept}
            loading={deleteConfirm.loading}
            variant="danger"
            title="Eliminar departamento"
            message={`¿Deseas eliminar el departamento "${deleteConfirm.dept?.titulo || ''}"?`}
            confirmLabel="Eliminar departamento"
          />
        </>
      )}
    </section>
  );
}
