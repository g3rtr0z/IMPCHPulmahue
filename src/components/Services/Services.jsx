import React, { useState, useEffect } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase';
import { Clock, Calendar, MapPin, BookOpen, Users, ExternalLink } from 'lucide-react';
import { contactInfo, servicios as fallbackServicios } from '../../data/siteData';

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

  const activeSchedules = schedules.filter((s) => s.activo !== false);
  const displaySchedules =
    activeSchedules.length > 0 ? activeSchedules : fallbackServicios;

  const flexBasisClass =
    displaySchedules.length === 1
      ? 'w-full max-w-2xl mx-auto'
      : displaySchedules.length === 2
        ? 'w-full md:w-[calc(50%-0.75rem)]'
        : displaySchedules.length === 4
          ? 'w-full sm:w-[calc(50%-0.75rem)] lg:w-[calc(25%-1.125rem)]'
          : 'w-full md:w-[calc(50%-0.75rem)] lg:w-[calc(33.333%-1rem)]';

  const getServiceIcon = (servicioName) => {
    const lower = (servicioName || '').toLowerCase();
    if (lower.includes('escuela') || lower.includes('estudio')) return BookOpen;
    if (lower.includes('joven') || lower.includes('dorca') || lower.includes('niñ'))
      return Users;
    return Clock;
  };

  return (
    <section
      id="servicios"
      className="min-h-[calc(100svh-72px)] lg:min-h-[calc(100svh-80px)] flex items-center py-14 sm:py-20 bg-[#F8FAFC] border-b border-slate-200/80"
    >
      <div className="max-w-[1280px] mx-auto w-full px-5 sm:px-8 lg:px-10">
        {/* Encabezado Centrado en Estándar Flexbox */}
        <div className="flex flex-col items-center text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          <span className="section-tag mb-2">Horarios de Reunión</span>
          <h2 className="font-bold text-2xl sm:text-4xl text-[#1B2A47] mb-3">
            Nuestros servicios
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Acompáñenos cada semana en nuestros cultos generales y actividades congregacionales para
            adorar a Dios y aprender de su Palabra en familia.
          </p>
        </div>

        {/* Tarjetas de Horarios en Estándar Flexbox (flex-wrap + items-stretch) */}
        {loading ? (
          <div className="flex justify-center py-14">
            <div className="w-7 h-7 border-2 border-[#2A5FA0] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="w-full">
            <div className="flex flex-wrap items-stretch gap-6">
              {displaySchedules.map((s, idx) => {
                const ServiceIcon = getServiceIcon(s.servicio || s.titulo);
                const serviceTitle = s.servicio || s.titulo || 'Culto general';
                const serviceTime = s.hora || s.horario || 'Por confirmar';

                return (
                  <div
                    key={idx}
                    className={`${flexBasisClass} group bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6 shadow-[0_2px_12px_-2px_rgba(27,42,71,0.04)] hover:shadow-[0_14px_30px_-8px_rgba(27,42,71,0.10)] hover:-translate-y-1 hover:border-[#2A5FA0]/40 transition-all duration-300`}
                  >
                    <div className="flex flex-col gap-4">
                      {/* Día e Icono representativo */}
                      <div className="flex items-center justify-between gap-3">
                        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F1F5FA] text-xs font-bold uppercase tracking-wider text-[#2A5FA0]">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>{s.dia}</span>
                        </span>
                        <div className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-slate-200/80 flex items-center justify-center text-[#1B2A47] group-hover:bg-[#1B2A47] group-hover:text-white transition-colors">
                          <ServiceIcon className="w-5 h-5" />
                        </div>
                      </div>

                      {/* Nombre del Servicio (y descripción opcional solo si existe en el registro) */}
                      <div>
                        <h3 className="font-bold text-xl sm:text-2xl text-[#1B2A47] leading-snug">
                          {serviceTitle}
                        </h3>
                        {s.descripcion && (
                          <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
                            {s.descripcion}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Horario */}
                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Horario
                      </span>
                      <span className="inline-flex items-center gap-2 px-4 py-2 bg-[#F1F5FA] text-[#1B2A47] font-bold text-sm sm:text-base rounded-xl">
                        <Clock className="w-4 h-4 text-[#2A5FA0]" />
                        <span>{serviceTime}</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Barra Inferior en Estándar Flexbox */}
            <div className="mt-8 p-5 sm:px-7 bg-white border border-slate-200/90 rounded-2xl shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 text-xs sm:text-sm text-slate-600 flex-1">
                <div className="w-10 h-10 rounded-xl bg-[#F1F5FA] flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4 text-[#2A5FA0]" />
                </div>
                <div>
                  <strong className="font-bold text-[#1B2A47]">
                    Ubicación del Templo:
                  </strong>{' '}
                  <span>{contactInfo.direccion}</span>
                </div>
              </div>

              <div className="flex lg:justify-end shrink-0">
                <a
                  href={contactInfo.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors w-full sm:w-auto"
                >
                  <MapPin className="w-4 h-4" />
                  <span>Cómo llegar</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
