"use client";

import { useState } from 'react';

export interface LocationCoords {
  lat: number;
  lng: number;
  address?: string;
}

/** Lógica de "usar mi ubicación" y de la búsqueda por dirección, compartida por móvil y escritorio. */
export function useLocationSearch(onLocationFound: (location: LocationCoords) => void) {
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAutoLocation = () => {
    setError(null);
    setLoading(true);

    if (!navigator.geolocation) {
      setError("Tu navegador no soporta geolocalización.");
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLoading(false);
        onLocationFound({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          address: "Tu ubicación actual"
        });
      },
      () => {
        setLoading(false);
        setError("No se pudo obtener tu ubicación. Intenta buscar manualmente.");
      },
      { timeout: 10000, maximumAge: 0 }
    );
  };

  const handleManualSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setError(null);
    setLoading(true);

    try {
      // Agregamos "Xalapa, Veracruz" explícitamente para limitar y mejorar los resultados
      const query = `${searchQuery}, Xalapa, Veracruz`;
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`);
      const data = await response.json();

      if (data && data.length > 0) {
        onLocationFound({
          lat: parseFloat(data[0].lat),
          lng: parseFloat(data[0].lon),
          address: data[0].display_name.split(',')[0] // Tomamos la parte más relevante
        });
        setSearchQuery('');
      } else {
        setError("No encontramos ese lugar en Xalapa. Intenta ser más específico.");
      }
    } catch {
      setError("Hubo un error al buscar. Intenta nuevamente.");
    } finally {
      setLoading(false);
    }
  };

  return { searchQuery, setSearchQuery, loading, error, handleAutoLocation, handleManualSearch };
}
