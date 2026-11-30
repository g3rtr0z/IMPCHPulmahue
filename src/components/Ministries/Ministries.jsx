import React from 'react';
import { ministerios } from '../../data/siteData';
import MinistryCard from './MinistryCard';

export default function Ministries() {
  return (
    <section
      id="departamentos"
      className="py-12 sm:py-16 bg-white border-b border-slate-200/80"
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
        {/* Encabezado */}
        <div className="max-w-2xl mx-auto text-center mb-8 sm:mb-10">
          <div className="section-tag mb-2.5">Organización Eclesiástica</div>
          <h2 className="font-bold text-2xl sm:text-4xl text-[#1B2A47] mb-2">
            Cuerpos y Departamentos
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Hay un espacio para usted y cada integrante de su familia para crecer en la fe, compartir
            en comunidad y servir al Señor.
          </p>
        </div>

        {/* Grilla Responsiva */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
          {ministerios.map((m) => (
            <MinistryCard key={m.titulo} m={m} />
          ))}
        </div>
      </div>
    </section>
  );
}
