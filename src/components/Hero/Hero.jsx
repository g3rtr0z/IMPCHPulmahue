import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, onSnapshot, query, orderBy, limit } from 'firebase/firestore';
import { db } from '../../firebase';
import { ArrowRight, MapPin, ChevronDown } from 'lucide-react';

const FALLBACK_IMAGES = ['/hero.jpeg'];

export default function Hero() {
  const navigate = useNavigate();
  const [newsImages, setNewsImages] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);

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
      className="relative min-h-[100svh] flex flex-col justify-between bg-[#1B2A47] text-white pt-[68px] lg:pt-[76px] overflow-hidden"
    >
      {/* Capa de fondo: solo las fotos de las noticias (con respaldo /hero.jpeg) */}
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
        {/* Velo simétrico en azul institucional */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(to bottom, rgba(15, 26, 46, 0.74) 0%, rgba(27, 42, 71, 0.68) 45%, rgba(15, 26, 46, 0.88) 100%)',
          }}
        />
      </div>

      {/* Contenido central equilibrado */}
      <div className="relative z-10 flex-1 flex items-center justify-center w-full py-10 sm:py-14">
        <div className="max-w-[1280px] mx-auto w-full px-5 sm:px-8 lg:px-10">
          <div className="max-w-3xl mx-auto text-center flex flex-col items-center animate-fadeInUp">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/12 backdrop-blur-md border border-white/20 text-xs font-semibold tracking-wide text-white mb-6">
              <span className="w-1.5 h-1.5 rounded-full bg-white" />
              <span>Iglesia Metodista Pentecostal de Chile</span>
            </div>

            <h1 className="font-bold text-white text-3xl sm:text-5xl lg:text-[3.5rem] leading-[1.12] mb-5">
              Bienvenidos a la Casa de Dios
            </h1>

            <p className="text-sm sm:text-lg text-white/85 leading-relaxed max-w-2xl mb-6">
              Somos una iglesia de puertas abiertas en Padre Las Casas, Temuco. Les invitamos a
              congregarse junto a nosotros para buscar a Dios en oración, alabanza y comunión
              familiar.
            </p>

            <blockquote className="w-full max-w-xl mx-auto px-4 py-2 mb-8 border-y border-white/15">
              <p className="text-sm sm:text-base text-white/90 leading-relaxed">
                «Con amor eterno te he amado; por tanto, te prolongué mi misericordia.»
              </p>
              <footer className="mt-1 text-xs font-semibold text-white/70">
                Jeremías 31:3
              </footer>
            </blockquote>

            {/* Botones de Acción diferenciados */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3.5 w-full sm:w-auto">
              <a
                href="#servicios"
                onClick={(e) => handleAnchor(e, '#servicios')}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 min-h-[48px] text-sm font-semibold bg-[#2A5FA0] text-white hover:bg-[#3B72B8] border border-white/25 shadow-[0_10px_25px_-5px_rgba(15,26,46,0.45)] transition-all duration-200 rounded-xl group"
              >
                <span>Horarios de Reunión</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </a>

              <a
                href="#contacto"
                onClick={(e) => handleAnchor(e, '#contacto')}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 min-h-[48px] text-sm font-semibold bg-white text-[#1B2A47] hover:bg-[#F1F5FA] shadow-[0_10px_25px_-5px_rgba(15,26,46,0.35)] transition-all duration-200 rounded-xl"
              >
                <MapPin className="w-4 h-4 text-[#2A5FA0]" />
                <span>Ubicación y Contacto</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Franja inferior distribuida en todo el ancho institucional */}
      <div className="relative z-10 w-full pb-5 sm:pb-7">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 rounded-2xl bg-[#0F1A2E]/65 backdrop-blur-md border border-white/12 p-4 sm:p-5">
            <div className="text-center sm:text-left px-2">
              <p className="font-bold text-lg sm:text-xl text-white leading-none">15+</p>
              <p className="text-[11px] sm:text-xs font-medium text-white/70 mt-1.5">
                Años en Pulmahue
              </p>
            </div>
            <div className="text-center sm:text-left px-2">
              <p className="font-bold text-lg sm:text-xl text-white leading-none">6</p>
              <p className="text-[11px] sm:text-xs font-medium text-white/70 mt-1.5">
                Cuerpos y Departamentos
              </p>
            </div>
            <div className="text-center sm:text-left px-2">
              <p className="font-bold text-lg sm:text-xl text-white leading-none">
                11:00 <span className="text-xs font-semibold text-white/80">hrs</span>
              </p>
              <p className="text-[11px] sm:text-xs font-medium text-white/70 mt-1.5">
                Culto Dominical
              </p>
            </div>
            <div className="flex flex-col justify-center items-center sm:items-start text-center sm:text-left px-2">
              <p className="font-semibold text-xs sm:text-sm text-white leading-tight flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-white/80 shrink-0 hidden sm:inline" />
                <span>Los Queltehues 1230</span>
              </p>
              <p className="text-[11px] sm:text-xs font-medium text-white/70 mt-1">
                Padre Las Casas, Temuco
              </p>
            </div>
          </div>

          <div className="mt-4 hidden sm:flex justify-center">
            <a
              href="#servicios"
              onClick={(e) => handleAnchor(e, '#servicios')}
              aria-label="Desplazar a horarios de reunión"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-white text-[#1B2A47] hover:bg-[#F1F5FA] shadow-md transition-all"
            >
              <ChevronDown className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
