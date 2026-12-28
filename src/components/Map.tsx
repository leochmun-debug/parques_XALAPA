"use client";

import React, { useEffect } from 'react';
import { MapContainer, Marker, Popup, Circle, ZoomControl, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import 'maplibre-gl/dist/maplibre-gl.css';
import L from 'leaflet';
import { maplibreGL } from '@maplibre/maplibre-gl-leaflet';
import Image from 'next/image';
import { ParkWithDistance } from '@/app/page';
import { LocationCoords } from './LocationSearch';

const redDotIcon = L.divIcon({
  className: 'custom-red-dot',
  iconSize: [14, 14],
  iconAnchor: [7, 7],
  popupAnchor: [0, -7]
});

const userDotIcon = L.divIcon({
  className: 'custom-red-dot !bg-blue-600 !border-white',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
  popupAnchor: [0, -8]
});

// Component to recenter map when user location changes
function RecenterMap({ location, radius }: { location: LocationCoords | null; radius?: number }) {
  const map = useMap();
  useEffect(() => {
    if (location) {
      if (radius) map.fitBounds(L.latLng(location.lat, location.lng).toBounds(radius * 2.15), { animate: true });
      else map.setView([location.lat, location.lng], 14, { animate: true });
    }
  }, [location, radius, map]);
  return null;
}

const ATRIBUCION = '<a href="https://openfreemap.org" target="_blank" rel="noopener noreferrer">OpenFreeMap</a> &copy; <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener noreferrer">OpenMapTiles</a> &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>';

/**
 * Fondo gris del mapa. OpenFreeMap no pide clave; CARTO, que se usaba antes, la exige desde 2026
 * y sin ella pone una marca de agua. Si el navegador no tiene WebGL, usa OpenStreetMap en grises.
 */
function Basemap() {
  const map = useMap();
  useEffect(() => {
    let layer: L.Layer;
    try {
      layer = maplibreGL({ style: 'https://tiles.openfreemap.org/styles/positron', attributionControl: { customAttribution: ATRIBUCION } }).addTo(map);
    } catch {
      layer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        className: 'mapa-gris',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
    }
    return () => { layer.remove(); };
  }, [map]);
  return null;
}

interface MapProps {
  userLocation: LocationCoords | null;
  parks: ParkWithDistance[];
  /** Radio caminable en metros alrededor del usuario */
  walkRadiusM?: number;
  /** Escritorio: ocupa el alto de su contenedor, con botones de zoom y sin atrapar el scroll de la página */
  desktop?: boolean;
  onParkOpen?: (park: ParkWithDistance) => void;
}

// Se carga con ssr: false, así que aquí siempre hay navegador
export default function Map({ userLocation, parks, walkRadiusM, desktop, onParkOpen }: MapProps) {

  // Centrado inicial en Xalapa si no hay userLocation
  const defaultCenter: [number, number] = [19.5312, -96.9159];

  return (
    <section className={`w-full ${desktop ? 'h-full' : 'h-[450px]'} bg-gray-200 relative z-0`} id={desktop ? undefined : 'map-container'}>
      <MapContainer 
        center={defaultCenter} 
        zoom={14} 
        zoomControl={false}
        scrollWheelZoom={!desktop}
        maxZoom={19}
        className="w-full h-full"
      >
        {desktop && <ZoomControl position="bottomright" />}
        <RecenterMap location={userLocation} radius={walkRadiusM} />
        <Basemap />
        
        {userLocation && walkRadiusM && (
          <Circle
            center={[userLocation.lat, userLocation.lng]}
            radius={walkRadiusM}
            interactive={false}
            pathOptions={{ color: '#000000', weight: 1, dashArray: '4 5', fillColor: '#2563eb', fillOpacity: 0.07 }}
          />
        )}

        {userLocation && (
          <Marker position={[userLocation.lat, userLocation.lng]} icon={userDotIcon}>
            <Popup>Tu ubicación ({userLocation.address})</Popup>
          </Marker>
        )}

        {parks.map((park, idx) => (
          <Marker key={idx} position={[park.lat, park.lng]} icon={redDotIcon}>
            <Popup minWidth={240} maxWidth={240}>
              <div className="flex flex-col bg-white text-left justify-start m-0 p-0 w-full h-full font-andale text-[11pt]">
                <div className="w-full h-32 m-0 p-0 relative">
                  <Image src={park.images && park.images.length > 0 ? park.images[0] : '/placeholder.jpg'} alt={park.name} fill className="object-cover block m-0 p-0" />
                </div>
                <div className="p-4 flex flex-col items-start justify-start text-left">
                  <h4 className="font-helvetica font-bold text-sm uppercase m-0 leading-tight">
                    {park.name}
                  </h4>
                  <div className="space-y-1 mt-2 text-gray-800 w-full text-xs">
                    {park.distanceKm !== undefined && (
                      <p className="m-0 text-blue-600 font-bold mb-1">A {park.distanceKm.toFixed(2)} km de ti</p>
                    )}
                    <p className="m-0"><span className="font-bold">Ubicación:</span> {park.colonia}</p>
                    <p className="m-0"><span className="font-bold">Horario:</span> {park.horario}</p>
                    <p className="m-0"><span className="font-bold">Escala:</span> {park.escala}</p>
                    
                    <a 
                      href={`https://www.google.com/maps/search/?api=1&query=${park.lat},${park.lng}`} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="inline-block mt-3 bg-blue-600 !text-white font-helvetica font-bold uppercase text-[10px] px-3 py-1.5 hover:bg-blue-700 transition-colors w-full text-center"
                    >
                      Abrir en Google Maps
                    </a>
                    {onParkOpen && (
                      <button
                        type="button"
                        onClick={() => onParkOpen(park)}
                        className="block w-full mt-2 border border-black bg-white text-black font-helvetica font-bold uppercase text-[10px] px-3 py-1.5 hover:bg-black hover:!text-white transition-colors text-center cursor-pointer"
                      >
                        Ver ficha
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </section>
  );
}
