"use client";

import React, { useEffect, useRef, useState } from 'react';
import css from './desktop.module.css';

export type NavTarget = 'inicio' | 'mapa' | 'archivo' | 'galeria';

const LINKS: [NavTarget, string][] = [['inicio', 'Inicio'], ['mapa', 'Mapa'], ['archivo', 'Archivo'], ['galeria', 'Galería']];

const Cerrar = () => (
  <svg className={css.cerrar} viewBox="0 0 57 12" preserveAspectRatio="none" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">
    <path d="M.5.5h56v11H.5zM.5.5l56 11M56.5.5l-56 11" vectorEffect="non-scaling-stroke" />
  </svg>
);

/** Las tres barras de arriba a la derecha, el botón de cerrar y el menú a pantalla completa (maqueta 7). */
export default function DesktopControls({ onNavigate, onClose }: { onNavigate: (t: NavTarget) => void; onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  const first = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) first.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (open) setOpen(false);
      else onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <>
      <div className={css.controles}>
        {onClose && <button type="button" onClick={onClose} aria-label="Cerrar"><Cerrar /></button>}
        <button type="button" onClick={() => setOpen(true)} aria-label="Abrir menú"><span className={css.barras} /></button>
      </div>
      {open && (
        <div className={`${css.root} ${css.menu}`} role="dialog" aria-modal="true" aria-label="Menú">
          <div className={css.controles}>
            <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar menú"><Cerrar /></button>
            <span className={css.barras} aria-hidden="true" />
          </div>
          <div className={css.menuCaja}>
            <div className={css.cuadro} aria-hidden="true" />
            <nav>
              {LINKS.map(([id, label], i) => (
                <button key={id} ref={i === 0 ? first : undefined} type="button" onClick={() => { setOpen(false); onNavigate(id); }}>{label}</button>
              ))}
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
