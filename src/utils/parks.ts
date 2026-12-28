import { Park } from '@/data/parks';

const sinAcentos = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Una o dos letras buscan por inicial de cualquier palabra; tres o más, en todo el nombre. Sin distinguir acentos. */
export function filterParks<T extends Park>(parks: T[], query: string): T[] {
  const q = sinAcentos(query.trim());
  if (!q) return parks;
  if (q.length <= 2) return parks.filter(p => sinAcentos(p.name).split(/\s+/).some(w => w.startsWith(q)));
  return parks.filter(p => sinAcentos(p.name).includes(q));
}

// Valores de relleno que process_data.py puso iguales en los 87 parques: no son información, no se publican.
const RELLENO = new Set(['Público', 'Básica', 'Desconocido', 'Regular', 'Desconocida', '']);

/** Solo los datos que existen de verdad. Al completar un campo en parks.ts aparece solo. */
export function parkFacts(park: Park): { label: string; value: string }[] {
  const facts = [
    { label: 'Horario de apertura:', value: park.horario },
    { label: 'Colonia:', value: park.colonia },
    { label: 'Superficie:', value: park.extension > 0 ? `${Math.round(park.extension).toLocaleString('es-MX')} m²` : '' },
  ];
  const opcionales: [string, string | undefined][] = [
    ['Uso general del parque:', park.uso_general],
    ['Infraestructura presente:', park.infraestructura],
    ['Año de inauguración:', park.año_inauguracion],
    ['Estado general del inmueble:', park.estado_general],
    ['Última rehabilitación:', park.ultima_rehabilitacion],
  ];
  for (const [label, value] of opcionales) if (value && !RELLENO.has(value)) facts.push({ label, value });
  return facts.filter(f => f.value);
}

export const mapsUrl = (park: Park) => `https://www.google.com/maps/search/?api=1&query=${park.lat},${park.lng}`;

/**
 * Radio en metros que se alcanza a pie. 80 m por minuto (4.8 km/h), dividido entre 1.3
 * porque caminar por las calles es más largo que la línea recta.
 */
export const walkRadius = (minutes: number) => Math.round((minutes * 80) / 1.3);
export const walkMinutes = (km: number) => Math.max(1, Math.round((km * 1000 * 1.3) / 80));
