"use client";

import React, { useState, useMemo, useEffect } from 'react';
import Header from '@/components/Header';
import Carousel from '@/components/Carousel';
import Gallery from '@/components/Gallery';
import ParkModal from '@/components/ParkModal';
import LocationSearch, { LocationCoords } from '@/components/LocationSearch';
import ArchiveView from '@/components/ArchiveView';
import CertificateModal from '@/components/CertificateModal';
import { Park, parks } from '@/data/parks';
import { calculateHaversineDistance } from '@/utils/distance';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { walkRadius } from '@/utils/parks';
import DesktopHome from '@/components/desktop/DesktopHome';
import DesktopArchive from '@/components/desktop/DesktopArchive';
import DesktopPark from '@/components/desktop/DesktopPark';

const Map = dynamic(() => import('@/components/Map'), { ssr: false });

export interface ParkWithDistance extends Park {
  distanceKm?: number;
}

const parkNfcMap: Record<string, { name: string, image: string, imageClass?: string, titleClass?: string }> = {
  juarez: { name: 'PARQUE JUÁREZ', image: '/juarez_NFC.png' },
  naturalia: { name: 'NATURALIA', image: '/naturalia_NFC.png' },
  bicentenario: { 
    name: 'PARQUE BICENTENARIO', 
    image: '/parque_bicentenario_NFC.png',
    imageClass: 'object-cover object-left',
    titleClass: 'text-[1.35rem]'
  },
  los_lagos: { name: 'LOS LAGOS', image: '/los_lagos_NFC.png' },
  macuiltepetl: { name: 'MACUILTÉPETL', image: '/macuiltepetl_NFC.png' },
};

// Parques distintos que hay que escanear para el certificado
const RETO_META = 5;

function readVisited(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem('visited_parks') || '[]');
    return Array.isArray(v) ? v.filter((id): id is string => typeof id === 'string' && id in parkNfcMap) : [];
  } catch {
    return [];
  }
}

function NfcWelcomeView({ 
  parkId, 
  challenge, 
  visitedParks,
  onDismiss,
  onClaimCertificate
}: { 
  parkId: string; 
  challenge: string; 
  visitedParks: string[];
  onDismiss: () => void; 
  onClaimCertificate: () => void;
}) {
  const parkData = parkNfcMap[parkId];
  const completed = visitedParks.length >= RETO_META;

  // El reto llega por la dirección de la etiqueta: se muestra como texto, nunca como HTML
  const corte = challenge.toLowerCase().indexOf('ecológico');

  return (
    <div className="w-full min-h-screen bg-[#f4f4f4] flex flex-col justify-start text-left font-andale pb-12">
      
      {/* Top spacing to match the mockup's empty banner area */}
      <div className="w-full h-24 bg-[#f4f4f4]"></div>

      {/* Hero Image */}
      <div className="relative w-full h-64">
        <Image 
          src={parkData.image} 
          alt={parkData.name} 
          fill 
          className={parkData.imageClass || 'object-cover'} 
          priority 
        />
        <div className="absolute inset-0 bg-black/10" />
        <h1 className="absolute bottom-4 left-6 text-white font-helvetica font-bold uppercase leading-tight drop-shadow-md pr-4">
          <span className="text-3xl">BIENVENIDES A</span><br />
          <span className={parkData.titleClass || 'text-3xl'}>{parkData.name}</span>
        </h1>
      </div>

      {/* Institutional Logos */}
      <div className="w-full px-6 mt-6 flex justify-start">
        <Image 
          src="/logo_triple_negros_usar.png" 
          alt="Logos Institucionales" 
          width={280} 
          height={35} 
          style={{ maxWidth: '280px', height: 'auto' }} 
        />
      </div>

      {/* Challenge Section */}
      <div className="w-full px-6 mt-10 flex flex-col items-start text-left">
        <h2 
          className="font-helvetica font-bold text-4xl text-[#1b7340] lowercase leading-none tracking-tight">
          {corte > 0 ? <>{challenge.slice(0, corte)}<br />{challenge.slice(corte)}</> : challenge}
        </h2>
        
        <p className="font-helvetica font-medium text-[#1b7340] text-[1.15rem] lowercase mt-6 leading-snug pr-4">
          registra tu recorrido en las áreas verdes marcadas para validar tu permanencia y desbloquear beneficios municipales.
        </p>

        <p className="font-helvetica font-medium text-[#1b7340] text-[1.15rem] lowercase mt-10 leading-snug pr-4">
          con cada toque de tu celular en el lugar marcado acumulas puntos para tu reto.
        </p>
        
        <p className="font-['Andale_Mono'] text-[#1b7340] font-bold text-[12pt] mt-12 text-center w-full uppercase">
          {completed ? "¡has completado el reto ecológico!" : `escanea ${RETO_META} parques para obtener tu recompensa`}
        </p>
      </div>

      {/* Action Button */}
      <div className="w-full px-6 mt-16 mb-8">
        <button 
          onClick={completed ? onClaimCertificate : onDismiss}
          className="w-full bg-transparent border-2 border-black font-['Andale_Mono'] font-bold text-[11pt] uppercase py-4 transition-opacity duration-200 hover:opacity-70 active:opacity-40"
        >
          {completed ? "RECLAMAR CERTIFICADO" : "ingresar al portal principal"}
        </button>
      </div>
    </div>
  );
}

export default function Home() {
  const [activeView, setActiveView] = useState<'dashboard' | 'archive' | 'modal' | 'nfc' | 'certificate'>('dashboard');
  const [previousView, setPreviousView] = useState<'dashboard' | 'archive'>('dashboard');
  const [selectedPark, setSelectedPark] = useState<Park | null>(null);
  const [userLocation, setUserLocation] = useState<LocationCoords | null>(null);
  const [nfcParams, setNfcParams] = useState<{ parkId: string, challenge: string, visitedParks: string[] } | null>(null);
  
  const isDesktop = useIsDesktop();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const parkId = params.get('park_id');
      const challenge = params.get('challenge');
      if (parkId && challenge && parkId in parkNfcMap) {
        // Solo cuentan los parques con etiqueta, una vez cada uno
        const visited = readVisited();
        if (!visited.includes(parkId)) {
          visited.push(parkId);
          try { localStorage.setItem('visited_parks', JSON.stringify(visited)); } catch { /* modo privado */ }
        }

        // eslint-disable-next-line react-hooks/set-state-in-effect
        setNfcParams({ parkId, challenge, visitedParks: visited });
        setActiveView('nfc');
      }
    }
  }, []);

  // Compute sorted parks based on distance
  const displayParks = useMemo(() => {
    if (!userLocation) return parks;
    
    const parksWithDistances: ParkWithDistance[] = parks.map(park => ({
      ...park,
      distanceKm: calculateHaversineDistance(userLocation.lat, userLocation.lng, park.lat, park.lng)
    }));

    return parksWithDistances.sort((a, b) => (a.distanceKm || 0) - (b.distanceKm || 0));
  }, [userLocation]);

  const handleOpenModal = (park: Park, origin: 'dashboard' | 'archive') => {
    setSelectedPark(park);
    setPreviousView(origin);
    setActiveView('modal');
  };

  const handleCloseModal = () => {
    setSelectedPark(null);
    setActiveView(previousView);
  };

  const handleHeaderNav = (view: 'inicio' | 'mapa' | 'archivo' | 'galeria') => {
    if (view === 'archivo') {
      setActiveView('archive');
    } else {
      setActiveView('dashboard');
      setTimeout(() => {
        if (view === 'inicio') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else if (view === 'mapa') {
          const mapEl = document.getElementById(isDesktop ? 'd-mapa' : 'map-container');
          if (mapEl) mapEl.scrollIntoView({ behavior: 'smooth' });
        } else if (view === 'galeria') {
          const galEl = document.getElementById(isDesktop ? 'd-galeria' : 'gallery-section');
          if (galEl) galEl.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    }
  };

  if (activeView === 'certificate') {
    return <CertificateModal visitedParks={readVisited()} onDismiss={() => setActiveView('dashboard')} />;
  }

  if (activeView === 'nfc' && nfcParams) {
    return (
      <div className="w-full bg-[#f4f4f4]">
        <div className="w-full lg:max-w-md lg:mx-auto">
          <NfcWelcomeView 
            parkId={nfcParams.parkId} 
            challenge={nfcParams.challenge} 
            visitedParks={nfcParams.visitedParks}
            onDismiss={() => setActiveView('dashboard')} 
            onClaimCertificate={() => setActiveView('certificate')}
          />
        </div>
      </div>
    );
  }

  if (activeView === 'archive' && !isDesktop) {
    return <ArchiveView onParkSelect={(park) => handleOpenModal(park, 'archive')} onClose={() => setActiveView('dashboard')} />;
  }

  if (activeView === 'modal' && selectedPark && !isDesktop) {
    return <ParkModal park={selectedPark} onClose={handleCloseModal} />;
  }

  // El servidor no sabe el tamaño de pantalla: manda las dos versiones y CSS muestra una.
  // En cuanto el navegador lo sabe, la otra se desmonta.
  return (
    <>
    {isDesktop !== false && (
      <div className="hidden lg:block w-full">
        <DesktopHome
          parks={displayParks}
          userLocation={userLocation}
          showMap={isDesktop === true}
          hidden={activeView !== 'dashboard'}
          onLocationFound={setUserLocation}
          onParkOpen={(park) => handleOpenModal(park, 'dashboard')}
          onNavigate={handleHeaderNav}
        />
        {activeView === 'archive' && <DesktopArchive onParkSelect={(park) => handleOpenModal(park, 'archive')} onClose={() => setActiveView('dashboard')} onNavigate={handleHeaderNav} />}
        {activeView === 'modal' && selectedPark && <DesktopPark key={selectedPark.id} park={selectedPark} onClose={handleCloseModal} onNavigate={handleHeaderNav} />}
      </div>
    )}
    {isDesktop !== true && (
    <main className="lg:hidden w-full flex flex-col items-center overflow-x-hidden min-h-screen font-andale text-black">
      <div className="w-full max-w-md mx-auto relative flex flex-col items-start justify-start text-left">
        
        <Header onNavigate={handleHeaderNav} />
        
        <Carousel />

        {/* INTRO TEXT SECTION */}
        <section className="w-full px-4 mt-6 flex flex-col items-start justify-start text-left">
          <h2 className="font-helvetica font-bold text-xl leading-normal tracking-wide mb-3">
            Actividades culturales en nuestros parques
          </h2>
          <p className="font-andale text-[11pt] leading-snug">
            Explora la red de espacios públicos del municipio. Conoce las escalas, horarios y detalles 
            de cada área destinada al desarrollo y esparcimiento urbano.
          </p>
        </section>

        {/* Pre-Search CTA */}
        <section className="w-full px-4 mt-8 flex flex-col items-start">
          <h2 className="font-helvetica font-bold uppercase text-2xl tracking-tighter leading-none m-0">
            MIRA DÓNDE
          </h2>
          <div className="bg-black text-white px-3 py-1 mt-1 inline-block">
            <span className="font-andale uppercase text-sm tracking-widest">
              ACÁ DEBAJO ↓
            </span>
          </div>
        </section>

        <LocationSearch onLocationFound={setUserLocation} />

        {userLocation && (
          <div className="w-full px-4 mb-4">
            <div className="w-full font-andale text-[11pt] text-gray-800 border-l-4 border-black pl-3 py-1">
              <p><span className="font-bold">Ubicación detectada:</span></p>
              <p className="truncate text-sm">{userLocation.address || 'Coordenadas actuales'}</p>
            </div>
          </div>
        )}

        <Map userLocation={userLocation} parks={displayParks} walkRadiusM={walkRadius(15)} />

        {/* Archive Gateway Button */}
        <div className="w-full px-4 mt-8 mb-8">
          <button 
            onClick={() => setActiveView('archive')}
            className="w-full border-2 border-black bg-white py-1 px-1 hover:bg-gray-100 transition-opacity duration-200 hover:opacity-75 active:opacity-50 flex flex-col items-start justify-start"
          >
            <span className="font-andale font-bold text-[13pt] leading-tight text-left block">
              Sumérgete en nuestro archivo
            </span>
            <span className="font-andale text-[10pt] leading-tight tracking-[0.15em] text-left block">
              son más de 80 parques para ti
            </span>
          </button>
        </div>

        {/* Gallery Subtitle */}
        <div className="w-full px-4 mb-1 mt-4" id="gallery-section">
          <h2 className="font-helvetica font-bold text-xl tracking-wide leading-relaxed">
            O revisa nuestra galería aquí
          </h2>
        </div>

        <Gallery parks={displayParks} onParkClick={(park) => handleOpenModal(park, 'dashboard')} />

      </div>
    </main>
    )}
    </>
  );
}
