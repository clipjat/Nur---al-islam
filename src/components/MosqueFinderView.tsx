import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  APILoadingStatus,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiIsLoaded,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {ExternalLink, LocateFixed, MapPin, RefreshCw, Search, Star} from 'lucide-react';
import {CityLocation} from '../types/islamic';
import {toBengaliDigits} from '../utils/bengali';
import {
  LocationSearchResult,
  QUICK_DHAKA_AREAS,
  buildCityFromCoordinates,
  reverseGeocodeArea,
  searchAreaLocations,
} from '../utils/locationSearch';
import {calculateDistanceKm} from '../utils/prayerTimes';
import {MosqueLeafletMap} from './InteractiveLeafletMaps';

async function searchMosquesViaOverpass(
  centerLat: number,
  centerLng: number,
  radiusMeters: number
): Promise<MosquePlaceItem[]> {
  const query = `[out:json][timeout:12];(node["amenity"="place_of_worship"]["religion"="muslim"](around:${radiusMeters},${centerLat},${centerLng});way["amenity"="place_of_worship"]["religion"="muslim"](around:${radiusMeters},${centerLat},${centerLng}););out center 25;`;
  const res = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: {'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'},
    body: `data=${encodeURIComponent(query)}`,
  });
  if (!res.ok) throw new Error('Overpass search failed');
  const data = (await res.json()) as {
    elements?: Array<{
      id: number;
      lat?: number;
      lon?: number;
      center?: {lat: number; lon: number};
      tags?: Record<string, string>;
    }>;
  };
  return (data.elements || [])
    .map((el) => {
      const lat = typeof el.lat === 'number' ? el.lat : el.center?.lat;
      const lng = typeof el.lon === 'number' ? el.lon : el.center?.lon;
      if (typeof lat !== 'number' || typeof lng !== 'number') return null;
      const tags = el.tags || {};
      const name = tags['name:bn'] || tags.name || tags['name:en'] || 'স্থানীয় মসজিদ';
      const addressParts = [tags['addr:street'], tags['addr:suburb'], tags['addr:city']].filter(Boolean);
      const item: MosquePlaceItem = {
        id: `osm-${el.id}`,
        name,
        address: addressParts.join(', '),
        location: {lat, lng},
        googleMapsURI: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
        distanceKm: calculateDistanceKm(centerLat, centerLng, lat, lng),
      };
      return item;
    })
    .filter((item): item is MosquePlaceItem => item !== null)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 20);
}

interface MosquePlaceItem {
  id: string;
  name: string;
  address: string;
  location: {lat: number; lng: number};
  rating?: number;
  userRatingCount?: number;
  googleMapsURI?: string;
  distanceKm: number;
}

interface MosqueMarkerProps {
  mosque: MosquePlaceItem;
  isSelected: boolean;
  onSelect: (mosque: MosquePlaceItem) => void;
  onCloseInfo: () => void;
}

const MosqueMarkerItem: React.FC<MosqueMarkerProps> = ({
  mosque,
  isSelected,
  onSelect,
  onCloseInfo,
}) => {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={mosque.location}
        title={mosque.name}
        onClick={() => onSelect(mosque)}
      >
        <Pin
          background={isSelected ? '#B4832C' : '#0D6E4F'}
          borderColor={isSelected ? '#78350F' : '#064E3B'}
          glyphColor="#FFFFFF"
          scale={isSelected ? 1.25 : 1.05}
        />
      </AdvancedMarker>
      {isSelected && marker && (
        <InfoWindow anchor={marker} onCloseClick={onCloseInfo} maxWidth={260}>
          <div className="p-1 text-stone-900 space-y-1.5">
            <h3 className="font-bold text-sm leading-snug">{mosque.name}</h3>
            {mosque.address && (
              <p className="text-xs text-stone-600 leading-relaxed">{mosque.address}</p>
            )}
            <div className="flex items-center justify-between text-xs text-stone-600 pt-1">
              <span className="font-medium text-emerald-700 tabular-nums">
                দূরত্ব: {toBengaliDigits(mosque.distanceKm.toFixed(2))} কি.মি.
              </span>
              {typeof mosque.rating === 'number' && (
                <span className="font-medium tabular-nums">
                  ★ {toBengaliDigits(mosque.rating.toFixed(1))}
                </span>
              )}
            </div>
            {mosque.googleMapsURI && (
              <a
                href={mosque.googleMapsURI}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline pt-1"
              >
                <span>Google Maps-এ দিকনির্দেশনা</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
};

interface MosqueMapInnerProps {
  center: {lat: number; lng: number};
  radiusMeters: number;
  isDark: boolean;
  selectedMosque: MosquePlaceItem | null;
  onSelectMosque: (mosque: MosquePlaceItem | null) => void;
  onResultsUpdate: (mosques: MosquePlaceItem[]) => void;
  onLoadingChange: (loading: boolean) => void;
  onErrorChange: (err: string | null) => void;
  searchTrigger: number;
}

const MosqueMapInner: React.FC<MosqueMapInnerProps> = ({
  center,
  radiusMeters,
  isDark,
  selectedMosque,
  onSelectMosque,
  onResultsUpdate,
  onLoadingChange,
  onErrorChange,
  searchTrigger,
}) => {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const [mosques, setMosques] = useState<MosquePlaceItem[]>([]);

  const centerLat = center.lat;
  const centerLng = center.lng;

  const performNearbySearch = useCallback(async () => {
    if (!placesLib) return;
    onLoadingChange(true);
    onErrorChange(null);

    try {
      const request = {
        fields: [
          'id',
          'displayName',
          'location',
          'formattedAddress',
          'businessStatus',
          'googleMapsURI',
          'rating',
          'userRatingCount',
        ],
        locationRestriction: {
          center: {lat: centerLat, lng: centerLng},
          radius: Math.min(radiusMeters, 50000),
        },
        includedPrimaryTypes: ['mosque'],
        maxResultCount: 20,
        rankPreference: placesLib.SearchNearbyRankPreference.DISTANCE,
        language: 'bn',
        region: 'bd',
      };

      const {places} = await placesLib.Place.searchNearby(request);
      interface NearbyPlaceResult {
        id?: string;
        displayName?: string | null;
        formattedAddress?: string | null;
        googleMapsURI?: string | null;
        rating?: number | null;
        userRatingCount?: number | null;
        location?: {
          lat: (() => number) | number;
          lng: (() => number) | number;
        } | null;
      }
      const typedPlaces = (places || []) as unknown as NearbyPlaceResult[];
      const parsed: MosquePlaceItem[] = typedPlaces
        .filter((p) => Boolean(p.location))
        .map((p) => {
          const loc = p.location!;
          const lat = typeof loc.lat === 'function' ? loc.lat() : loc.lat;
          const lng = typeof loc.lng === 'function' ? loc.lng() : loc.lng;
          return {
            id: p.id || `${lat}-${lng}`,
            name: p.displayName || 'স্থানীয় মসজিদ',
            address: p.formattedAddress || '',
            location: {lat, lng},
            rating: typeof p.rating === 'number' ? p.rating : undefined,
            userRatingCount: typeof p.userRatingCount === 'number' ? p.userRatingCount : undefined,
            googleMapsURI: p.googleMapsURI || undefined,
            distanceKm: calculateDistanceKm(centerLat, centerLng, lat, lng),
          };
        })
        .sort((a, b) => a.distanceKm - b.distanceKm);

      setMosques(parsed);
      onResultsUpdate(parsed);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.includes('OVER_QUERY_LIMIT') ||
        msg.includes('429') ||
        msg.includes('Quota')
      ) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      try {
        const osmMosques = await searchMosquesViaOverpass(centerLat, centerLng, radiusMeters);
        setMosques(osmMosques);
        onResultsUpdate(osmMosques);
      } catch {
        onErrorChange('নিকটস্থ মসজিদ খুঁজে পেতে সমস্যা হয়েছে। অনুগ্রহ করে পরে আবার চেষ্টা করুন।');
        setMosques([]);
        onResultsUpdate([]);
      }
    } finally {
      onLoadingChange(false);
    }
  }, [placesLib, centerLat, centerLng, radiusMeters, onLoadingChange, onErrorChange, onResultsUpdate]);

  useEffect(() => {
    void performNearbySearch();
  }, [performNearbySearch, searchTrigger]);

  useEffect(() => {
    if (map && selectedMosque) {
      map.panTo(selectedMosque.location);
      map.setZoom(16);
    }
  }, [map, selectedMosque]);

  useEffect(() => {
    if (map) {
      map.panTo({lat: centerLat, lng: centerLng});
      onSelectMosque(null);
    }
  }, [map, centerLat, centerLng, onSelectMosque]);

  return (
    <GoogleMap
      defaultCenter={center}
      defaultZoom={14}
      mapId="DEMO_MAP_ID"
      gestureHandling="greedy"
      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
      style={{width: '100%', height: '100%'}}
    >
      {/* User/City Center Marker */}
      <AdvancedMarker position={center} title="আপনার নির্বাচিত অবস্থান">
        <div className="w-4 h-4 rounded-full bg-sky-600 border-2 border-white shadow-md" />
      </AdvancedMarker>

      {/* Nearby Mosque Markers */}
      {mosques.map((mosque) => (
        <MosqueMarkerItem
          key={mosque.id}
          mosque={mosque}
          isSelected={selectedMosque?.id === mosque.id}
          onSelect={(m) => onSelectMosque(m)}
          onCloseInfo={() => onSelectMosque(null)}
        />
      ))}
    </GoogleMap>
  );
};

interface MosqueFinderViewProps {
  city: CityLocation;
  isDark: boolean;
  hasMapsApiKey: boolean;
  mapsQuotaExceeded: boolean;
  onDetectGps: () => void;
  onSelectCustomCity: (city: CityLocation) => void;
  isLocating: boolean;
  locationAccuracyM?: number | null;
}

export const MosqueFinderView: React.FC<MosqueFinderViewProps> = ({
  city,
  isDark,
  hasMapsApiKey,
  mapsQuotaExceeded,
  onDetectGps,
  onSelectCustomCity,
  isLocating,
  locationAccuracyM,
}) => {
  const apiStatus = useApiLoadingStatus();
  const apiIsLoaded = useApiIsLoaded();

  const [radiusMeters, setRadiusMeters] = useState<number>(3000);
  const [mosques, setMosques] = useState<MosquePlaceItem[]>([]);
  const [selectedMosque, setSelectedMosque] = useState<MosquePlaceItem | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTrigger, setSearchTrigger] = useState(0);
  const [loadTimedOut, setLoadTimedOut] = useState(false);
  const [showAreaSearch, setShowAreaSearch] = useState(false);
  const [areaQuery, setAreaQuery] = useState('');
  const [areaResults, setAreaResults] = useState<LocationSearchResult[]>([]);
  const [isSearchingArea, setIsSearchingArea] = useState(false);

  const center = useMemo(() => ({lat: city.lat, lng: city.lng}), [city.lat, city.lng]);

  const handleSearchArea = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setIsSearchingArea(true);
    const list = await searchAreaLocations(areaQuery);
    setAreaResults(list);
    setIsSearchingArea(false);
  };

  const handlePickMapCoordinates = useCallback(
    async (lat: number, lng: number) => {
      const areaName = (await reverseGeocodeArea(lat, lng)) || 'নির্বাচিত পিন লোকেশন';
      onSelectCustomCity(buildCityFromCoordinates(lat, lng, areaName, city.timeZone));
    },
    [onSelectCustomCity, city.timeZone]
  );

  useEffect(() => {
    if (!hasMapsApiKey || apiIsLoaded) {
      setLoadTimedOut(false);
      return;
    }
    const timer = window.setTimeout(() => {
      if (!apiIsLoaded) setLoadTimedOut(true);
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [hasMapsApiKey, apiIsLoaded]);

  const useOsmFallback =
    !hasMapsApiKey ||
    mapsQuotaExceeded ||
    loadTimedOut ||
    !apiIsLoaded ||
    apiStatus === APILoadingStatus.FAILED ||
    apiStatus === APILoadingStatus.AUTH_FAILURE;

  useEffect(() => {
    if (!useOsmFallback) return;
    let cancelled = false;
    const runOverpass = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const list = await searchMosquesViaOverpass(center.lat, center.lng, radiusMeters);
        if (!cancelled) {
          setMosques(list);
        }
      } catch {
        if (!cancelled) {
          setError('নিকটস্থ মসজিদ খুঁজে পেতে সমস্যা হয়েছে। অনুগ্রহ করে পরে আবার চেষ্টা করুন।');
          setMosques([]);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };
    void runOverpass();
    return () => {
      cancelled = true;
    };
  }, [useOsmFallback, center.lat, center.lng, radiusMeters, searchTrigger]);

  return (
    <div className="space-y-6">
      {/* Controls Header */}
      <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100">
              স্থানীয় মসজিদ খুঁজুন · {city.nameBn}
            </h1>
            <p className="text-sm text-stone-500 dark:text-stone-400 mt-0.5">
              আপনার আশেপাশের মসজিদের অবস্থান, দূরত্ব এবং সরাসরি দিকনির্দেশনা
            </p>
            {typeof locationAccuracyM === 'number' && locationAccuracyM > 2000 && (
              <p className="text-xs text-amber-700 dark:text-amber-300 mt-1">
                সতর্কতা: ডিভাইস জিপিএস আনুমানিক {toBengaliDigits(Math.round(locationAccuracyM / 1000))} কি.মি. ত্রুটিপূর্ণ। "এলাকা খুঁজুন" থেকে সঠিক এলাকা বেছে নিন।
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowAreaSearch((v) => !v)}
              className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-stone-200 dark:border-emerald-900/70 text-sm font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/40 transition-colors whitespace-nowrap"
            >
              <Search className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>এলাকা খুঁজুন</span>
            </button>
            <button
              type="button"
              onClick={onDetectGps}
              disabled={isLocating}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-stone-200 dark:border-emerald-900/70 text-sm font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/40 transition-colors whitespace-nowrap"
            >
              <LocateFixed className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>{isLocating ? 'খোঁজা হচ্ছে...' : 'আমার অবস্থান (GPS)'}</span>
            </button>
            <button
              type="button"
              onClick={() => setSearchTrigger((n) => n + 1)}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-sm font-medium transition-colors whitespace-nowrap"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              <span>পুনরায় খুঁজুন</span>
            </button>
          </div>
        </div>

        {showAreaSearch && (
          <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] p-3.5 space-y-2.5">
            <form onSubmit={handleSearchArea} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={areaQuery}
                onChange={(e) => setAreaQuery(e.target.value)}
                placeholder="আপনার সঠিক এলাকা লিখুন (যেমন: মোহাম্মদপুর, ঢাকা)"
                className="flex-1 min-h-[40px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-sm"
              />
              <button
                type="submit"
                disabled={isSearchingArea}
                className="min-h-[40px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-medium shrink-0"
              >
                {isSearchingArea ? 'খোঁজা হচ্ছে...' : 'খুঁজুন'}
              </button>
            </form>
            <div className="flex flex-wrap gap-1.5">
              {(areaResults.length > 0 ? areaResults : QUICK_DHAKA_AREAS).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectCustomCity(
                      buildCityFromCoordinates(item.lat, item.lng, item.labelBn, item.timeZone)
                    );
                    setShowAreaSearch(false);
                  }}
                  className="min-h-[32px] px-3 py-1 rounded-lg bg-white dark:bg-[#121C19] border border-stone-200 dark:border-emerald-900/70 text-xs font-medium text-stone-700 dark:text-stone-200 hover:border-emerald-600 transition-colors"
                >
                  {item.labelBn}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Radius Selector */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100 dark:border-emerald-950/60">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-stone-500 dark:text-stone-400 mr-1">
              খোঁজার ব্যাসার্ধ:
            </span>
            {[1000, 3000, 5000, 10000].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRadiusMeters(r)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors ${
                  radiusMeters === r
                    ? 'bg-emerald-700 dark:bg-emerald-600 text-white'
                    : 'bg-stone-100 dark:bg-[#0F1815] text-stone-700 dark:text-stone-300'
                }`}
              >
                {toBengaliDigits(r / 1000)} কি.মি.
              </button>
            ))}
          </div>
          <span className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
            পাওয়া গেছে: {toBengaliDigits(mosques.length)}টি মসজিদ
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive Map (Google Maps with automatic Leaflet/OSM fallback) */}
        <div className="lg:col-span-7 rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 overflow-hidden bg-stone-100 dark:bg-[#0F1815] h-[420px] lg:h-[540px]">
          {useOsmFallback ? (
            <MosqueLeafletMap
              center={center}
              mosques={mosques}
              selectedMosqueId={selectedMosque?.id}
              onSelectMosque={(id) => {
                const found = mosques.find((m) => m.id === id) || null;
                setSelectedMosque(found);
              }}
              onPickLocation={handlePickMapCoordinates}
            />
          ) : (
            <MosqueMapInner
              center={center}
              radiusMeters={radiusMeters}
              isDark={isDark}
              selectedMosque={selectedMosque}
              onSelectMosque={setSelectedMosque}
              onResultsUpdate={setMosques}
              onLoadingChange={setIsLoading}
              onErrorChange={setError}
              searchTrigger={searchTrigger}
            />
          )}
        </div>

          {/* Mosque List Panel */}
          <aside className="lg:col-span-5 rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-100 dark:border-emerald-950/60 flex items-center justify-between">
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                নিকটস্থ মসজিদের তালিকা
              </h2>
              {isLoading && (
                <span className="text-xs text-emerald-700 dark:text-emerald-400">
                  খোঁজা হচ্ছে...
                </span>
              )}
            </div>

            {error && (
              <div className="p-4 text-sm text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-900/50">
                {error}
              </div>
            )}

            <div className="max-h-[480px] overflow-y-auto divide-y divide-stone-100 dark:divide-emerald-950/50">
              {isLoading && mosques.length === 0 ? (
                <div className="p-5 space-y-3">
                  {[1, 2, 3, 4].map((s) => (
                    <div
                      key={s}
                      className="h-16 rounded-xl bg-stone-100 dark:bg-emerald-950/40 animate-pulse"
                    />
                  ))}
                </div>
              ) : mosques.length === 0 ? (
                <div className="p-8 text-center space-y-2">
                  <MapPin className="w-8 h-8 text-stone-400 mx-auto" />
                  <p className="text-sm font-medium text-stone-700 dark:text-stone-300">
                    এই ব্যাসার্ধে কোনো মসজিদ পাওয়া যায়নি
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    অনুগ্রহ করে ব্যাসার্ধ বাড়িয়ে পুনরায় চেষ্টা করুন।
                  </p>
                </div>
              ) : (
                mosques.map((mosque, index) => {
                  const active = selectedMosque?.id === mosque.id;
                  const delayMs = Math.min(index, 14) * 55;
                  return (
                    <div
                      key={`${searchTrigger}-${mosque.id}`}
                      style={{animationDelay: `${delayMs}ms`}}
                      className={`p-4 transition-colors animate-mosque-fade-in motion-reduce:animate-none ${
                        active
                          ? 'bg-emerald-50/80 dark:bg-emerald-950/50'
                          : 'hover:bg-stone-50 dark:hover:bg-emerald-950/25'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedMosque(mosque)}
                        className="w-full text-left space-y-1"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                            {mosque.name}
                          </h3>
                          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                            {toBengaliDigits(mosque.distanceKm.toFixed(2))} কি.মি.
                          </span>
                        </div>
                        {mosque.address && (
                          <p className="text-xs text-stone-500 dark:text-stone-400 line-clamp-2">
                            {mosque.address}
                          </p>
                        )}
                      </button>

                      <div className="flex items-center justify-between gap-2 mt-2.5 pt-2 border-t border-stone-100 dark:border-emerald-950/40 text-xs">
                        {typeof mosque.rating === 'number' ? (
                          <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium tabular-nums">
                            <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                            {toBengaliDigits(mosque.rating.toFixed(1))}
                            {mosque.userRatingCount
                              ? ` (${toBengaliDigits(mosque.userRatingCount)})`
                              : ''}
                          </span>
                        ) : (
                          <span className="text-stone-400">মসজিদ</span>
                        )}

                        {mosque.googleMapsURI && (
                          <a
                            href={mosque.googleMapsURI}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                          >
                            <span>দিকনির্দেশনা</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </aside>
      </div>
    </div>
  );
};
