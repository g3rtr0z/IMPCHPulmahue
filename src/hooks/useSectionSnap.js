import { useEffect, useRef } from 'react';

const SECTION_SELECTORS = [
  '#inicio',
  '#servicios',
  '#departamentos',
  '#noticias',
  '#contacto',
  'footer',
];

/**
 * Alinea el scroll con el mouse exactamente en la intersección de inicio de cada sección
 * (justo debajo de la cabecera fija), permitiendo desplazamiento natural dentro de secciones
 * más altas que la pantalla.
 */
export function useSectionSnap() {
  const lockUntilRef = useRef(0);
  const settleTimerRef = useRef(null);
  const lastDirectionRef = useRef(0);

  useEffect(() => {
    const prefersReducedMotion = () =>
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const getHeaderHeight = () => {
      const headerEl = document.querySelector('header');
      if (headerEl) return Math.round(headerEl.getBoundingClientRect().height);
      return window.innerWidth >= 1024 ? 76 : 68;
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

    const smoothScrollTo = (targetY, lockMs = 650) => {
      lockUntilRef.current = Date.now() + lockMs;
      if (settleTimerRef.current) {
        clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
      window.scrollTo({
        top: targetY,
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      });
    };

    const getCurrentIndex = (targets, scrollY) => {
      let idx = 0;
      for (let i = 0; i < targets.length; i += 1) {
        if (targets[i].y <= scrollY + 28) {
          idx = i;
        }
      }
      return idx;
    };

    const handleWheel = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.body.style.overflow === 'hidden') return;
      if (e.target instanceof Element && e.target.closest('textarea, select, [data-no-snap]')) {
        return;
      }
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || Math.abs(e.deltaY) < 4) return;

      const now = Date.now();
      if (now < lockUntilRef.current) {
        e.preventDefault();
        return;
      }

      const targets = getSectionTargets();
      if (targets.length === 0) return;

      const scrollY = window.scrollY;
      const currentIdx = getCurrentIndex(targets, scrollY);
      const current = targets[currentIdx];
      const rect = current.el.getBoundingClientRect();
      const goingDown = e.deltaY > 0;
      lastDirectionRef.current = goingDown ? 1 : -1;

      if (goingDown) {
        if (currentIdx >= targets.length - 1) return;
        const next = targets[currentIdx + 1];
        const hasMoreBelow = rect.bottom > window.innerHeight + 28;

        if (!hasMoreBelow || next.y - scrollY <= 150) {
          e.preventDefault();
          smoothScrollTo(next.y);
        }
      } else {
        const distFromCurrentTop = scrollY - current.y;

        if (distFromCurrentTop > 28) {
          if (distFromCurrentTop <= 150) {
            e.preventDefault();
            smoothScrollTo(current.y);
          }
        } else if (currentIdx > 0) {
          const prev = targets[currentIdx - 1];
          e.preventDefault();
          smoothScrollTo(prev.y);
        }
      }
    };

    const handleScroll = () => {
      if (Date.now() < lockUntilRef.current) return;
      if (document.body.style.overflow === 'hidden') return;

      if (settleTimerRef.current) {
        clearTimeout(settleTimerRef.current);
      }

      settleTimerRef.current = setTimeout(() => {
        if (Date.now() < lockUntilRef.current) return;
        const targets = getSectionTargets();
        if (targets.length === 0) return;

        const scrollY = window.scrollY;
        const currentIdx = getCurrentIndex(targets, scrollY);
        const currentRect = targets[currentIdx].el.getBoundingClientRect();

        let nearest = null;
        let minDiff = Infinity;
        for (const t of targets) {
          const diff = Math.abs(t.y - scrollY);
          if (diff < minDiff) {
            minDiff = diff;
            nearest = t;
          }
        }

        if (!nearest || minDiff < 2 || minDiff > 55) return;

        // No devolver al inicio de una sección larga cuando se baja dentro de ella
        if (
          lastDirectionRef.current > 0 &&
          nearest.selector === targets[currentIdx].selector &&
          scrollY > nearest.y &&
          currentRect.bottom > window.innerHeight + 28
        ) {
          return;
        }

        smoothScrollTo(nearest.y, 400);
      }, 180);
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('scroll', handleScroll);
      if (settleTimerRef.current) {
        clearTimeout(settleTimerRef.current);
      }
    };
  }, []);
}

