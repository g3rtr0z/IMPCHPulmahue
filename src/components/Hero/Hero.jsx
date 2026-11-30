import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, doc, onSnapshot, query, orderBy, limit } from 'firebase/firestore';
import { db } from '../../firebase';
import { ArrowRight, MapPin, ChevronDown, Clock, Building2 } from 'lucide-react';
import { contactInfo } from '../../data/siteData';

const FALLBACK_IMAGES = ['/hero.jpeg'];

export default function Hero() {
  const navigate = useNavigate();
  const [newsImages, setNewsImages] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [schedules, setSchedules] = useState([]);

  useEffect(() => {
    const q = query(collection(db, 'noticias'), orderBy('createdAt', 'desc'), limit(8));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const imgs = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          if (data?.imagen) imgs.push(data.imagen);
        });
        setNewsImages(imgs);
      },
      (error) => {
        console.error('Error al cargar fotos de noticias para el hero:', error);
      }
    );
    return () => unsubscribe();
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
        console.error('Error al cargar horarios para el hero:', error);
      }
    );
    return () => unsubscribe();
  }, []);

  const activeSchedules = schedules.filter((s) => s.activo !== false && s.dia && s.hora);
  const generalSchedules = activeSchedules.filter((s) =>
    (s.servicio || '').toLowerCase().includes('general')
  );
  const displaySchedules =
    generalSchedules.length > 0 ? generalSchedules : activeSchedules.slice(0, 2);
  const formatHora = (h) => (h && !h.toLowerCase().includes('hr') ? `${h} hrs` : h);
  const generalScheduleText =
    displaySchedules.length > 0
      ? displaySchedules.map((s) => `${s.dia} ${formatHora(s.hora)}`).join(' · ')
      : 'Jueves 20:00 hrs · Domingo 16:30 hrs';

  const backgroundImages = newsImages.length > 0 ? newsImages : FALLBACK_IMAGES;

  useEffect(() => {
    if (backgroundImages.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % backgroundImages.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [backgroundImages.length]);

  const currentIdx = activeIndex % backgroundImages.length;

  const handleAnchor = (e, hash) => {
    if (window.location.pathname !== '/') {
      e.preventDefault();
      navigate('/' + hash);
    }
  };

  return (
    <section
      id="inicio"
      className="relative min-h-[100svh] flex flex-col justify-between bg-[#0F1A2E] text-white pt-[68px] lg:pt-[76px] overflow-hidden"
    >
      {/* Capa de fondo: fotografías de noticias (con respaldo /hero.jpeg) */}
      <div className="absolute inset-0 z-0 pointer-events-none select-none" aria-hidden="true">
        {backgroundImages.map((src, idx) => (
          <img
            key={`${src}-${idx}`}
            src={src}
            alt=""
            className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-1000 ease-in-out ${
              idx === currentIdx ? 'opacity-100' : 'opacity-0'
            }`}
          />
        ))}
        {/* Velo corporativo en azul institucional profundo */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(95deg, rgba(15, 26, 46, 0.94) 0%, rgba(27, 42, 71, 0.84) 48%, rgba(15, 26, 46, 0.45) 100%)',
          }}
        />
      </div>

      {/* Cuerpo Principal Corporativo */}
      <div className="relative z-10 flex-1 flex items-center w-full py-12 sm:py-16">
        <div className="max-w-[1280px] mx-auto w-full px-5 sm:px-8 lg:px-10">
          <div className="max-w-3xl animate-fadeInUp">
            {/* Encabezado Institucional con Escudo */}
            <div className="inline-flex items-center gap-3 mb-6 pb-3 border-b border-white/15">
              <img
                src="/logo-impch.png"
                alt="Escudo IMPCH"
                className="w-8 h-8 object-contain"
              />
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-white/90">
                Iglesia Metodista Pentecostal de Chile · Pulmahue
              </span>
            </div>

            {/* Título Principal */}
            <h1 className="font-bold text-white text-3xl sm:text-5xl lg:text-[3.5rem] leading-[1.1] tracking-tight mb-6">
              ¡BIENVENIDOS A LA CASA DE DIOS!
            </h1>

            {/* Bloque Corporativo con Línea Lateral Azul Institucional */}
            <div className="border-l-[3px] border-[#2A5FA0] pl-5 sm:pl-6 space-y-4 mb-9 max-w-2xl">
              <p className="text-sm sm:text-lg text-white/85 leading-relaxed">
                Somos una iglesia de puertas abiertas en Padre Las Casas, Temuco. Les invitamos a
                congregarse junto a nosotros para buscar a Dios en oración, alabanza y comunión
                familiar.
              </p>
              <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                «Con amor eterno te he amado; por tanto, te prolongué mi misericordia.» —{' '}
                <strong className="font-semibold text-white">Jeremías 31:3</strong>
              </p>
            </div>

            {/* Botones Corporativos Diferenciados */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 w-full sm:w-auto">
              <a
                href="#servicios"
                onClick={(e) => handleAnchor(e, '#servicios')}
                className="inline-flex items-center justify-center gap-3 px-7 py-3.5 min-h-[48px] text-sm font-semibold bg-[#2A5FA0] text-white hover:bg-[#3B72B8] border border-white/20 shadow-lg transition-all duration-200 rounded-lg group"
              >
                <span>Horarios de Reunión</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </a>

              <a
                href="#contacto"
                onClick={(e) => handleAnchor(e, '#contacto')}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 min-h-[48px] text-sm font-semibold bg-white text-[#1B2A47] hover:bg-[#F1F5FA] shadow-lg transition-all duration-200 rounded-lg"
              >
                <MapPin className="w-4 h-4 text-[#2A5FA0]" />
                <span>Ubicación y Contacto</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Barra Inferior Institucional Corporativa a Ancho Completo */}
      <div className="relative z-10 w-full bg-[#0F1A2E]/85 backdrop-blur-md border-t border-white/15">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 py-4 sm:py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-0 sm:divide-x divide-white/15 flex-1">
            {/* Columna 1: Culto Principal */}
            <div className="flex items-center gap-3 sm:pr-6">
              <div className="w-9 h-9 rounded-lg bg-[#2A5FA0]/25 border border-[#2A5FA0]/40 flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-white/60">
                  Reunión General
                </p>
                <p className="text-xs sm:text-sm font-semibold text-white">
                  {generalScheduleText}
                </p>
              </div>
            </div>

            {/* Columna 2: Ubicación */}
            <div className="flex items-center gap-3 sm:px-6">
              <div className="w-9 h-9 rounded-lg bg-[#2A5FA0]/25 border border-[#2A5FA0]/40 flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-white/60">
                  Templo Matriz
                </p>
                <p className="text-xs sm:text-sm font-semibold text-white">
                  {contactInfo.direccion}
                </p>
              </div>
            </div>

            {/* Columna 3: Institucionalidad */}
            <div className="hidden sm:flex items-center gap-3 sm:pl-6">
              <div className="w-9 h-9 rounded-lg bg-[#2A5FA0]/25 border border-[#2A5FA0]/40 flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-white/60">
                  Vida Eclesiástica
                </p>
                <p className="text-xs sm:text-sm font-semibold text-white">
                  15+ Años · 6 Departamentos
                </p>
              </div>
            </div>
          </div>

          {/* Botón de Desplazamiento Inferior */}
          <div className="hidden lg:flex items-center pl-6 border-l border-white/15">
            <a
              href="#servicios"
              onClick={(e) => handleAnchor(e, '#servicios')}
              aria-label="Desplazar a horarios de reunión"
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-white text-[#1B2A47] hover:bg-[#F1F5FA] shadow-sm transition-colors"
            >
              <ChevronDown className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
