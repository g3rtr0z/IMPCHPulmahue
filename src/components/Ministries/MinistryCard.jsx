import React from 'react';
import { ArrowRight, Edit2, Trash2 } from 'lucide-react';

export default function MinistryCard({ m, onSelect, canManage, onEdit, onDelete }) {
  return (
    <div className="w-full h-full group bg-white border border-slate-200/90 rounded-2xl overflow-hidden flex flex-col shadow-[0_2px_12px_-2px_rgba(27,42,71,0.04)] hover:shadow-[0_16px_32px_-8px_rgba(27,42,71,0.12)] hover:-translate-y-1 hover:border-[#2A5FA0]/40 transition-all duration-300">
      {/* Imagen Representativa */}
      <div
        onClick={onSelect}
        className="relative aspect-[16/10] overflow-hidden bg-slate-100 cursor-pointer"
      >
        <img
          src={m.imagen}
          alt={m.titulo}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0F1A2E]/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        {canManage && (
          <div
            className="absolute top-3 right-3 flex items-center gap-1.5 z-10"
            onClick={(e) => e.stopPropagation()}
          >
            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="w-8 h-8 rounded-full bg-white/95 text-[#1B2A47] hover:bg-[#1B2A47] hover:text-white flex items-center justify-center shadow-xs transition-colors"
                title="Editar departamento"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={onDelete}
                className="w-8 h-8 rounded-full bg-white/95 text-red-600 hover:bg-red-600 hover:text-white flex items-center justify-center shadow-xs transition-colors"
                title="Eliminar departamento"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Cuerpo de la Tarjeta */}
      <div className="p-6 sm:p-7 flex flex-col flex-grow">
        <span className="inline-flex w-fit px-3 py-1 rounded-full bg-[#F1F5FA] text-[11px] font-semibold text-[#2A5FA0] mb-3">
          {m.subtitulo || 'Departamento'}
        </span>

        <h3 className="font-bold text-lg sm:text-xl text-[#1B2A47] mb-2 leading-snug group-hover:text-[#2A5FA0] transition-colors">
          {m.titulo}
        </h3>

        <p className="text-sm text-slate-600 leading-relaxed mb-6">{m.descripcion}</p>

        <div className="mt-auto pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onSelect}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#F1F5FA] text-[#1B2A47] border border-[#2A5FA0]/20 group-hover:bg-[#1B2A47] group-hover:text-white group-hover:border-[#1B2A47] transition-all duration-200"
          >
            <span>Conocer más</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
