import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

export default function MinistryCard({ m }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="group bg-white border border-slate-200/90 rounded-2xl overflow-hidden flex flex-col shadow-[0_2px_12px_-2px_rgba(27,42,71,0.04)] hover:shadow-[0_14px_30px_-8px_rgba(27,42,71,0.10)] hover:-translate-y-1 hover:border-[#2A5FA0]/40 transition-all duration-300">
      {/* Imagen Limpia */}
      <div className="aspect-[16/10] overflow-hidden bg-slate-100">
        <img
          src={m.imagen}
          alt={m.titulo}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>

      {/* Cuerpo Amigable */}
      <div className="p-6 sm:p-7 flex flex-col flex-grow">
        <span className="inline-flex w-fit px-3 py-1 rounded-full bg-[#F1F5FA] text-[11px] font-semibold text-[#2A5FA0] mb-3">
          {m.subtitulo || 'Departamento'}
        </span>
        <h3 className="font-bold text-lg sm:text-xl text-[#1B2A47] mb-2 leading-snug">
          {m.titulo}
        </h3>
        <p className="text-sm text-slate-600 leading-relaxed mb-5">{m.descripcion}</p>

        {/* Ficha Institucional Desplegable */}
        {open && (
          <div className="p-4 mb-5 rounded-xl bg-[#F8FAFC] border border-slate-200/80 grid grid-cols-2 gap-3 text-xs animate-fadeIn">
            <div>
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#2A5FA0] mb-0.5">
                Responsable
              </span>
              <span className="font-medium text-[#1B2A47]">
                {m.detalle.lider || m.detalle.encargado}
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#2A5FA0] mb-0.5">
                Reunión
              </span>
              <span className="font-medium text-[#1B2A47]">{m.detalle.horario}</span>
            </div>
            <div className="col-span-2 pt-1 border-t border-slate-200/60">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#2A5FA0] mb-0.5">
                Integrantes
              </span>
              <span className="font-medium text-[#1B2A47]">{m.detalle.miembros}</span>
            </div>
          </div>
        )}

        <div className="mt-auto pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setOpen(!open)}
            className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border transition-all duration-200 ${
              open
                ? 'bg-[#1B2A47] text-white border-[#1B2A47]'
                : 'bg-[#F1F5FA] text-[#1B2A47] border-[#2A5FA0]/20 hover:bg-[#1B2A47] hover:text-white hover:border-[#1B2A47]'
            }`}
          >
            <span>{open ? 'Ocultar información' : 'Ver información'}</span>
            {open ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
