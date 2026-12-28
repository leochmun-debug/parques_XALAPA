"use client";

import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import type { Park } from '@/data/parks';
import type { ParkWithDistance } from '@/app/page';
import { LocationCoords, useLocationSearch } from '@/hooks/useLocationSearch';
import { walkMinutes, walkRadius } from '@/utils/parks';
import DesktopControls, { NavTarget } from './DesktopControls';
import css from './desktop.module.css';

const Map = dynamic(() => import('@/components/Map'), { ssr: false });

const PORTADA = 'xallitic'; // foto grande mientras no se señala otra, como en la maqueta
const MINUTOS = [5, 10, 15];

interface Props {
  parks: ParkWithDistance[];
  userLocation: LocationCoords | null;
  showMap: boolean;
  hidden?: boolean;
  onLocationFound: (l: LocationCoords) => void;
  onParkOpen: (p: Park) => void;
  onNavigate: (t: NavTarget) => void;
}

const Flecha = ({ d }: { d: string }) => (
  <svg width="34" height="10" viewBox="0 0 34 10" fill="none" stroke="currentColor" aria-hidden="true"><path d={d} /></svg>
);

export default function DesktopHome({ parks, userLocation, showMap, hidden = false, onLocationFound, onParkOpen, onNavigate }: Props) {
  const [hovered, setHovered] = useState<Park | null>(null);
  const [minutes, setMinutes] = useState(15);
  const strip = useRef<HTMLDivElement>(null);
  const { searchQuery, setSearchQuery, loading, error, handleAutoLocation, handleManualSearch } = useLocationSearch(onLocationFound);

  const hero = hovered ?? parks.find(p => p.name.toLowerCase().includes(PORTADA)) ?? parks[0];
  const radius = walkRadius(minutes);
  const near = useMemo(() => parks.filter(p => p.distanceKm !== undefined && p.distanceKm * 1000 <= radius), [parks, radius]);
  // Al volver del archivo o de una ficha, la página queda donde estaba
  const scroll = useRef(0);
  const open = (p: Park) => { scroll.current = window.scrollY; onParkOpen(p); };
  const go = (t: NavTarget) => { scroll.current = window.scrollY; onNavigate(t); };
  const wasHidden = useRef(false);
  useLayoutEffect(() => {
    if (wasHidden.current && !hidden) window.scrollTo(0, scroll.current);
    wasHidden.current = hidden;
  }, [hidden]);

  const slide = (dir: number) => strip.current?.scrollBy({ left: dir * strip.current.clientWidth * 0.7, behavior: 'smooth' });

  return (
    <div className={css.root} hidden={hidden}>
      <DesktopControls onNavigate={go} />

      <section className={css.portada}>
        <div>
          <h1 className={css.logos}>
            <Image src="/bienvenidos.png" alt="Bienvenidos a Xalapa" width={932} height={258} sizes="25vw" priority />
            <Image src="/visita_tus_parque_y_jardines.png" alt="Visita tus parques y jardines" width={932} height={212} sizes="25vw" priority />
            <Image src="/logo_triple_negros_usar.png" alt="Ayuntamiento de Xalapa, Dirección de Desarrollo Urbano, Dirección de Medio Ambiente" width={932} height={133} sizes="25vw" />
          </h1>
          <p className={css.intro}>
            Explora la red de espacios públicos del municipio. Conoce las escalas, horarios y detalles de cada área destinada al desarrollo y esparcimiento urbano.
          </p>
        </div>
        <div>
          <button type="button" className={css.hero} onClick={() => open(hero)} aria-label={`Ver la ficha de ${hero.name}`}>
            <Image src={hero.images[0]} alt={hero.name} fill sizes="45vw" priority />
          </button>
          <p className={css.pie}>{hero.name}</p>
        </div>
      </section>

      <section className={css.galeria} id="d-galeria">
        <div className={css.galeriaTitulo}>
          <h2 className={css.h}>Revisa nuestra galería</h2>
          <div className={css.flechas}>
            <button type="button" onClick={() => slide(-1)} aria-label="Fotos anteriores"><Flecha d="M34 5H1M5 1 1 5l4 4" /></button>
            <button type="button" onClick={() => slide(1)} aria-label="Fotos siguientes"><Flecha d="M0 5h33M29 1l4 4-4 4" /></button>
          </div>
        </div>
        <div className={css.tira} ref={strip} onMouseLeave={() => setHovered(null)}>
          {parks.map(p => (
            <button key={p.id} type="button" className={css.mini} aria-label={p.name} onMouseEnter={() => setHovered(p)} onFocus={() => setHovered(p)} onClick={() => open(p)}>
              <Image src={p.images[0]} alt="" fill sizes="110px" />
            </button>
          ))}
        </div>
      </section>

      <button type="button" className={css.encuentra} onClick={() => go('mapa')}>
        <div>
          <p className={css.h}>ENCUENTRA TU PARQUE MÁS CERCANO</p>
          <p>Usando la herramienta interactiva<br />que se encuentra más abajo.</p>
        </div>
        <svg viewBox="0 0 14 56" fill="none" stroke="#000" aria-hidden="true"><path d="M7 0v55M1 49l6 6 6-6" /></svg>
      </button>

      <section className={css.mapa} id="d-mapa">
        <div>
          <p className={css.just}>
            <span>Gracias a esta herramienta interactiva </span>
            <span>podrás determinar qué parque te queda más cerca y al picar sobre una opción se </span>
            <span>desplegará información sobre él.</span>
          </p>
          <div className={css.lienzo}>
            {showMap && <Map desktop userLocation={userLocation} parks={parks} walkRadiusM={radius} onParkOpen={open} />}
          </div>
          <button type="button" className={css.ubicar} onClick={handleAutoLocation} disabled={loading}>
            {loading ? 'buscando…' : userLocation ? `ubicación detectada: ${userLocation.address ?? 'coordenadas actuales'}` : 'usar mi ubicación'}
          </button>
          <div className={css.obuscar}>O BUSCAR</div>
          <form className={css.buscar} onSubmit={handleManualSearch}>
            <input type="text" aria-label="Buscar una dirección en Xalapa" placeholder="Ej. Calle Enríquez..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} disabled={loading} />
            <button type="submit" disabled={loading || !searchQuery.trim()}>IR</button>
          </form>
          {error && <p className={css.error} role="alert">{error}</p>}
        </div>

        <aside>
          <button type="button" className={css.archivoBoton} onClick={() => go('archivo')}>
            <b>sumérgete en nuestro archivo</b>
            <span>son más de 80 parques para ti</span>
          </button>
          {userLocation && (
            <div className={css.cerca}>
              <div className={css.cercaTitulo}>
                <h2 className={css.h} aria-live="polite">{near.length} {near.length === 1 ? 'parque' : 'parques'} a pie</h2>
                <div className={css.minutos}>
                  {MINUTOS.map(m => <button key={m} type="button" aria-pressed={m === minutes} onClick={() => setMinutes(m)}>{m} min</button>)}
                </div>
              </div>
              {near.length > 0 ? (
                <ul className={css.lista}>
                  {near.map(p => (
                    <li key={p.id}><button type="button" onClick={() => open(p)}><span>{p.name}</span><small>{walkMinutes(p.distanceKm!)} min</small></button></li>
                  ))}
                </ul>
              ) : (
                <p>No hay parques a esa distancia. El más cercano es {parks[0].name}, a {walkMinutes(parks[0].distanceKm ?? 0)} minutos.</p>
              )}
              <p className={css.nota}>Tiempos aproximados.</p>
            </div>
          )}
        </aside>
      </section>
    </div>
  );
}
