import React, { useState, useEffect } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase';
import { Clock, Calendar, MapPin, ArrowRight } from 'lucide-react';
import { contactInfo } from '../../data/siteData';

export default function Services() {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      doc(db, 'config', 'schedules'),
      (snap) => {
        if (snap.exists()) setSchedules(snap.data().items || []);
        setLoading(false);
      },
      (err) => {
        console.error('Error al cargar horarios:', err);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const gridColsClass =
    schedules.length === 1
      ? 'grid-cols-1 max-w-2xl mx-auto'
      : schedules.length === 2
        ? 'grid-cols-1 md:grid-cols-2'
        : schedules.length === 4
          ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
          : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';

  return (
    <section
      id="servicios"
      className="py-12 sm:py-16 bg-[#F8FAFC] border-b border-slate-200/80"
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
        {/* Encabezado */}
        <div className="max-w-2xl mx-auto text-center mb-8 sm:mb-10">
          <div className="section-tag mb-2.5">Vida Congregacional</div>
          <h2 className="font-bold text-2xl sm:text-4xl text-[#1B2A47] mb-2">
            Horarios de Reunión
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Acompáñenos cada semana en nuestros cultos de adoración, oración y estudio de la Palabra
            de Dios junto a toda la familia.
          </p>
        </div>

        {/* Grilla de Horarios */}
        {loading ? (
          <div className="flex justify-center py-14">
            <div className="w-7 h-7 border-2 border-[#2A5FA0] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="w-full">
            {schedules.length > 0 ? (
              <div className={`grid ${gridColsClass} gap-6`}>
                {schedules.map((s, idx) => (
                  <div
                    key={idx}
                    className="group bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6 shadow-[0_2px_12px_-2px_rgba(27,42,71,0.04)] hover:shadow-[0_14px_30px_-8px_rgba(27,42,71,0.10)] hover:-translate-y-0.5 hover:border-[#2A5FA0]/40 transition-all duration-300"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3 mb-5">
                        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F1F5FA] text-xs font-semibold uppercase tracking-wide text-[#2A5FA0]">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>{s.dia}</span>
                        </span>
                        <div className="w-9 h-9 rounded-xl bg-[#F8FAFC] border border-slate-200/80 flex items-center justify-center text-[#1B2A47] group-hover:bg-[#1B2A47] group-hover:text-white transition-colors">
                          <Clock className="w-4 h-4" />
                        </div>
                      </div>

                      <h3 className="font-bold text-xl sm:text-2xl text-[#1B2A47] leading-snug">
                        {s.servicio}
                      </h3>
                    </div>

                    <div className="pt-5 border-t border-slate-100 flex items-center justify-between gap-3">
                      <span className="text-xs font-medium text-slate-500">Horario de inicio</span>
                      <span className="inline-flex items-center gap-2 px-4 py-2 bg-[#F1F5FA] text-[#1B2A47] font-bold text-sm sm:text-base rounded-xl">
                        {s.hora}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="w-full py-14 px-6 text-center bg-white border border-slate-200/90 rounded-2xl">
                <p className="text-sm text-slate-500">
                  No hay horarios publicados por el momento.
                </p>
              </div>
            )}

            {/* Barra de Bienvenida y Ubicación */}
            <div className="mt-8 p-5 sm:px-7 bg-white border border-slate-200/90 rounded-2xl shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3 text-xs sm:text-sm text-slate-600 text-center sm:text-left">
                <div className="hidden sm:flex w-10 h-10 rounded-xl bg-[#F1F5FA] items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4 text-[#2A5FA0]" />
                </div>
                <span>
                  <strong className="font-semibold text-[#1B2A47]">Templo Matriz:</strong>{' '}
                  {contactInfo.direccion} · Todos son bienvenidos
                </span>
              </div>
              <a
                href="#contacto"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs font-semibold shadow-xs transition-colors shrink-0 w-full sm:w-auto"
              >
                <span>Cómo llegar</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
