import PrayerForm from './PrayerForm';
import { contactInfo } from '../../data/siteData';
import { MapPin, Phone, Mail, ExternalLink } from 'lucide-react';

export default function Contact() {
  return (
    <section
      id="contacto"
      className="py-12 sm:py-16 bg-white border-b border-slate-200/80"
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
        {/* Encabezado */}
        <div className="max-w-2xl mx-auto text-center mb-8 sm:mb-10">
          <div className="section-tag mb-2.5">Atención Pastoral y Ubicación</div>
          <h2 className="font-bold text-2xl sm:text-4xl text-[#1B2A47] mb-2">
            Contacto y Visitas
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Nuestra iglesia tiene las puertas abiertas para usted y su familia. Escríbanos si desea
            conocer más sobre nuestras reuniones o solicitar oración.
          </p>
        </div>

        {/* Grilla Responsiva */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Columna Izquierda: Formulario */}
          <div className="lg:col-span-6 bg-[#F8FAFC] border border-slate-200/90 rounded-2xl p-6 sm:p-8 lg:p-10 flex flex-col">
            <div className="mb-6 pb-5 border-b border-slate-200/80">
              <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-[#2A5FA0] mb-1.5">
                Escríbanos
              </span>
              <h3 className="font-bold text-xl sm:text-2xl text-[#1B2A47]">
                Póngase en contacto con nosotros
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Complete sus datos y nos comunicaremos con usted a la brevedad.
              </p>
            </div>

            <div className="flex-grow">
              <PrayerForm />
            </div>
          </div>

          {/* Columna Derecha: Mapa e Información */}
          <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs flex flex-col">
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

            {/* Ficha de Dirección en Azul Institucional */}
            <div className="p-6 sm:p-7 bg-[#1B2A47] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="space-y-2.5">
                <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-white/70">
                  Templo Matriz · IMPCH Pulmahue
                </span>
                <p className="text-sm sm:text-base font-semibold text-white flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-white/85 shrink-0 mt-1" />
                  <span>{contactInfo.direccion}</span>
                </p>
                <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-white/80 pt-0.5">
                  <a
                    href={`tel:${contactInfo.telefono.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-2 hover:text-white transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-white/75" />
                    <span>{contactInfo.telefono}</span>
                  </a>
                  <a
                    href={`mailto:${contactInfo.email}`}
                    className="inline-flex items-center gap-2 hover:text-white transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5 text-white/75" />
                    <span>{contactInfo.email}</span>
                  </a>
                </div>
              </div>

              <a
                href="https://maps.google.com/?q=IMPCH+Pulmahue,+Padre+Las+Casas,+Chile"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] text-xs sm:text-sm font-semibold bg-white text-[#1B2A47] hover:bg-[#F1F5FA] rounded-xl transition-colors shrink-0 shadow-xs"
              >
                <span>Cómo llegar</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
