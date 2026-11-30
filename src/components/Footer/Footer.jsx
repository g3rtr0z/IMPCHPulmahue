import React, { useState, useEffect } from 'react';
import { contactInfo, navLinks } from '../../data/siteData';
import { MapPin, Mail, Phone } from 'lucide-react';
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
  const [socials, setSocials] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchSocials = async () => {
      try {
        const docRef = doc(db, 'config', 'social');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          const activeSocials = [];
          if (data.facebook) activeSocials.push({ label: 'Facebook', href: data.facebook });
          if (data.instagram) activeSocials.push({ label: 'Instagram', href: data.instagram });
          if (data.youtube) activeSocials.push({ label: 'YouTube', href: data.youtube });
          setSocials(activeSocials);
        }
      } catch (err) {
        console.error('Error fetching social config:', err);
      }
    };
    fetchSocials();
  }, []);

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
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Identidad */}
          <div className="md:col-span-5 flex flex-col gap-4">
            <div className="flex items-center gap-3.5">
              <img
                src="/logo-impch.png"
                alt="Escudo Oficial IMPCH"
                className="h-11 w-auto object-contain bg-white rounded-xl p-1"
              />
              <div>
                <p className="font-bold text-lg text-white leading-tight">IMPCH Pulmahue</p>
                <p className="text-xs text-white/70">Iglesia Metodista Pentecostal de Chile</p>
              </div>
            </div>

            <p className="text-xs sm:text-sm leading-relaxed text-white/70 max-w-sm">
              Congregación cristiana dedicada a la proclamación del Evangelio de Jesucristo, la
              enseñanza bíblica y el servicio en Padre Las Casas, Región de La Araucanía.
            </p>

            {socials.length > 0 && (
              <div className="flex items-center gap-2.5 pt-1">
                {socials.map(({ href, label }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noreferrer noopener"
                    aria-label={label}
                    className="flex items-center justify-center w-10 h-10 border border-white/20 text-white/80 hover:text-white hover:border-white/50 bg-white/10 rounded-xl transition-colors"
                  >
                    {label === 'Facebook' && socialIcons.Facebook}
                    {label === 'Instagram' && socialIcons.Instagram}
                    {label === 'YouTube' && socialIcons.YouTube}
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Secciones */}
          <div className="md:col-span-3 flex flex-col gap-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-white pb-2.5 border-b border-white/15">
              Secciones
            </p>
            <nav className="flex flex-col gap-2.5" aria-label="Enlaces de pie de página">
              {navLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.href)}
                  className="text-xs sm:text-sm text-white/70 hover:text-white transition-colors w-fit"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </div>

          {/* Contacto */}
          <div className="md:col-span-4 flex flex-col gap-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-white pb-2.5 border-b border-white/15">
              Información Oficial
            </p>
            <div className="flex flex-col gap-3 text-xs sm:text-sm">
              <a
                href="https://maps.google.com/?q=IMPCH+Pulmahue,+Padre+Las+Casas,+Chile"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-2.5 text-white/75 hover:text-white transition-colors"
              >
                <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-white/75" />
                <span>{contactInfo.direccion}</span>
              </a>
              <a
                href={`mailto:${contactInfo.email}`}
                className="flex items-center gap-2.5 text-white/75 hover:text-white transition-colors"
              >
                <Mail className="w-4 h-4 shrink-0 text-white/75" />
                <span>{contactInfo.email}</span>
              </a>
              <a
                href={`tel:${contactInfo.telefono.replace(/\s+/g, '')}`}
                className="flex items-center gap-2.5 text-white/75 hover:text-white transition-colors"
              >
                <Phone className="w-4 h-4 shrink-0 text-white/75" />
                <span>{contactInfo.telefono}</span>
              </a>
            </div>

            <DynamicSchedules />
          </div>
        </div>
      </div>

      <div className="border-t border-white/15 bg-[#0F1A2E]/60">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
          <span className="text-xs text-white/60">
            © {new Date().getFullYear()} Iglesia Metodista Pentecostal de Chile — Pulmahue.
          </span>
          <span className="text-[11px] text-white/60">
            Padre Las Casas · Región de La Araucanía · Chile
          </span>
        </div>
      </div>
    </footer>
  );
}

function DynamicSchedules() {
  const [schedules, setSchedules] = useState([]);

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

  const sundayItems = schedules.filter((item) => item.dia.toLowerCase().includes('doming'));
  if (sundayItems.length === 0) return null;

  return (
    <div className="mt-2 space-y-2">
      {sundayItems.map((item, index) => (
        <div
          key={index}
          className="p-3.5 bg-white/10 border border-white/15 rounded-xl flex items-center justify-between gap-2"
        >
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-white/75">
              {item.dia}
            </p>
            <span className="text-xs text-white font-semibold">{item.servicio}</span>
          </div>
          <span className="text-xs text-white font-semibold bg-[#2A5FA0] px-3 py-1 rounded-lg">
            {item.hora}
          </span>
        </div>
      ))}
    </div>
  );
}
