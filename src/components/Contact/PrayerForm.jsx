import React, { useState } from 'react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase';
import { Send } from 'lucide-react';

export default function PrayerForm() {
  const [formData, setFormData] = useState({
    nombre: '',
    telefono: '',
    email: '',
    mensaje: '',
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      await addDoc(collection(db, 'solicitudes_contacto'), {
        ...formData,
        estado: 'pendiente',
        createdAt: serverTimestamp(),
      });
      setSuccess(true);
      setFormData({ nombre: '', telefono: '', email: '', mensaje: '' });
      setTimeout(() => setSuccess(false), 8000);
    } catch (err) {
      console.error('Error enviando formulario:', err);
      setError('Ocurrió un error al enviar tus datos. Intenta nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="flex flex-col gap-4 w-full" onSubmit={handleSubmit}>
      {/* Modal de Confirmación */}
      {success && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-[#1B2A47]/40 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-2xl w-full max-w-sm p-7 shadow-2xl border border-slate-200 flex flex-col items-center text-center anim-form">
            <div className="w-12 h-12 bg-[#F1F5FA] border border-[#2A5FA0]/25 rounded-full flex items-center justify-center mb-4 text-[#2A5FA0]">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
            </div>
            <h3 className="text-lg font-bold text-[#1B2A47] mb-2">Solicitud Recibida</h3>
            <p className="text-slate-600 text-sm leading-relaxed mb-6">
              Su mensaje ha sido enviado correctamente. Pronto nos pondremos en contacto con usted.
            </p>
            <button
              type="button"
              onClick={() => setSuccess(false)}
              className="w-full py-3 bg-[#1B2A47] text-white text-sm font-semibold rounded-xl hover:bg-[#2A5FA0] transition-colors"
            >
              Entendido
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="p-3.5 bg-[#F1F5FA] text-[#1B2A47] text-xs font-medium border border-[#2A5FA0]/30 rounded-xl animate-shake">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-[#1B2A47]">Nombre y Apellido</span>
          <input
            type="text"
            placeholder="Ej. Juan Pérez"
            required
            value={formData.nombre}
            onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
            className="w-full px-4 py-3 text-sm bg-white border border-slate-200 rounded-xl text-[#1B2A47] placeholder:text-slate-400 focus:outline-none focus:border-[#2A5FA0] focus:ring-2 focus:ring-[#2A5FA0]/15 transition-all"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-[#1B2A47]">Teléfono / WhatsApp</span>
          <input
            type="tel"
            placeholder="+56 9 1234 5678"
            required
            value={formData.telefono}
            onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
            className="w-full px-4 py-3 text-sm bg-white border border-slate-200 rounded-xl text-[#1B2A47] placeholder:text-slate-400 focus:outline-none focus:border-[#2A5FA0] focus:ring-2 focus:ring-[#2A5FA0]/15 transition-all"
          />
        </label>
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-[#1B2A47]">
          Correo Electrónico <span className="font-normal text-slate-400">(Opcional)</span>
        </span>
        <input
          type="email"
          placeholder="correo@ejemplo.cl"
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          className="w-full px-4 py-3 text-sm bg-white border border-slate-200 rounded-xl text-[#1B2A47] placeholder:text-slate-400 focus:outline-none focus:border-[#2A5FA0] focus:ring-2 focus:ring-[#2A5FA0]/15 transition-all"
        />
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-[#1B2A47]">
          Mensaje o Petición de Oración
        </span>
        <textarea
          placeholder="Escriba su consulta o motivo de oración..."
          rows={4}
          value={formData.mensaje}
          onChange={(e) => setFormData({ ...formData, mensaje: e.target.value })}
          className="w-full px-4 py-3 text-sm bg-white border border-slate-200 rounded-xl text-[#1B2A47] placeholder:text-slate-400 focus:outline-none focus:border-[#2A5FA0] focus:ring-2 focus:ring-[#2A5FA0]/15 transition-all resize-y"
        />
      </label>

      <button
        type="submit"
        disabled={loading}
        className="w-full mt-2 py-3.5 min-h-[48px] font-semibold text-sm bg-[#1B2A47] text-white hover:bg-[#2A5FA0] shadow-xs hover:shadow-md transition-all rounded-xl flex items-center justify-center gap-2 disabled:opacity-60"
      >
        <span>{loading ? 'Enviando...' : 'Enviar Mensaje'}</span>
        {!loading && <Send className="w-4 h-4" />}
      </button>
    </form>
  );
}
