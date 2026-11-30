import { useEffect, useRef } from 'react';

const SECTION_SELECTORS = [
  '#inicio',
  '#nosotros',
  '#servicios',
  '#departamentos',
  '#noticias',
  '#invitacion',
  '#contacto',
  'footer',
];

/**
 * Permite navegar libremente con la rueda del mouse o el trackpad,
 * y cuando el scroll se detiene cerca de la intersección entre dos secciones,
 * ajusta suavemente la posición para que el borde superior de la sección calce
 * justo debajo de la barra de navegación fija.
 */
export function useSectionSnap() {
  const isAutoSnappingRef = useRef(false);
  const settleTimerRef = useRef(null);
  const releaseSnapTimerRef = useRef(null);

  useEffect(() => {
    const prefersReducedMotion = () =>
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const getHeaderHeight = () => {
      const headerEl = document.querySelector('header');
      if (headerEl) return Math.round(headerEl.getBoundingClientRect().height);
      return window.innerWidth >= 1024 ? 80 : 72;
    };

    const getSectionTargets = () => {
      const headerHeight = getHeaderHeight();
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );

      return SECTION_SELECTORS.map((selector) => {
        const el = document.querySelector(selector);
        if (!el) return null;
        if (selector === '#inicio') {
          return { selector, el, y: 0 };
        }
        const rawY = Math.round(el.getBoundingClientRect().top + window.scrollY - headerHeight);
        return {
          selector,
          el,
          y: Math.min(maxScroll, Math.max(0, rawY)),
        };
      }).filter(Boolean);
    };

    const handleScroll = () => {
      if (isAutoSnappingRef.current) return;
      if (document.body.style.overflow === 'hidden') return;
      if (prefersReducedMotion()) return;

      if (settleTimerRef.current) {
        clearTimeout(settleTimerRef.current);
      }

      // Esperamos a que el usuario termine de mover el scroll
      settleTimerRef.current = setTimeout(() => {
        if (isAutoSnappingRef.current) return;
        const targets = getSectionTargets();
        if (targets.length === 0) return;

        const scrollY = window.scrollY;

        // Buscamos la intersección de sección más cercana
        let nearest = null;
        let minDiff = Infinity;

        for (const t of targets) {
          const diff = Math.abs(t.y - scrollY);
          if (diff < minDiff) {
            minDiff = diff;
            nearest = t;
          }
        }

        // Si el usuario detuvo el scroll cerca de una intersección (entre 3px y 115px),
        // hacemos que calce suavemente en el inicio exacto de esa sección.
        const SNAP_THRESHOLD_PX = 115;
        if (!nearest || minDiff < 3 || minDiff > SNAP_THRESHOLD_PX) return;

        isAutoSnappingRef.current = true;
        window.scrollTo({
          top: nearest.y,
          behavior: 'smooth',
        });

        if (releaseSnapTimerRef.current) {
          clearTimeout(releaseSnapTimerRef.current);
        }
        releaseSnapTimerRef.current = setTimeout(() => {
          isAutoSnappingRef.current = false;
        }, 420);
      }, 150);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (settleTimerRef.current) {
        clearTimeout(settleTimerRef.current);
      }
      if (releaseSnapTimerRef.current) {
        clearTimeout(releaseSnapTimerRef.current);
      }
    };
  }, []);
}
