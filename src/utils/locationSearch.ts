import {CityLocation} from '../types/islamic';

export interface LocationSearchResult {
  id: string;
  labelBn: string;
  sublabel: string;
  lat: number;
  lng: number;
  timeZone: string;
}

export const QUICK_DHAKA_AREAS: LocationSearchResult[] = [
  {id: 'dhaka-mohammadpur', labelBn: 'মোহাম্মদপুর, ঢাকা', sublabel: 'ঢাকা মহানগর', lat: 23.7662, lng: 90.3589, timeZone: 'Asia/Dhaka'},
  {id: 'dhaka-dhanmondi', labelBn: 'ধানমন্ডি, ঢাকা', sublabel: 'ঢাকা মহানগর', lat: 23.7461, lng: 90.3742, timeZone: 'Asia/Dhaka'},
  {id: 'dhaka-mirpur', labelBn: 'মিরপুর, ঢাকা', sublabel: 'ঢাকা মহানগর', lat: 23.8041, lng: 90.3667, timeZone: 'Asia/Dhaka'},
  {id: 'dhaka-uttara', labelBn: 'উত্তরা, ঢাকা', sublabel: 'ঢাকা মহানগর', lat: 23.8759, lng: 90.3795, timeZone: 'Asia/Dhaka'},
  {id: 'dhaka-gulshan', labelBn: 'গুলশান, ঢাকা', sublabel: 'ঢাকা মহানগর', lat: 23.7925, lng: 90.4078, timeZone: 'Asia/Dhaka'},
  {id: 'dhaka-motijheel', labelBn: 'মতিঝিল, ঢাকা', sublabel: 'ঢাকা মহানগর', lat: 23.733, lng: 90.4172, timeZone: 'Asia/Dhaka'},
  {id: 'dhaka-jatrabari', labelBn: 'যাত্রাবাড়ী, ঢাকা', sublabel: 'ঢাকা মহানগর', lat: 23.7104, lng: 90.4349, timeZone: 'Asia/Dhaka'},
];

export async function reverseGeocodeArea(lat: number, lng: number): Promise<string | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        lat
      )}&lon=${encodeURIComponent(lng)}&zoom=14&accept-language=bn,en`
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      address?: Record<string, string>;
      name?: string;
    };
    const addr = data.address || {};
    const area =
      addr.suburb ||
      addr.neighbourhood ||
      addr.quarter ||
      addr.town ||
      addr.city_district ||
      addr.village ||
      data.name;
    const city = addr.city || addr.state_district || addr.county || addr.state;
    if (area && city && area !== city) return `${area}, ${city}`;
    return area || city || null;
  } catch {
    return null;
  }
}

export async function searchAreaLocations(query: string): Promise<LocationSearchResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return QUICK_DHAKA_AREAS;

  const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Dhaka';
  const qLower = trimmed.toLowerCase();
  const quickMatches = QUICK_DHAKA_AREAS.filter(
    (item) =>
      item.labelBn.toLowerCase().includes(qLower) ||
      item.id.toLowerCase().includes(qLower)
  );

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
        trimmed
      )}&limit=6&addressdetails=1&accept-language=bn,en`
    );
    if (!res.ok) return quickMatches;
    const rows = (await res.json()) as Array<{
      place_id: number;
      lat: string;
      lon: string;
      display_name: string;
      name?: string;
      address?: Record<string, string>;
    }>;

    const remote: LocationSearchResult[] = rows
      .map((row) => {
        const lat = Number(row.lat);
        const lng = Number(row.lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
        const addr = row.address || {};
        const primary =
          row.name ||
          addr.suburb ||
          addr.neighbourhood ||
          addr.city ||
          row.display_name.split(',')[0];
        const city = addr.city || addr.state_district || addr.country || '';
        const labelBn = city && primary !== city ? `${primary}, ${city}` : primary;
        return {
          id: `search-${row.place_id}`,
          labelBn,
          sublabel: row.display_name,
          lat,
          lng,
          timeZone: addr.country_code === 'bd' ? 'Asia/Dhaka' : localTz,
        };
      })
      .filter((x): x is LocationSearchResult => x !== null);

    const seen = new Set(remote.map((r) => `${r.lat.toFixed(3)},${r.lng.toFixed(3)}`));
    return [...remote, ...quickMatches.filter((q) => !seen.has(`${q.lat.toFixed(3)},${q.lng.toFixed(3)}`))];
  } catch {
    return quickMatches;
  }
}

export function buildCityFromCoordinates(
  lat: number,
  lng: number,
  nameBn: string,
  timeZone = 'Asia/Dhaka'
): CityLocation {
  return {
    id: `custom-${lat.toFixed(4)}-${lng.toFixed(4)}`,
    nameBn,
    nameEn: nameBn,
    lat,
    lng,
    country: 'নির্বাচিত অবস্থান',
    timeZone,
    isCustomGps: true,
  };
}
