import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, onSnapshot, query, orderBy, limit } from 'firebase/firestore';
import { db } from '../../firebase';
import { ArrowRight, Clock, ChevronDown } from 'lucide-react';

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
    } else {
      e.preventDefault();
      document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section
      id="inicio"
      className="relative min-h-[100svh] flex flex-col justify-center items-center bg-[#0F1A2E] text-white pt-[72px] lg:pt-[80px] overflow-hidden"
    >
      {/* Fotografías reales de la congregación con velo centrado en azul institucional */}
      <div className="absolute inset-0 z-0 pointer-events-none select-none" aria-hidden="true">
        {backgroundImages.map((src, idx) => (
          <img
            key={`${src}-${idx}`}
            src={src}
            alt=""
            className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-1000 ease-in-out ${
              idx === currentIdx ? 'opacity-100 scale-100' : 'opacity-0 scale-105'
            }`}
          />
        ))}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(27, 42, 71, 0.72) 0%, rgba(15, 26, 46, 0.90) 85%)',
          }}
        />
      </div>

      {/* Composición Central Simétrica en Flexbox */}
      <div className="relative z-10 max-w-[1280px] mx-auto w-full px-5 sm:px-8 lg:px-10 py-14 flex flex-col items-center text-center animate-fadeInUp">
        {/* Escudo Institucional */}
        <img
          src="/logo-impch.png"
          alt="Escudo Oficial IMPCH"
          className="w-16 h-16 sm:w-20 sm:h-20 object-contain mb-6 drop-shadow-[0_8px_24px_rgba(15,26,46,0.6)]"
        />

        {/* Título Principal */}
        <h1 className="font-bold text-white text-3xl sm:text-5xl lg:text-[4rem] leading-[1.1] tracking-tight max-w-4xl mb-5">
          ¡Bienvenido a tu casa!
        </h1>

        {/* Subtítulo */}
        <p className="text-base sm:text-xl text-white/90 leading-relaxed max-w-2xl mb-9">
          Un lugar donde encontramos fe, esperanza y una familia en Cristo.
        </p>

        {/* Botones de Acción Centrados */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-4 w-full sm:w-auto mb-12">
          <a
            href="#nosotros"
            onClick={(e) => handleAnchor(e, '#nosotros')}
            className="inline-flex items-center justify-center gap-2.5 px-8 py-4 min-h-[50px] text-sm font-semibold bg-[#2A5FA0] text-white hover:bg-[#3B72B8] border border-white/20 shadow-lg transition-all duration-200 rounded-xl group"
          >
            <span>Conócenos</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </a>

          <a
            href="#servicios"
            onClick={(e) => handleAnchor(e, '#servicios')}
            className="inline-flex items-center justify-center gap-2.5 px-8 py-4 min-h-[50px] text-sm font-semibold bg-white text-[#1B2A47] hover:bg-[#F1F5FA] shadow-lg transition-all duration-200 rounded-xl"
          >
            <Clock className="w-4 h-4 text-[#2A5FA0]" />
            <span>Horarios de servicio</span>
          </a>
        </div>

        {/* Separador Fino y Versículo Bíblico Limpio (Sin cajas pesadas) */}
        <div className="max-w-2xl flex flex-col items-center">
          <div className="w-16 h-[2px] bg-[#2A5FA0] mb-5 rounded-full" />
          <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
            “Porque donde están dos o tres congregados en mi nombre, allí estoy yo en medio de
            ellos.”
          </p>
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#93C5FD] mt-2">
            Mateo 18:20
          </span>
        </div>
      </div>

      {/* Indicador Sutil de Desplazamiento */}
      <a
        href="#nosotros"
        onClick={(e) => handleAnchor(e, '#nosotros')}
        aria-label="Desplazar hacia abajo"
        className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 inline-flex items-center justify-center w-10 h-10 rounded-full text-white/70 hover:text-white hover:bg-white/10 transition-colors"
      >
        <ChevronDown className="w-5 h-5 animate-bounce" />
      </a>
    </section>
  );
}
