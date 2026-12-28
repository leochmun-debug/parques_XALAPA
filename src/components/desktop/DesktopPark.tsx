"use client";

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import type { Park } from '@/data/parks';
import { mapsUrl, parkFacts } from '@/utils/parks';
import DesktopControls, { NavTarget } from './DesktopControls';
import css from './desktop.module.css';

/** Maqueta 6: datos a la izquierda, foto al centro, contador a la derecha. */
export default function DesktopPark({ park, onClose, onNavigate }: { park: Park; onClose: () => void; onNavigate: (t: NavTarget) => void }) {
  const [i, setI] = useState(0);
  const n = park.images.length;
  useEffect(() => { window.scrollTo(0, 0); }, []); // con llaves: Chrome devuelve una promesa

  const foto = <Image src={park.images[i]} alt={park.name} fill sizes="33vw" priority />;
  return (
    <div className={css.root}>
      <DesktopControls onNavigate={onNavigate} onClose={onClose} />
      <main className={css.ficha}>
        <div>
          <h1 className={css.titulo}>{park.name}</h1>
          <dl className={css.datos}>
            {parkFacts(park).map(f => <React.Fragment key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></React.Fragment>)}
          </dl>
        </div>
        {n > 1
          ? <button type="button" className={css.hero} onClick={() => setI((i + 1) % n)} aria-label="Foto siguiente">{foto}</button>
          : <div className={css.hero}>{foto}</div>}
        <div className={css.ladoFicha}>
          {n > 1 && <p>{i + 1}/{n}</p>}
          <a href={mapsUrl(park)} target="_blank" rel="noopener noreferrer">Abrir en Google Maps</a>
        </div>
      </main>
    </div>
  );
}
