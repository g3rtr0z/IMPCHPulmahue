import React from 'react';
import { ArrowRight } from 'lucide-react';

export default function InvitationBanner() {
  const handleScrollToContact = (e) => {
    e.preventDefault();
    document.querySelector('#contacto')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      id="invitacion"
      className="relative py-20 sm:py-24 bg-[#0F1A2E] text-white overflow-hidden"
    >
      {/* Fotografía cálida de la congregación como fondo */}
      <div className="absolute inset-0 z-0 pointer-events-none select-none" aria-hidden="true">
        <img
          src="/hero.jpeg"
          alt=""
          loading="lazy"
          className="w-full h-full object-cover object-center opacity-35"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(100deg, rgba(15, 26, 46, 0.92) 0%, rgba(27, 42, 71, 0.85) 55%, rgba(42, 95, 160, 0.78) 100%)',
          }}
        />
      </div>

      <div className="relative z-10 max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
        <div className="flex flex-col items-center text-center max-w-2xl mx-auto gap-4">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#93C5FD]">
            Puertas Abiertas
          </p>

          <h2 className="font-bold text-3xl sm:text-5xl text-white tracking-tight">
            ¡Hay un lugar para ti!
          </h2>

          <p className="text-base sm:text-lg text-white/85 leading-relaxed">
            Queremos invitarte a compartir con nosotros y ser parte de esta familia. Siempre serás
            bienvenido.
          </p>

          <div className="pt-2">
            <a
              href="#contacto"
              onClick={handleScrollToContact}
              className="inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-xl bg-white text-[#1B2A47] hover:bg-[#F1F5FA] text-sm font-bold shadow-lg transition-all duration-200 group"
            >
              <span>Ven a conocernos</span>
              <ArrowRight className="w-4 h-4 text-[#2A5FA0] transition-transform group-hover:translate-x-1" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

