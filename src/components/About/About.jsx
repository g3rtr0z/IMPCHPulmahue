import React from 'react';
import { Heart, Users, BookOpen, ArrowRight } from 'lucide-react';

export default function About() {
  const handleScrollTo = (e, selector) => {
    e.preventDefault();
    document.querySelector(selector)?.scrollIntoView({ behavior: 'smooth' });
  };

  const pillars = [
    {
      icon: BookOpen,
      title: 'Fe y Palabra',
      description: 'Fundamentados en la enseñanza fiel del Evangelio de Jesucristo.',
    },
    {
      icon: Users,
      title: 'Comunidad',
      description: 'Una familia espiritual que camina unida en oración y fraternidad.',
    },
    {
      icon: Heart,
      title: 'Esperanza',
      description: 'Puertas abiertas para recibir a cada persona y familia con amor.',
    },
  ];

  return (
    <section
      id="nosotros"
      className="min-h-[calc(100svh-72px)] lg:min-h-[calc(100svh-80px)] flex items-center py-14 sm:py-20 bg-white border-b border-slate-200/80"
    >
      <div className="max-w-[1280px] mx-auto w-full px-5 sm:px-8 lg:px-10">
        {/* Contenedor Principal en Estándar Flexbox (items-stretch iguala la altura de ambas columnas) */}
        <div className="flex flex-col lg:flex-row items-stretch gap-8 lg:gap-10">
          {/* Columna Izquierda Flex (50%): Fotografía Limpia de la Congregación */}
          <div className="w-full lg:w-1/2 flex">
            <div className="relative w-full min-h-[320px] sm:min-h-[420px] lg:min-h-full rounded-2xl overflow-hidden border border-slate-200 shadow-[0_14px_34px_-12px_rgba(27,42,71,0.14)] bg-slate-100">
              <img
                src="/hero.jpeg"
                alt="Congregación"
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Columna Derecha Flex (50%): Contenido distribuido con flex-col justify-between */}
          <div className="w-full lg:w-1/2 flex flex-col justify-between gap-6">
            {/* Bloque Superior: Encabezado y Descripción */}
            <div className="flex flex-col gap-4">
              <div>
                <span className="section-tag mb-2">Quiénes Somos</span>
                <h2 className="font-bold text-2xl sm:text-4xl text-[#1B2A47] leading-tight">
                  Una familia en la fe
                </h2>
              </div>

              <p className="text-sm sm:text-base lg:text-[17px] text-slate-600 leading-relaxed">
                Somos una iglesia cristiana comprometida con compartir el mensaje de Jesucristo,
                fortalecer la fe y crecer como una familia espiritual. Queremos ser un lugar donde
                cada persona pueda encontrar una comunidad, esperanza y un espacio para acercarse a
                Dios.
              </p>
            </div>

            {/* Bloque Central: 3 Tarjetas en Flexbox con flex-1 e items-stretch (mismo ancho y mismo alto) */}
            <div className="flex flex-col sm:flex-row items-stretch gap-4">
              {pillars.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex-1 p-4 rounded-xl bg-[#F8FAFC] border border-slate-200/90 flex flex-col justify-between gap-2.5"
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#F1F5FA] border border-[#2A5FA0]/15 text-[#2A5FA0] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[#1B2A47]">{item.title}</h3>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bloque Inferior: Botón alineado con la base de la fotografía izquierda */}
            <div className="pt-2 flex items-center">
              <a
                href="#departamentos"
                onClick={(e) => handleScrollTo(e, '#departamentos')}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#1B2A47] hover:bg-[#2A5FA0] text-white text-xs sm:text-sm font-semibold shadow-xs transition-all duration-200 group shrink-0"
              >
                <span>Conoce nuestra iglesia</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
