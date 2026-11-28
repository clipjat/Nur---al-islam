import React, {useEffect, useRef, useState} from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {Crosshair, Layers} from 'lucide-react';
import {CityLocation} from '../types/islamic';
import {toBengaliDigits} from '../utils/bengali';
import {KAABA_LAT, KAABA_LNG} from '../utils/prayerTimes';
import {buildGeodesicPoints} from '../utils/qiblaCompass';

type BaseLayerMode = 'street' | 'satellite';

const STREET_TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const SATELLITE_TILE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

function attachLayer(map: L.Map, mode: BaseLayerMode): L.TileLayer {
  const layer =
    mode === 'satellite'
      ? L.tileLayer(SATELLITE_TILE_URL, {
          maxZoom: 19,
          attribution: 'Esri World Imagery',
        })
      : L.tileLayer(STREET_TILE_URL, {
          maxZoom: 19,
          attribution: '© OpenStreetMap',
        });
  layer.addTo(map);
  return layer;
}

export interface QiblaLeafletMapProps {
  city: CityLocation;
  qiblaBearing: number;
  distanceToKaabaKm: number;
  cardinalNameBn: string;
  noticeMessage?: string;
  onPickLocation?: (lat: number, lng: number) => void;
}

export const QiblaLeafletMap: React.FC<QiblaLeafletMapProps> = ({
  city,
  qiblaBearing,
  distanceToKaabaKm,
  cardinalNameBn,
  noticeMessage,
  onPickLocation,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const overlayGroupRef = useRef<L.LayerGroup | null>(null);
  const onPickRef = useRef(onPickLocation);
  onPickRef.current = onPickLocation;
  const [layerMode, setLayerMode] = useState<BaseLayerMode>('street');
  const [pickMode, setPickMode] = useState(false);
  const pickModeRef = useRef(false);
  pickModeRef.current = pickMode;

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [city.lat, city.lng],
      zoom: 17,
      zoomControl: true,
    });
    mapRef.current = map;
    tileLayerRef.current = attachLayer(map, layerMode);
    overlayGroupRef.current = L.layerGroup().addTo(map);

    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 150);
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(el);

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (pickModeRef.current && onPickRef.current) {
        onPickRef.current(e.latlng.lat, e.latlng.lng);
        setPickMode(false);
      }
    });

    return () => {
      window.clearTimeout(resizeTimer);
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      overlayGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    tileLayerRef.current = attachLayer(map, layerMode);
  }, [layerMode]);

  useEffect(() => {
    const map = mapRef.current;
    const group = overlayGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    map.setView([city.lat, city.lng], map.getZoom() || 17);

    const geodesic = buildGeodesicPoints(city.lat, city.lng, KAABA_LAT, KAABA_LNG, 64);
    L.polyline(geodesic, {
      color: '#0D6E4F',
      weight: 4.5,
      opacity: 0.94,
    }).addTo(group);

    // Subtle local heading helper ray (~120m visible around rooftop)
    const userIcon = L.divIcon({
      className: '',
      html: `<div style="width:18px;height:18px;border-radius:9999px;background:#0D6E4F;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.4);"></div>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });

    L.marker([city.lat, city.lng], {icon: userIcon})
      .bindPopup(
        `<div style="font-family:inherit;font-size:12px;"><strong>${city.nameBn}</strong><br/>কিবলা: ${toBengaliDigits(
          qiblaBearing.toFixed(1)
        )}° (${cardinalNameBn})</div>`
      )
      .addTo(group);

    const kaabaIcon = L.divIcon({
      className: '',
      html: `<div style="width:22px;height:22px;border-radius:5px;background:#1C1917;border:2px solid #F59E0B;box-shadow:0 2px 8px rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;"><div style="width:100%;height:3px;background:#FBBF24;margin-top:-6px;"></div></div>`,
      iconSize: [22, 22],
      iconAnchor: [11, 11],
    });

    L.marker([KAABA_LAT, KAABA_LNG], {icon: kaabaIcon})
      .bindPopup('<div style="font-size:12px;"><strong>পবিত্র কাবা শরীফ</strong><br/>মক্কা আল-মুকাররামাহ</div>')
      .addTo(group);
  }, [city.lat, city.lng, city.nameBn, qiblaBearing, cardinalNameBn]);

  const handleRecenter = () => {
    mapRef.current?.setView([city.lat, city.lng], 17, {animate: true});
  };

  const handleShowKaabaOverview = () => {
    const map = mapRef.current;
    if (!map) return;
    const bounds = L.latLngBounds([
      [city.lat, city.lng],
      [KAABA_LAT, KAABA_LNG],
    ]);
    map.fitBounds(bounds, {padding: [40, 40]});
  };

  return (
    <div className="relative h-[420px] sm:h-[480px] rounded-2xl border border-stone-200 dark:border-emerald-900/70 overflow-hidden bg-stone-100 dark:bg-[#0F1815]">
      <div ref={containerRef} className="w-full h-full z-0" />

      {noticeMessage && (
        <div className="pointer-events-none absolute top-3 left-14 right-3 z-[400] flex justify-end">
          <div className="pointer-events-auto rounded-xl bg-white/95 dark:bg-[#121C19]/95 backdrop-blur-md border border-stone-200 dark:border-emerald-900/70 px-3 py-1.5 text-[11px] font-medium text-stone-700 dark:text-stone-200 shadow-sm">
            {noticeMessage}
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-[400] flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto rounded-xl bg-white/95 dark:bg-[#121C19]/95 backdrop-blur-md border border-stone-200 dark:border-emerald-900/70 px-3 py-2 text-xs font-semibold text-stone-800 dark:text-stone-100 shadow-md tabular-nums">
          সবুজ রেখা = কাবার দিক ({toBengaliDigits(qiblaBearing.toFixed(1))}° · {cardinalNameBn} ·{' '}
          {toBengaliDigits(distanceToKaabaKm)} কি.মি.)
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setLayerMode((m) => (m === 'street' ? 'satellite' : 'street'))}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/95 dark:bg-[#121C19]/95 border border-stone-200 dark:border-emerald-900/70 text-stone-800 dark:text-stone-100 text-xs font-semibold shadow-md hover:bg-stone-50"
          >
            <Layers className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
            <span>{layerMode === 'street' ? 'স্যাটেলাইট' : 'রাস্তা/মানচিত্র'}</span>
          </button>
          {onPickLocation && (
            <button
              type="button"
              onClick={() => setPickMode((v) => !v)}
              className={`min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-semibold shadow-md transition-colors ${
                pickMode
                  ? 'bg-amber-500 border-amber-600 text-white'
                  : 'bg-white/95 dark:bg-[#121C19]/95 border-stone-200 dark:border-emerald-900/70 text-stone-800 dark:text-stone-100'
              }`}
            >
              <span>{pickMode ? 'ম্যাপে ক্লিক করুন...' : 'পিন সেট করুন'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleShowKaabaOverview}
            className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/95 dark:bg-[#121C19]/95 border border-stone-200 dark:border-emerald-900/70 text-stone-800 dark:text-stone-100 text-xs font-semibold shadow-md hover:bg-stone-50"
          >
            <span>কাবা রুট</span>
          </button>
          <button
            type="button"
            onClick={handleRecenter}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow-md transition-colors"
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>আমার অবস্থান</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export interface LeafletMosqueItem {
  id: string;
  name: string;
  address: string;
  location: {lat: number; lng: number};
  distanceKm: number;
}

export interface MosqueLeafletMapProps {
  center: {lat: number; lng: number};
  mosques: LeafletMosqueItem[];
  selectedMosqueId?: string;
  onSelectMosque: (id: string) => void;
  onPickLocation?: (lat: number, lng: number) => void;
}

export const MosqueLeafletMap: React.FC<MosqueLeafletMapProps> = ({
  center,
  mosques,
  selectedMosqueId,
  onSelectMosque,
  onPickLocation,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const overlayGroupRef = useRef<L.LayerGroup | null>(null);
  const onPickRef = useRef(onPickLocation);
  onPickRef.current = onPickLocation;
  const [layerMode, setLayerMode] = useState<BaseLayerMode>('street');
  const [pickMode, setPickMode] = useState(false);
  const pickModeRef = useRef(false);
  pickModeRef.current = pickMode;

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [center.lat, center.lng],
      zoom: 14,
      zoomControl: true,
    });
    mapRef.current = map;
    tileLayerRef.current = attachLayer(map, layerMode);
    overlayGroupRef.current = L.layerGroup().addTo(map);

    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 150);
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(el);

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (pickModeRef.current && onPickRef.current) {
        onPickRef.current(e.latlng.lat, e.latlng.lng);
        setPickMode(false);
      }
    });

    return () => {
      window.clearTimeout(resizeTimer);
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      overlayGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    tileLayerRef.current = attachLayer(map, layerMode);
  }, [layerMode]);

  useEffect(() => {
    const map = mapRef.current;
    if (map) {
      map.setView([center.lat, center.lng], 14, {animate: true});
    }
  }, [center.lat, center.lng]);

  useEffect(() => {
    const map = mapRef.current;
    const group = overlayGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    const userIcon = L.divIcon({
      className: '',
      html: `<div style="width:16px;height:16px;border-radius:9999px;background:#0284C7;border:2.5px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.4);"></div>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8],
    });

    L.marker([center.lat, center.lng], {icon: userIcon})
      .bindPopup('<div style="font-size:12px;"><strong>আপনার নির্বাচিত অবস্থান</strong></div>')
      .addTo(group);

    for (const mosque of mosques) {
      const isSelected = mosque.id === selectedMosqueId;
      const mosqueIcon = L.divIcon({
        className: '',
        html: `<div style="width:${isSelected ? 26 : 20}px;height:${
          isSelected ? 26 : 20
        }px;border-radius:9999px;background:${isSelected ? '#B4832C' : '#0D6E4F'};border:2.5px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;color:#fff;font-size:10px;font-weight:700;">☪</div>`,
        iconSize: [isSelected ? 26 : 20, isSelected ? 26 : 20],
        iconAnchor: [isSelected ? 13 : 10, isSelected ? 13 : 10],
      });

      const marker = L.marker([mosque.location.lat, mosque.location.lng], {icon: mosqueIcon})
        .bindPopup(
          `<div style="font-size:12px;max-width:200px;"><strong>${mosque.name}</strong>${
            mosque.address ? `<br/><span>${mosque.address}</span>` : ''
          }<br/><span style="color:#0D6E4F;font-weight:600;">${toBengaliDigits(
            mosque.distanceKm.toFixed(2)
          )} কি.মি. দূরে</span></div>`
        )
        .on('click', () => onSelectMosque(mosque.id))
        .addTo(group);

      if (isSelected) {
        map.panTo([mosque.location.lat, mosque.location.lng]);
        marker.openPopup();
      }
    }
  }, [center.lat, center.lng, mosques, selectedMosqueId, onSelectMosque]);

  return (
    <div className="relative w-full h-full">
      <div ref={containerRef} className="w-full h-full z-0" />
      <div className="pointer-events-none absolute bottom-3 right-3 z-[400] flex flex-wrap items-center gap-1.5">
        {onPickLocation && (
          <button
            type="button"
            onClick={() => setPickMode((v) => !v)}
            className={`pointer-events-auto min-h-[34px] inline-flex items-center gap-1 px-3 py-1 rounded-xl border text-xs font-semibold shadow-md transition-colors ${
              pickMode
                ? 'bg-amber-500 border-amber-600 text-white'
                : 'bg-white/95 dark:bg-[#121C19]/95 border-stone-200 dark:border-emerald-900/70 text-stone-800 dark:text-stone-100'
            }`}
          >
            <span>{pickMode ? 'ম্যাপে ক্লিক করুন...' : 'পিন সেট করুন'}</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setLayerMode((m) => (m === 'street' ? 'satellite' : 'street'))}
          className="pointer-events-auto min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/95 dark:bg-[#121C19]/95 border border-stone-200 dark:border-emerald-900/70 text-stone-800 dark:text-stone-100 text-xs font-semibold shadow-md"
        >
          <Layers className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
          <span>{layerMode === 'street' ? 'স্যাটেলাইট' : 'মানচিত্র'}</span>
        </button>
        <button
          type="button"
          onClick={() => mapRef.current?.setView([center.lat, center.lng], 14, {animate: true})}
          className="pointer-events-auto min-h-[34px] inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow-md"
        >
          <Crosshair className="w-3.5 h-3.5" />
          <span>কেন্দ্র</span>
        </button>
      </div>
    </div>
  );
};
