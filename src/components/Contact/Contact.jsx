import React, { useState, useEffect } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import PrayerForm from './PrayerForm';
import { contactInfo } from '../../data/siteData';
import { MapPin, Phone, Mail, ExternalLink, MessageCircle } from 'lucide-react';

export default function Contact() {
  const [socials, setSocials] = useState([]);

  useEffect(() => {
    const fetchSocials = async () => {
      try {
        const docRef = doc(db, 'config', 'social');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          const active = [];
          if (data.facebook) active.push({ label: 'Facebook', href: data.facebook });
          if (data.instagram) active.push({ label: 'Instagram', href: data.instagram });
          if (data.youtube) active.push({ label: 'YouTube', href: data.youtube });
          setSocials(active);
        }
      } catch (err) {
        console.error('Error cargando redes sociales:', err);
      }
    };
    fetchSocials();
  }, []);

  const whatsappUrl = `https://wa.me/${contactInfo.whatsappNumber}?text=${encodeURIComponent(
    'Hola, me gustaría recibir información sobre las reuniones de IMPCH Pulmahue.'
  )}`;

  return (
    <section
      id="contacto"
      className="min-h-[calc(100svh-72px)] lg:min-h-[calc(100svh-80px)] flex items-center py-14 sm:py-20 bg-white border-b border-slate-200/80"
    >
      <div className="max-w-[1280px] mx-auto w-full px-5 sm:px-8 lg:px-10">
        {/* Encabezado Centrado en Estándar Flexbox */}
        <div className="flex flex-col items-center text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          <span className="section-tag mb-2">Ubicación y Atención</span>
          <h2 className="font-bold text-2xl sm:text-4xl text-[#1B2A47] mb-3">
            Contáctanos
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Nuestra iglesia tiene las puertas abiertas para usted y su familia. Escríbanos o
            comuníquese directamente por WhatsApp.
          </p>
        </div>

        {/* Contenedor Principal en Estándar Flexbox (50% Formulario + 50% Mapa con items-stretch) */}
        <div className="flex flex-col lg:flex-row items-stretch gap-8 lg:gap-10">
          {/* Columna Izquierda Flex: Formulario de Contacto */}
          <div className="w-full lg:w-1/2 bg-[#F8FAFC] border border-slate-200/90 rounded-2xl p-6 sm:p-8 lg:p-9 flex flex-col">
            <div className="mb-6 pb-4 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-[#2A5FA0] mb-1">
                  Formulario de Contacto
                </span>
                <h3 className="font-bold text-xl text-[#1B2A47]">
                  Envíanos un mensaje
                </h3>
              </div>

              {/* Botón Directo de WhatsApp */}
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#2A5FA0] hover:bg-[#1B2A47] text-white text-xs font-semibold shadow-xs transition-colors shrink-0"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Escribir por WhatsApp</span>
              </a>
            </div>

            <div className="flex-grow">
              <PrayerForm />
            </div>
          </div>

          {/* Columna Derecha Flex: Mapa de Google Maps y Datos Oficiales */}
          <div className="w-full lg:w-1/2 bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs flex flex-col">
            <div className="relative w-full h-72 sm:h-80 lg:flex-grow min-h-[280px] bg-slate-100">
              <iframe
                title="Ubicación IMPCH Pulmahue"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                loading="lazy"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
                src="https://maps.google.com/maps?q=IMPCH%20Pulmahue,%20Padre%20Las%20Casas,%20Chile&t=&z=15&ie=UTF8&iwloc=&output=embed"
                className="absolute inset-0 w-full h-full"
              />
            </div>

            {/* Ficha Institucional de Dirección, Teléfono, Correo y Redes */}
            <div className="p-6 sm:p-7 bg-[#1B2A47] text-white space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-2">
                  <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-white/70">
                    Dirección del Templo
                  </span>
                  <p className="text-sm sm:text-base font-semibold text-white flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-[#93C5FD] shrink-0 mt-1" />
                    <span>{contactInfo.direccion}</span>
                  </p>
                </div>

                <a
                  href={contactInfo.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-semibold bg-white text-[#1B2A47] hover:bg-[#F1F5FA] rounded-xl transition-colors shrink-0 shadow-xs"
                >
                  <span>Cómo llegar</span>
                  <ExternalLink className="w-4 h-4 text-[#2A5FA0]" />
                </a>
              </div>

              <div className="pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm text-white/85">
                <div className="flex flex-wrap items-center gap-5">
                  <a
                    href={`tel:${contactInfo.telefono.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-2 hover:text-white transition-colors"
                  >
                    <Phone className="w-4 h-4 text-[#93C5FD]" />
                    <span>{contactInfo.telefono}</span>
                  </a>
                  <a
                    href={`mailto:${contactInfo.email}`}
                    className="inline-flex items-center gap-2 hover:text-white transition-colors"
                  >
                    <Mail className="w-4 h-4 text-[#93C5FD]" />
                    <span>{contactInfo.email}</span>
                  </a>
                </div>

                {socials.length > 0 && (
                  <div className="flex items-center gap-2">
                    {socials.map((s) => (
                      <a
                        key={s.label}
                        href={s.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors"
                      >
                        {s.label}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
