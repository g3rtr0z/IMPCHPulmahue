import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { navLinks, contactInfo } from '../../data/siteData';
import { User, Menu, X, Phone, Mail, MapPin, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function Header() {
  const { currentUser, userRole, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeHash, setActiveHash] = useState(window.location.hash || '#inicio');

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 12);
      const sections = ['inicio', 'servicios', 'departamentos', 'noticias', 'contacto'];
      for (const section of sections) {
        const element = document.getElementById(section);
        if (element) {
          const rect = element.getBoundingClientRect();
          if (rect.top <= 110 && rect.bottom >= 110) {
            setActiveHash(`#${section}`);
            break;
          }
        }
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const handleNavClick = (e, href) => {
    setMobileOpen(false);
    if (href.startsWith('#')) {
      setActiveHash(href);
      if (location.pathname !== '/') {
        e.preventDefault();
        navigate('/' + href);
      }
    }
  };

  const handlePortal = () => {
    setMobileOpen(false);
    if (userRole === 'admin') window.location.href = '/admin';
    else if (userRole === 'pastor') window.location.href = '/pastor';
    else if (userRole === 'comunicaciones') window.location.href = '/comunicaciones';
    else if (userRole === 'jefe_coro_instrumental') window.location.href = '/coro';
    else logout().then(() => { window.location.href = '/'; });
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 w-full z-[100] bg-white/90 backdrop-blur-md border-b transition-all duration-300 ${
          scrolled
            ? 'border-slate-200/90 shadow-[0_4px_20px_-4px_rgba(27,42,71,0.07)]'
            : 'border-slate-200/70'
        }`}
      >
        <div className="max-w-[1280px] mx-auto w-full h-[68px] lg:h-[76px] px-5 sm:px-8 lg:px-10 flex items-center justify-between gap-4">
          {/* Identidad Institucional */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
              setMobileOpen(false);
              setActiveHash('#inicio');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-3 group shrink-0"
            aria-label="IMPCH Pulmahue — Inicio"
          >
            <img
              src="/logo-impch.png"
              alt="Escudo Oficial IMPCH"
              className="h-9 sm:h-10 w-auto object-contain transition-transform duration-300 group-hover:scale-105"
            />
            <div className="flex flex-col leading-tight">
              <span className="font-bold text-base sm:text-lg tracking-tight text-[#1B2A47]">
                IMPCH Pulmahue
              </span>
              <span className="text-[11px] font-medium text-slate-500">
                Iglesia Metodista Pentecostal
              </span>
            </div>
          </a>

          {/* Navegación Central (PC) */}
          <nav className="hidden lg:flex items-center gap-2" aria-label="Navegación principal">
            {navLinks.map((link) => {
              const isActive = activeHash === link.href && location.pathname === '/';
              return (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.href)}
                  className={`relative px-3.5 py-2 text-[13px] font-medium transition-colors duration-200 ${
                    isActive
                      ? 'text-[#1B2A47] font-semibold'
                      : 'text-slate-600 hover:text-[#1B2A47]'
                  }`}
                >
                  {link.label}
                  <span
                    className={`absolute bottom-0.5 left-3.5 right-3.5 h-[2px] rounded-full bg-[#2A5FA0] transition-all duration-200 ${
                      isActive ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-0'
                    }`}
                  />
                </a>
              );
            })}
          </nav>

          {/* Botón Intranet (PC) */}
          <div className="hidden lg:flex items-center">
            <button
              type="button"
              onClick={currentUser ? handlePortal : () => navigate('/login')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-[13px] font-semibold bg-[#1B2A47] text-white hover:bg-[#2A5FA0] shadow-xs hover:shadow-sm transition-all duration-200 rounded-xl"
            >
              <User className="w-4 h-4" />
              <span>{currentUser ? 'Ir al Portal' : 'Intranet'}</span>
            </button>
          </div>

          {/* Botón Menú (Celular / Tablet) */}
          <button
            type="button"
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 text-[#1B2A47] bg-slate-50 hover:bg-[#F1F5FA] border border-slate-200/80 rounded-xl transition-colors"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Menú Lateral Móvil */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-[150] bg-[#1B2A47]/40 backdrop-blur-xs lg:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'tween', duration: 0.24, ease: 'easeOut' }}
              className="fixed top-0 right-0 bottom-0 w-80 max-w-[86vw] z-[160] bg-white rounded-l-2xl flex flex-col shadow-2xl lg:hidden"
              aria-label="Menú móvil"
            >
              {/* Cabecera Drawer */}
              <div className="flex items-center justify-between px-5 h-[68px] border-b border-slate-200/80">
                <div className="flex items-center gap-2.5">
                  <img src="/logo-impch.png" alt="Logo IMPCH" className="h-8 w-auto" />
                  <div className="flex flex-col leading-tight">
                    <span className="font-bold text-sm text-[#1B2A47]">IMPCH Pulmahue</span>
                    <span className="text-[10px] text-slate-500">Padre Las Casas</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="w-10 h-10 flex items-center justify-center text-slate-500 hover:text-[#1B2A47] hover:bg-slate-100 rounded-xl transition-colors"
                  aria-label="Cerrar menú"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Enlaces */}
              <nav className="flex-1 overflow-y-auto px-4 py-6 flex flex-col gap-1.5">
                <p className="px-3 mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Menú Principal
                </p>
                {navLinks.map((link) => {
                  const isActive = activeHash === link.href && location.pathname === '/';
                  return (
                    <a
                      key={link.label}
                      href={link.href}
                      onClick={(e) => handleNavClick(e, link.href)}
                      className={`flex items-center justify-between px-4 min-h-[46px] text-sm font-medium rounded-xl transition-colors ${
                        isActive
                          ? 'bg-[#F1F5FA] text-[#1B2A47] font-semibold'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-[#1B2A47]'
                      }`}
                    >
                      <span>{link.label}</span>
                      <ChevronRight
                        className={`w-4 h-4 ${isActive ? 'text-[#2A5FA0]' : 'text-slate-300'}`}
                      />
                    </a>
                  );
                })}

                <div className="mt-6 p-4 rounded-xl bg-[#F8FAFC] border border-slate-200/80 space-y-3 text-xs text-slate-600">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2A5FA0]">
                    Información de Contacto
                  </p>
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-[#2A5FA0] shrink-0 mt-0.5" />
                    <span>{contactInfo.direccion}</span>
                  </div>
                  <a
                    href={`tel:${contactInfo.telefono.replace(/\s+/g, '')}`}
                    className="flex items-center gap-2.5 hover:text-[#1B2A47]"
                  >
                    <Phone className="w-4 h-4 text-[#2A5FA0] shrink-0" />
                    <span>{contactInfo.telefono}</span>
                  </a>
                  <a
                    href={`mailto:${contactInfo.email}`}
                    className="flex items-center gap-2.5 hover:text-[#1B2A47]"
                  >
                    <Mail className="w-4 h-4 text-[#2A5FA0] shrink-0" />
                    <span className="truncate">{contactInfo.email}</span>
                  </a>
                </div>
              </nav>

              {/* Acceso Intranet */}
              <div className="p-4 border-t border-slate-200/80">
                <button
                  type="button"
                  onClick={
                    currentUser
                      ? handlePortal
                      : () => {
                          navigate('/login');
                          setMobileOpen(false);
                        }
                  }
                  className="w-full flex items-center justify-center gap-2 py-3.5 text-sm font-semibold bg-[#1B2A47] text-white hover:bg-[#2A5FA0] transition-colors rounded-xl"
                >
                  <User className="w-4 h-4" />
                  <span>{currentUser ? 'Ir al Portal' : 'Acceso Intranet'}</span>
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
