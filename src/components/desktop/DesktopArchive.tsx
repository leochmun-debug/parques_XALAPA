"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { Park, parks } from '@/data/parks';
import { filterParks } from '@/utils/parks';
import { ScrambleText } from '@/components/ScrambleText';
import DesktopControls, { NavTarget } from './DesktopControls';
import css from './desktop.module.css';

const ORDEN = [...parks].sort((a, b) => a.name.localeCompare(b.name, 'es', { numeric: true }));

// Al volver de una ficha, el archivo queda como estaba
const memoria = { query: '', y: 0 };

/** Maqueta 5: solo texto, tres columnas. */
export default function DesktopArchive({ onParkSelect, onClose, onNavigate }: { onParkSelect: (p: Park) => void; onClose: () => void; onNavigate: (t: NavTarget) => void }) {
  const [query, setQuery] = useState(() => memoria.query);
  const list = useMemo(() => filterParks(ORDEN, query), [query]);
  useEffect(() => { window.scrollTo(0, memoria.y); Object.assign(memoria, { query: '', y: 0 }); }, []);
  const open = (p: Park) => { Object.assign(memoria, { query, y: window.scrollY }); onParkSelect(p); };

  return (
    <div className={css.root}>
      <DesktopControls onNavigate={onNavigate} onClose={onClose} />
      <main className={css.archivo}>
        <h1 className={css.titulo}>Más de 80 parques y áreas verdes</h1>
        <input className={css.filtro} type="text" aria-label="Buscar un parque" placeholder="Realice una búsqueda por inicial" value={query} onChange={e => setQuery(e.target.value)} />
        <ul className={css.filas}>
          {list.map(p => (
            <li key={p.id}><button type="button" aria-label={p.name} onClick={() => open(p)}><ScrambleText text={p.name} /></button></li>
          ))}
        </ul>
        {list.length === 0 && <p>Ningún parque coincide con «{query}».</p>}
      </main>
    </div>
  );
}
