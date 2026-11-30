import React, { useState, useEffect } from 'react';
import { contactInfo, navLinks, servicios as fallbackServicios } from '../../data/siteData';
import { MapPin, ExternalLink, Clock, MessageCircle } from 'lucide-react';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase';
import { useNavigate } from 'react-router-dom';

const socialIcons = {
  Facebook: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  ),
  Instagram: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  ),
  YouTube: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
      <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" fill="#1B2A47" />
    </svg>
  ),
};

export default function Footer() {
  const [socialConfig, setSocialConfig] = useState({});
  const [schedules, setSchedules] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchSocials = async () => {
      try {
        const docRef = doc(db, 'config', 'social');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setSocialConfig(docSnap.data());
        }
      } catch (err) {
        console.error('Error fetching social config:', err);
      }
    };
    fetchSocials();
  }, []);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      doc(db, 'config', 'schedules'),
      (snap) => {
        if (snap.exists()) {
          setSchedules(snap.data().items || []);
        }
      },
      (error) => {
        console.error('Error fetching real-time schedules:', error);
      }
    );
    return () => unsubscribe();
  }, []);

  const activeSchedules = schedules.filter((s) => s.activo !== false);
  const displaySchedules =
    activeSchedules.length > 0 ? activeSchedules : fallbackServicios;

  const whatsappUrl = `https://wa.me/${contactInfo.whatsappNumber}?text=${encodeURIComponent(
    'Hola, me gustaría recibir información sobre IMPCH Pulmahue.'
  )}`;

  const handleNavClick = (e, href) => {
    if (href.startsWith('#')) {
      e.preventDefault();
      if (window.location.pathname !== '/') {
        navigate('/' + href);
      } else {
        document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  return (
    <footer className="bg-[#1B2A47] text-white/80">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 py-14 sm:py-16">
        <div className="flex flex-col lg:flex-row justify-between gap-10">
          {/* Columna 1: Identidad */}
          <div className="w-full lg:w-[32%] flex flex-col gap-4">
            <div className="flex items-center gap-3.5">
              <img
                src="/logo-impch.png"
                alt="Logo IMPCH Pulmahue"
                className="h-11 w-auto object-contain"
              />
              <div>
                <p className="font-bold text-lg text-white leading-tight">IMPCH Pulmahue</p>
                <p className="text-xs text-white/70">Iglesia Metodista Pentecostal de Chile</p>
              </div>
            </div>

            <p className="text-xs sm:text-sm leading-relaxed text-white/75 max-w-sm">
              Somos una iglesia cristiana comprometida con compartir el mensaje de Jesucristo,
              fortalecer la fe y crecer como una familia espiritual en Padre Las Casas.
            </p>
          </div>

          {/* Columna 2: Navegación */}
          <div className="w-full sm:w-auto lg:w-[16%] flex flex-col gap-3">
            <p className="text-xs font-bold uppercase tracking-wider text-white pb-2.5 border-b border-white/15">
              Navegación
            </p>
            <nav className="flex flex-col gap-2.5" aria-label="Navegación de pie de página">
              {navLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.href)}
                  className="text-xs sm:text-sm text-white/75 hover:text-white transition-colors w-fit"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </div>

          {/* Columna 3: Servicios (Horarios de cultos, Ubicación y Cómo llegar) */}
          <div className="w-full lg:w-[26%] flex flex-col gap-3">
            <p className="text-xs font-bold uppercase tracking-wider text-white pb-2.5 border-b border-white/15">
              Servicios
            </p>
            <div className="space-y-2.5 text-xs sm:text-sm">
              <div className="space-y-1.5">
                {displaySchedules.slice(0, 3).map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-2 text-white/80">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#93C5FD] shrink-0" />
                      <span>
                        <strong className="text-white">{item.dia}:</strong>{' '}
                        {item.servicio || item.titulo}
                      </span>
                    </span>
                    <span className="text-xs font-semibold text-[#93C5FD] shrink-0">
                      {item.hora || item.horario}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-white/10 space-y-2">
                <p className="flex items-start gap-2 text-white/75 text-xs">
                  <MapPin className="w-4 h-4 text-[#93C5FD] shrink-0 mt-0.5" />
                  <span>{contactInfo.direccion}</span>
                </p>
                <a
                  href={contactInfo.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#93C5FD] hover:text-white transition-colors"
                >
                  <span>Cómo llegar en Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* Columna 4: Redes Sociales (Facebook, Instagram, YouTube, WhatsApp) */}
          <div className="w-full lg:w-[22%] flex flex-col gap-3">
            <p className="text-xs font-bold uppercase tracking-wider text-white pb-2.5 border-b border-white/15">
              Redes Sociales
            </p>
            <div className="flex flex-col gap-2.5 text-xs sm:text-sm">
              <a
                href={socialConfig.facebook || '#contacto'}
                target={socialConfig.facebook ? '_blank' : undefined}
                rel={socialConfig.facebook ? 'noopener noreferrer' : undefined}
                className="flex items-center gap-3 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-white/85 hover:text-white transition-colors"
              >
                {socialIcons.Facebook}
                <span>Facebook</span>
              </a>

              <a
                href={socialConfig.instagram || '#contacto'}
                target={socialConfig.instagram ? '_blank' : undefined}
                rel={socialConfig.instagram ? 'noopener noreferrer' : undefined}
                className="flex items-center gap-3 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-white/85 hover:text-white transition-colors"
              >
                {socialIcons.Instagram}
                <span>Instagram</span>
              </a>

              <a
                href={socialConfig.youtube || '#contacto'}
                target={socialConfig.youtube ? '_blank' : undefined}
                rel={socialConfig.youtube ? 'noopener noreferrer' : undefined}
                className="flex items-center gap-3 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-white/85 hover:text-white transition-colors"
              >
                {socialIcons.YouTube}
                <span>YouTube</span>
              </a>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 px-3.5 py-2 rounded-xl bg-[#2A5FA0] hover:bg-[#3B72B8] text-white font-semibold transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Línea Inferior de Derechos Reservados en Estándar Flexbox */}
      <div className="border-t border-white/15 bg-[#0F1A2E]/70">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
          <span className="text-xs text-white/70">
            © 2026 IMPCH Pulmahue. Todos los derechos reservados.
          </span>
          <span className="text-[11px] text-white/60">
            Padre Las Casas · Región de La Araucanía · Chile
          </span>
        </div>
      </div>
    </footer>
  );
}
