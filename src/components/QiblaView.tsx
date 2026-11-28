import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  APILoadingStatus,
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useApiIsLoaded,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Crosshair,
  Map as MapIcon,
  MapPin,
  Navigation,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import {CityLocation} from '../types/islamic';
import {toBengaliDigits} from '../utils/bengali';
import {
  LocationSearchResult,
  QUICK_DHAKA_AREAS,
  buildCityFromCoordinates,
  reverseGeocodeArea,
  searchAreaLocations,
} from '../utils/locationSearch';
import {KAABA_LAT, KAABA_LNG} from '../utils/prayerTimes';
import {
  estimateMagneticDeclination,
  getScreenOrientationAngle,
  getSolarPosition,
  headingFromEuler3D,
  headingFromQuaternion,
} from '../utils/qiblaCompass';
import {QiblaLeafletMap} from './InteractiveLeafletMaps';

interface QiblaViewProps {
  city: CityLocation;
  qiblaBearing: number;
  distanceToKaabaKm: number;
  isDark: boolean;
  hasMapsApiKey: boolean;
  mapsQuotaExceeded: boolean;
  onDetectGps: () => void;
  onSelectCustomCity: (city: CityLocation) => void;
  isLocating: boolean;
  locationAccuracyM?: number | null;
}

type SensorMode =
  | 'none'
  | 'sensor-3d'
  | 'ios-compass'
  | 'absolute'
  | 'gyroscope'
  | 'manual';

interface AbsoluteOrientationSensorLike {
  quaternion?: number[];
  start: () => void;
  stop: () => void;
  addEventListener: (type: string, listener: EventListener) => void;
  removeEventListener: (type: string, listener: EventListener) => void;
}

interface GyroscopeSensorLike {
  x?: number;
  y?: number;
  z?: number;
  timestamp?: number;
  start: () => void;
  stop: () => void;
  addEventListener: (type: string, listener: EventListener) => void;
}

function getCardinalNameBn(deg: number): string {
  const normalized = ((deg % 360) + 360) % 360;
  const dirs = [
    'উত্তর',
    'উত্তর-পূর্ব',
    'পূর্ব',
    'দক্ষিণ-পূর্ব',
    'দক্ষিণ',
    'দক্ষিণ-পশ্চিম',
    'পশ্চিম',
    'উত্তর-পশ্চিম',
  ];
  const idx = Math.round(normalized / 45) % 8;
  return dirs[idx];
}

const QiblaGeodesicLine: React.FC<{
  lat: number;
  lng: number;
  recenterSignal: number;
}> = ({lat, lng, recenterSignal}) => {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');

  useEffect(() => {
    if (!map || !mapsLib) return;
    const line = new mapsLib.Polyline({
      path: [
        {lat, lng},
        {lat: KAABA_LAT, lng: KAABA_LNG},
      ],
      geodesic: true,
      strokeColor: '#0D6E4F',
      strokeOpacity: 0.94,
      strokeWeight: 4,
      map,
    });
    return () => {
      line.setMap(null);
    };
  }, [map, mapsLib, lat, lng]);

  useEffect(() => {
    if (map) {
      map.panTo({lat, lng});
    }
  }, [map, lat, lng, recenterSignal]);

  return null;
};

const QiblaMapSection: React.FC<{
  city: CityLocation;
  qiblaBearing: number;
  distanceToKaabaKm: number;
  hasMapsApiKey: boolean;
  mapsQuotaExceeded: boolean;
  onPickLocation: (lat: number, lng: number) => void;
}> = ({
  city,
  qiblaBearing,
  distanceToKaabaKm,
  hasMapsApiKey,
  mapsQuotaExceeded,
  onPickLocation,
}) => {
  const apiStatus = useApiLoadingStatus();
  const apiIsLoaded = useApiIsLoaded();
  const [recenterSignal, setRecenterSignal] = useState(0);
  const [loadTimedOut, setLoadTimedOut] = useState(false);
  const [preferStandardMap, setPreferStandardMap] = useState(false);

  useEffect(() => {
    if (!hasMapsApiKey || apiIsLoaded) {
      setLoadTimedOut(false);
      return;
    }
    const timer = window.setTimeout(() => {
      if (!apiIsLoaded) {
        setLoadTimedOut(true);
      }
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [hasMapsApiKey, apiIsLoaded]);

  const googleUnavailable =
    !hasMapsApiKey ||
    mapsQuotaExceeded ||
    loadTimedOut ||
    !apiIsLoaded ||
    apiStatus === APILoadingStatus.FAILED ||
    apiStatus === APILoadingStatus.AUTH_FAILURE;

  const useLeaflet = preferStandardMap || googleUnavailable;
  const cardinal = getCardinalNameBn(qiblaBearing);

  const fallbackNotice = !hasMapsApiKey
    ? 'স্ট্যান্ডার্ড ওপেনস্ট্রিট / স্যাটেলাইট মানচিত্র সক্রিয়'
    : mapsQuotaExceeded || apiStatus === APILoadingStatus.AUTH_FAILURE
      ? 'Google Maps সীমা অতিক্রম করায় স্ট্যান্ডার্ড ইন্টারেক্টিভ মানচিত্র দেখানো হচ্ছে'
      : !apiIsLoaded
        ? 'ইন্টারেক্টিভ ওপেনস্ট্রিট মানচিত্র সক্রিয় (রাস্তা ও স্যাটেলাইট ভিউ)'
        : undefined;

  return (
    <div className="space-y-2.5">
      {!googleUnavailable && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-stone-500 dark:text-stone-400">
            মানচিত্র ইঞ্জিন নির্বাচন:
          </span>
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-stone-100 dark:bg-[#0F1815]">
            <button
              type="button"
              onClick={() => setPreferStandardMap(false)}
              className={`min-h-[32px] px-3 rounded-lg text-xs font-medium transition-colors ${
                !preferStandardMap
                  ? 'bg-white dark:bg-emerald-700 text-stone-900 dark:text-white shadow-sm'
                  : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              Google Maps
            </button>
            <button
              type="button"
              onClick={() => setPreferStandardMap(true)}
              className={`min-h-[32px] px-3 rounded-lg text-xs font-medium transition-colors ${
                preferStandardMap
                  ? 'bg-white dark:bg-emerald-700 text-stone-900 dark:text-white shadow-sm'
                  : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              ওপেনস্ট্রিট / স্যাটেলাইট
            </button>
          </div>
        </div>
      )}

      {useLeaflet ? (
        <QiblaLeafletMap
          city={city}
          qiblaBearing={qiblaBearing}
          distanceToKaabaKm={distanceToKaabaKm}
          cardinalNameBn={cardinal}
          noticeMessage={preferStandardMap ? undefined : fallbackNotice}
          onPickLocation={onPickLocation}
        />
      ) : (
        <div className="relative h-[420px] sm:h-[480px] rounded-2xl border border-stone-200 dark:border-emerald-900/70 overflow-hidden bg-stone-100 dark:bg-[#0F1815]">
          <GoogleMap
            defaultCenter={{lat: city.lat, lng: city.lng}}
            defaultZoom={17}
            mapId="DEMO_MAP_ID"
            gestureHandling="greedy"
            mapTypeControl={true}
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            onClick={(ev) => {
              const ll = ev.detail.latLng;
              if (ll) onPickLocation(ll.lat, ll.lng);
            }}
            style={{width: '100%', height: '100%'}}
          >
            <AdvancedMarker position={{lat: city.lat, lng: city.lng}} title={city.nameBn}>
              <Pin background="#0D6E4F" borderColor="#064E3B" glyphColor="#FFFFFF" />
            </AdvancedMarker>
            <AdvancedMarker position={{lat: KAABA_LAT, lng: KAABA_LNG}} title="পবিত্র কাবা শরীফ">
              <Pin background="#1C1917" borderColor="#F59E0B" glyphColor="#FBBF24" />
            </AdvancedMarker>
            <QiblaGeodesicLine lat={city.lat} lng={city.lng} recenterSignal={recenterSignal} />
          </GoogleMap>

          <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 z-10">
            <div className="pointer-events-auto rounded-xl bg-white/95 dark:bg-[#121C19]/95 backdrop-blur-md border border-stone-200 dark:border-emerald-900/70 px-3.5 py-2 text-xs font-semibold text-stone-800 dark:text-stone-100 shadow-md tabular-nums">
              সবুজ রেখা = কাবার দিক ({toBengaliDigits(qiblaBearing.toFixed(1))}° · {cardinal})
            </div>

            <button
              type="button"
              onClick={() => setRecenterSignal((n) => n + 1)}
              className="pointer-events-auto min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow-md transition-colors"
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>আমার অবস্থানে ফিরুন</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export const QiblaView: React.FC<QiblaViewProps> = ({
  city,
  qiblaBearing,
  distanceToKaabaKm,
  hasMapsApiKey,
  mapsQuotaExceeded,
  onDetectGps,
  onSelectCustomCity,
  isLocating,
  locationAccuracyM,
}) => {
  const [viewMode, setViewMode] = useState<'compass' | 'map'>('compass');
  const [deviceHeading, setDeviceHeading] = useState<number>(0);
  const [animatedDialRot, setAnimatedDialRot] = useState<number>(0);
  const [tiltBubble, setTiltBubble] = useState<{x: number; y: number}>({x: 0, y: 0});
  const [northOffset, setNorthOffset] = useState<number>(0);
  const [sensorActivationTick, setSensorActivationTick] = useState<number>(0);

  const [areaQuery, setAreaQuery] = useState('');
  const [areaResults, setAreaResults] = useState<LocationSearchResult[]>([]);
  const [showAreaSearch, setShowAreaSearch] = useState(false);
  const [isSearchingArea, setIsSearchingArea] = useState(false);

  const targetHeadingRef = useRef<number>(0);
  const currentDialRotRef = useRef<number>(0);
  const smoothVecRef = useRef<{sin: number; cos: number} | null>(null);
  const hasAbsoluteRef = useRef<boolean>(false);
  const has3DSensorRef = useRef<boolean>(false);
  const lastGyroRawRef = useRef<number | null>(null);
  const gyroZeroRef = useRef<number>(0);
  const allowAutoGyroRef = useRef<boolean>(false);
  const rawGyroAngleRef = useRef<number>(0);
  const wasAlignedRef = useRef<boolean>(false);

  const [sensorMode, setSensorMode] = useState<SensorMode>('none');
  const [hasGyroSignal, setHasGyroSignal] = useState<boolean>(false);
  const [hasDeviceOrientationSignal, setHasDeviceOrientationSignal] = useState<boolean>(false);
  const [sensorMessage, setSensorMessage] = useState<string | null>(null);
  const [applyTrueNorthDeclination, setApplyTrueNorthDeclination] = useState<boolean>(true);
  const [invertSensorYaw, setInvertSensorYaw] = useState<boolean>(false);
  const [isGyroCalibrated, setIsGyroCalibrated] = useState<boolean>(false);
  const [compassAccuracyDeg, setCompassAccuracyDeg] = useState<number | null>(null);
  const [showCalibrationGuide, setShowCalibrationGuide] = useState<boolean>(false);
  const [rawMagneticHeading, setRawMagneticHeading] = useState<number>(0);

  const sensorModeRef = useRef<SensorMode>('none');
  const northOffsetRef = useRef<number>(0);
  const applyDeclinationRef = useRef<boolean>(true);
  const invertSensorYawRef = useRef<boolean>(false);
  const hasDeviceOrientationRef = useRef<boolean>(false);
  const rawMagneticHeadingRef = useRef<number>(0);

  const magneticDeclination = useMemo(
    () => estimateMagneticDeclination(city.lat, city.lng),
    [city.lat, city.lng]
  );
  const magneticDeclinationRef = useRef<number>(magneticDeclination);

  useEffect(() => {
    sensorModeRef.current = sensorMode;
  }, [sensorMode]);

  useEffect(() => {
    northOffsetRef.current = northOffset;
  }, [northOffset]);

  useEffect(() => {
    applyDeclinationRef.current = applyTrueNorthDeclination;
  }, [applyTrueNorthDeclination]);

  useEffect(() => {
    invertSensorYawRef.current = invertSensorYaw;
  }, [invertSensorYaw]);

  useEffect(() => {
    magneticDeclinationRef.current = magneticDeclination;
  }, [magneticDeclination]);

  useEffect(() => {
    rawMagneticHeadingRef.current = rawMagneticHeading;
  }, [rawMagneticHeading]);

  const [solarNow, setSolarNow] = useState<Date>(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setSolarNow(new Date()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  const solarPos = useMemo(
    () => getSolarPosition(solarNow, city.lat, city.lng),
    [solarNow, city.lat, city.lng]
  );

  // Smooth 60fps requestAnimationFrame spring animation for real-time needle & dial motion
  useEffect(() => {
    let rafId = 0;
    const tick = () => {
      const targetRot = -targetHeadingRef.current;
      const curRot = currentDialRotRef.current;
      const shortestDelta = ((((targetRot - curRot) % 360) + 540) % 360) - 180;
      if (Math.abs(shortestDelta) > 0.05) {
        const nextRot = curRot + shortestDelta * 0.24;
        currentDialRotRef.current = nextRot;
        setAnimatedDialRot(nextRot);
      } else if (curRot !== targetRot) {
        currentDialRotRef.current = targetRot;
        setAnimatedDialRot(targetRot);
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const applyHeading = useCallback((rawHeading: number, smooth = true) => {
    const normalizedInput = ((rawHeading % 360) + 360) % 360;
    let finalHeading = normalizedInput;

    if (smooth) {
      const rad = (normalizedInput * Math.PI) / 180;
      const factor = 0.42;
      if (!smoothVecRef.current) {
        smoothVecRef.current = {sin: Math.sin(rad), cos: Math.cos(rad)};
      } else {
        smoothVecRef.current = {
          sin: smoothVecRef.current.sin * (1 - factor) + Math.sin(rad) * factor,
          cos: smoothVecRef.current.cos * (1 - factor) + Math.cos(rad) * factor,
        };
      }
      finalHeading =
        ((Math.atan2(smoothVecRef.current.sin, smoothVecRef.current.cos) * 180) / Math.PI + 360) %
        360;
    } else {
      const rad = (normalizedInput * Math.PI) / 180;
      smoothVecRef.current = {sin: Math.sin(rad), cos: Math.cos(rad)};
    }

    targetHeadingRef.current = finalHeading;
    setDeviceHeading(finalHeading);
  }, []);

  const isManualMode = sensorMode === 'manual';

  const normalizeSigned180 = (deg: number): number => ((((deg % 360) + 540) % 360) - 180);

  const applyRawSensorHeading = useCallback(
    (rawHeading: number, mode: SensorMode, smooth = true) => {
      const normalizedRaw = ((rawHeading % 360) + 360) % 360;
      const orientedRaw = invertSensorYawRef.current ? (360 - normalizedRaw) % 360 : normalizedRaw;
      const decl =
        mode === 'ios-compass' || !applyDeclinationRef.current
          ? 0
          : magneticDeclinationRef.current;

      if (mode === 'gyroscope') {
        applyHeading(orientedRaw - gyroZeroRef.current + decl + northOffsetRef.current, smooth);
      } else {
        applyHeading(orientedRaw + decl + northOffsetRef.current, smooth);
      }
    },
    [applyHeading]
  );

  // Auto-enable gyroscope tracking after 450ms if no absolute magnetometer sensor fires
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!hasAbsoluteRef.current) {
        allowAutoGyroRef.current = true;
        if (lastGyroRawRef.current !== null && sensorModeRef.current !== 'manual') {
          setSensorMode('gyroscope');
          applyRawSensorHeading(lastGyroRawRef.current, 'gyroscope', true);
        }
      }
    }, 450);
    return () => window.clearTimeout(timer);
  }, [sensorActivationTick, applyRawSensorHeading]);

  // Fallback Tier: W3C AbsoluteOrientationSensor & Gyroscope
  // Waits 750ms so OS-calibrated DeviceOrientationEvent (deviceorientationabsolute / webkitCompassHeading)
  // always gets first priority and prevents experimental 3D sensor yaw conflicts.
  useEffect(() => {
    if (isManualMode) return;

    let sensorInstance: AbsoluteOrientationSensorLike | null = null;
    let gyroInstance: GyroscopeSensorLike | null = null;
    let cancelled = false;

    const startFallbackSensors = async () => {
      if (cancelled || hasAbsoluteRef.current) return;

      const SensorCtor = (
        window as unknown as {
          AbsoluteOrientationSensor?: new (opts?: {
            frequency?: number;
            referenceFrame?: 'device' | 'screen';
          }) => AbsoluteOrientationSensorLike;
        }
      ).AbsoluteOrientationSensor;

      const GyroCtor = (
        window as unknown as {
          Gyroscope?: new (opts?: {
            frequency?: number;
            referenceFrame?: 'device' | 'screen';
          }) => GyroscopeSensorLike;
        }
      ).Gyroscope;

      if (SensorCtor && !hasAbsoluteRef.current) {
        try {
          if (navigator.permissions?.query) {
            const checks = await Promise.allSettled([
              navigator.permissions.query({name: 'accelerometer' as PermissionName}),
              navigator.permissions.query({name: 'gyroscope' as PermissionName}),
              navigator.permissions.query({name: 'magnetometer' as PermissionName}),
            ]);
            const denied = checks.some(
              (r) => r.status === 'fulfilled' && r.value.state === 'denied'
            );
            if (denied) return;
          }
          if (cancelled || hasAbsoluteRef.current) return;

          const sensor = new SensorCtor({frequency: 60, referenceFrame: 'screen'});
          sensorInstance = sensor;
          sensor.addEventListener('reading', () => {
            if (sensorModeRef.current === 'manual') return;
            // Never override OS-calibrated deviceorientationabsolute or iOS compass
            if (hasAbsoluteRef.current && !has3DSensorRef.current) return;
            const q = sensor.quaternion;
            if (!q || q.length < 4) return;
            has3DSensorRef.current = true;
            hasAbsoluteRef.current = true;
            const magHeading = headingFromQuaternion(q[0], q[1], q[2], q[3]);
            setRawMagneticHeading(magHeading);
            if (sensorModeRef.current !== 'sensor-3d') {
              setSensorMode('sensor-3d');
            }
            setSensorMessage(null);
            applyRawSensorHeading(magHeading, 'sensor-3d', true);
          });
          sensor.addEventListener('error', () => {
            has3DSensorRef.current = false;
          });
          sensor.start();
          return;
        } catch {
          has3DSensorRef.current = false;
        }
      }

      // Standalone W3C Gyroscope fallback ONLY when DeviceOrientationEvent is silent
      if (GyroCtor && !cancelled) {
        try {
          const gyro = new GyroCtor({frequency: 30, referenceFrame: 'screen'});
          gyroInstance = gyro;
          let lastTs: number | null = null;
          gyro.addEventListener('reading', () => {
            if (
              sensorModeRef.current === 'manual' ||
              hasAbsoluteRef.current ||
              has3DSensorRef.current ||
              hasDeviceOrientationRef.current
            ) {
              return;
            }
            const zRate = gyro.z || 0;
            const ts = gyro.timestamp || performance.now();
            if (lastTs !== null) {
              const dt = Math.min(0.2, Math.max(0, (ts - lastTs) / 1000));
              rawGyroAngleRef.current =
                (rawGyroAngleRef.current - (zRate * dt * 180) / Math.PI + 360) % 360;
              lastGyroRawRef.current = rawGyroAngleRef.current;
              setRawMagneticHeading(rawGyroAngleRef.current);
              setHasGyroSignal(true);
              if (allowAutoGyroRef.current) {
                if (sensorModeRef.current !== 'gyroscope') {
                  setSensorMode('gyroscope');
                }
                applyRawSensorHeading(rawGyroAngleRef.current, 'gyroscope', true);
              }
            }
            lastTs = ts;
          });
          gyro.start();
        } catch {
          // ignore if blocked
        }
      }
    };

    const delayTimer = window.setTimeout(() => {
      void startFallbackSensors();
    }, 750);

    return () => {
      cancelled = true;
      window.clearTimeout(delayTimer);
      try {
        sensorInstance?.stop();
      } catch {
        // ignore
      }
      try {
        gyroInstance?.stop();
      } catch {
        // ignore
      }
    };
  }, [isManualMode, sensorActivationTick, applyRawSensorHeading]);

  // Primary Tier: DeviceOrientationEvent (iOS webkitCompassHeading + deviceorientationabsolute + relative gyroscope)
  useEffect(() => {
    if (isManualMode) return;

    const updateTiltBubble = (beta: number | null, gamma: number | null) => {
      if (typeof beta === 'number' && !Number.isNaN(beta) && typeof gamma === 'number' && !Number.isNaN(gamma)) {
        const clampedX = Math.max(-18, Math.min(18, (gamma / 45) * 18));
        const clampedY = Math.max(-18, Math.min(18, (beta / 45) * 18));
        setTiltBubble({x: clampedX, y: clampedY});
      }
    };

    const handleAbsolute = (event: DeviceOrientationEvent) => {
      updateTiltBubble(event.beta, event.gamma);
      if (sensorModeRef.current === 'manual') return;
      if (typeof event.alpha !== 'number' || Number.isNaN(event.alpha)) return;
      has3DSensorRef.current = false;
      hasAbsoluteRef.current = true;
      hasDeviceOrientationRef.current = true;
      setHasDeviceOrientationSignal(true);
      const screenAngle = getScreenOrientationAngle();
      const magHeading = headingFromEuler3D(event.alpha, event.beta, event.gamma, screenAngle);
      setRawMagneticHeading(magHeading);
      if (sensorModeRef.current !== 'absolute') {
        setSensorMode('absolute');
      }
      setSensorMessage(null);
      applyRawSensorHeading(magHeading, 'absolute', true);
    };

    const handleStandard = (event: DeviceOrientationEvent) => {
      updateTiltBubble(event.beta, event.gamma);
      if (sensorModeRef.current === 'manual') return;

      const screenAngle = getScreenOrientationAngle();
      const iosEvent = event as DeviceOrientationEvent & {
        webkitCompassHeading?: number;
        webkitCompassAccuracy?: number;
      };
      const webkitHeading = iosEvent.webkitCompassHeading;

      if (typeof webkitHeading === 'number' && !Number.isNaN(webkitHeading)) {
        has3DSensorRef.current = false;
        hasAbsoluteRef.current = true;
        hasDeviceOrientationRef.current = true;
        setHasDeviceOrientationSignal(true);
        if (typeof iosEvent.webkitCompassAccuracy === 'number') {
          setCompassAccuracyDeg(iosEvent.webkitCompassAccuracy);
        }
        const rawHeading = ((webkitHeading + screenAngle) % 360 + 360) % 360;
        setRawMagneticHeading(rawHeading);
        if (sensorModeRef.current !== 'ios-compass') {
          setSensorMode('ios-compass');
        }
        setSensorMessage(null);
        applyRawSensorHeading(rawHeading, 'ios-compass', true);
        return;
      }

      if (typeof event.alpha !== 'number' || Number.isNaN(event.alpha)) return;
      hasDeviceOrientationRef.current = true;
      setHasDeviceOrientationSignal(true);

      const raw = headingFromEuler3D(event.alpha, event.beta, event.gamma, screenAngle);

      if (event.absolute === true) {
        has3DSensorRef.current = false;
        hasAbsoluteRef.current = true;
        setRawMagneticHeading(raw);
        if (sensorModeRef.current !== 'absolute') {
          setSensorMode('absolute');
        }
        setSensorMessage(null);
        applyRawSensorHeading(raw, 'absolute', true);
        return;
      }

      if (!hasAbsoluteRef.current && !has3DSensorRef.current) {
        lastGyroRawRef.current = raw;
        setRawMagneticHeading(raw);
        setHasGyroSignal(true);
        if (allowAutoGyroRef.current) {
          if (sensorModeRef.current !== 'gyroscope') {
            setSensorMode('gyroscope');
          }
          applyRawSensorHeading(raw, 'gyroscope', true);
        }
      }
    };

    window.addEventListener('deviceorientationabsolute', handleAbsolute as EventListener);
    window.addEventListener('deviceorientation', handleStandard);
    return () => {
      window.removeEventListener('deviceorientationabsolute', handleAbsolute as EventListener);
      window.removeEventListener('deviceorientation', handleStandard);
    };
  }, [isManualMode, sensorActivationTick, applyRawSensorHeading]);

  // Immediately re-apply heading when True North declination toggle, invert flag, or offset changes
  useEffect(() => {
    const mode = sensorModeRef.current;
    if (mode === 'manual' || mode === 'none') return;
    applyRawSensorHeading(rawMagneticHeadingRef.current, mode, false);
  }, [applyTrueNorthDeclination, invertSensorYaw, northOffset, magneticDeclination, applyRawSensorHeading]);

  const enableCompassSensor = async () => {
    setSensorMode('none');
    setSensorMessage(null);
    const DOE =
      typeof window !== 'undefined'
        ? (window.DeviceOrientationEvent as unknown as {
            requestPermission?: () => Promise<'granted' | 'denied'>;
          })
        : undefined;

    if (typeof DOE?.requestPermission === 'function') {
      try {
        const res = await DOE.requestPermission();
        if (res === 'granted') {
          allowAutoGyroRef.current = true;
          setSensorActivationTick((t) => t + 1);
          setSensorMessage(
            'ডিভাইস ওরিয়েন্টেশন সেন্সর চালু হয়েছে। নির্ভুল ফলাফলের জন্য ফোনটি ৮-আকৃতিতে ঘুরিয়ে ক্যালিব্রেট করুন।'
          );
        } else {
          setSensorMessage('সেন্সরের অনুমতি পাওয়া যায়নি। সূর্য-দিক বা মানচিত্র ব্যবহার করুন।');
        }
      } catch {
        setSensorMessage('এই ডিভাইসে সরাসরি সেন্সর সক্রিয় করা যায়নি।');
      }
    } else if ((hasGyroSignal || hasDeviceOrientationSignal) && !hasAbsoluteRef.current) {
      allowAutoGyroRef.current = true;
      if (lastGyroRawRef.current !== null) {
        gyroZeroRef.current = invertSensorYaw
          ? (360 - lastGyroRawRef.current) % 360
          : lastGyroRawRef.current;
      }
      setNorthOffset(0);
      setIsGyroCalibrated(false);
      setShowCalibrationGuide(true);
      setSensorMode('gyroscope');
      setSensorMessage(
        'জাইরোস্কোপ (DeviceOrientation) রিয়েল-টাইম মোড সক্রিয়। আপনার বর্তমান মুখ অনুযায়ী দিক ক্যালিব্রেট করুন।'
      );
    } else if (!hasAbsoluteRef.current) {
      allowAutoGyroRef.current = true;
      setSensorActivationTick((t) => t + 1);
      setSensorMessage(
        'অটো ম্যাগনেটিক সেন্সর পাওয়া না গেলে জাইরোস্কোপ বা সূর্য-দিক নির্দেশনা ব্যবহার করুন।'
      );
    } else {
      setSensorActivationTick((t) => t + 1);
      setSensorMessage('কম্পাস সেন্সর রিফ্রেশ করা হয়েছে।');
    }
  };

  const handleManualHeadingChange = (heading: number) => {
    setSensorMode('manual');
    applyHeading(heading, false);
  };

  const handleAnchorKnownDirection = (trueHeadingDeg: number) => {
    const raw = lastGyroRawRef.current ?? rawMagneticHeadingRef.current;
    const orientedRaw = invertSensorYawRef.current ? (360 - raw) % 360 : raw;
    const mode = sensorModeRef.current;
    const decl =
      mode === 'ios-compass' || !applyDeclinationRef.current ? 0 : magneticDeclinationRef.current;

    if (mode === 'gyroscope' || (!hasAbsoluteRef.current && hasGyroSignal)) {
      gyroZeroRef.current = ((orientedRaw + decl - trueHeadingDeg) % 360 + 360) % 360;
      setNorthOffset(0);
      allowAutoGyroRef.current = true;
      setSensorMode('gyroscope');
      applyHeading(trueHeadingDeg, false);
    } else if (mode === 'sensor-3d' || mode === 'absolute' || mode === 'ios-compass') {
      const needed = normalizeSigned180(trueHeadingDeg - (orientedRaw + decl));
      setNorthOffset(Math.round(needed));
      applyHeading(trueHeadingDeg, false);
    } else {
      handleManualHeadingChange(trueHeadingDeg);
    }
    setIsGyroCalibrated(true);
    setShowCalibrationGuide(false);
    setSensorMessage(
      `কম্পাসটি ${getCardinalNameBn(trueHeadingDeg)} (${toBengaliDigits(trueHeadingDeg)}°) বরাবর ক্যালিব্রেট হয়েছে।`
    );
  };

  const handleZeroGyroNorth = () => {
    handleAnchorKnownDirection(0);
  };

  const handleFlip180 = () => {
    setNorthOffset((prev) => normalizeSigned180(prev + 180));
    setIsGyroCalibrated(true);
    setSensorMessage('কম্পাসের দিক ১৮০° ঘোরানো হয়েছে।');
  };

  const handleAlignWithSun = () => {
    if (solarPos.altitudeDeg <= 0) return;
    handleAnchorKnownDirection(Math.round(solarPos.azimuth));
    setSensorMessage('কম্পাসটি সূর্যের বাস্তব ট্রু নর্থ দিকের সাথে ক্যালিব্রেট হয়েছে।');
  };

  const handleConfirmCalibration = () => {
    setIsGyroCalibrated(true);
    setShowCalibrationGuide(false);
    setSensorMessage('ম্যাগনেটিক ও ট্রু নর্থ ক্যালিব্রেশন সংরক্ষণ করা হয়েছে।');
  };

  const handleResetCalibration = () => {
    setIsGyroCalibrated(false);
    setNorthOffset(0);
    setShowCalibrationGuide(true);
  };

  const handleSearchArea = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setIsSearchingArea(true);
    const list = await searchAreaLocations(areaQuery);
    setAreaResults(list);
    setIsSearchingArea(false);
  };

  const handlePickMapCoordinates = async (lat: number, lng: number) => {
    const areaName = (await reverseGeocodeArea(lat, lng)) || 'নির্বাচিত পিন লোকেশন';
    onSelectCustomCity(buildCityFromCoordinates(lat, lng, areaName, city.timeZone));
  };

  const relativeAngle = ((qiblaBearing - deviceHeading) % 360 + 360) % 360;
  const shortestDiff = relativeAngle > 180 ? 360 - relativeAngle : relativeAngle;
  const isAligned = shortestDiff <= 4;
  const isSunVisible = solarPos.altitudeDeg > 0;
  const sunToQiblaAngle = ((qiblaBearing - solarPos.azimuth) % 360 + 360) % 360;
  const sunToQiblaShortest = sunToQiblaAngle > 180 ? 360 - sunToQiblaAngle : sunToQiblaAngle;

  const isLowAccuracyMagnetometer =
    compassAccuracyDeg !== null && (compassAccuracyDeg < 0 || compassAccuracyDeg > 18);
  const needsDeclinationSync =
    (sensorMode === 'absolute' || sensorMode === 'sensor-3d') && !applyTrueNorthDeclination;
  const calibrationRequired =
    sensorMode === 'gyroscope'
      ? !isGyroCalibrated
      : sensorMode === 'none'
        ? !isGyroCalibrated
        : isLowAccuracyMagnetometer || needsDeclinationSync;

  // Needle points at qiblaBearing relative to North on the rotating dial,
  // OR equivalently animatedQiblaScreenAngle relative to top of phone!
  const animatedQiblaScreenAngle = qiblaBearing + animatedDialRot;

  useEffect(() => {
    if (isAligned && !wasAlignedRef.current) {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(25);
      }
    }
    wasAlignedRef.current = isAligned;
  }, [isAligned]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-stone-100 dark:border-emerald-950/60">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100">
              কিবলা নির্দেশনা · {city.nameBn}
            </h1>
            <p className="text-sm text-stone-500 dark:text-stone-400 mt-0.5">
              পবিত্র কাবা শরীফের কৌণিক দিক: {toBengaliDigits(qiblaBearing.toFixed(1))}° (
              {getCardinalNameBn(qiblaBearing)}) · দূরত্ব {toBengaliDigits(distanceToKaabaKm)} কি.মি.
            </p>
            {typeof locationAccuracyM === 'number' && locationAccuracyM > 2000 && (
              <p className="text-xs text-amber-700 dark:text-amber-300 mt-1">
                সতর্কতা: ডিভাইস জিপিএস আনুমানিক {toBengaliDigits(Math.round(locationAccuracyM / 1000))} কি.মি. ত্রুটিপূর্ণ। সঠিক এলাকার জন্য নিচের "এলাকা পরিবর্তন" ব্যবহার করুন।
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Mode Switch */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-stone-100 dark:bg-[#0F1815]">
              <button
                type="button"
                onClick={() => setViewMode('compass')}
                className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  viewMode === 'compass'
                    ? 'bg-white dark:bg-emerald-700 text-stone-900 dark:text-white shadow-sm'
                    : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>কম্পাস</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('map')}
                className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  viewMode === 'map'
                    ? 'bg-white dark:bg-emerald-700 text-stone-900 dark:text-white shadow-sm'
                    : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span>কিবলা মানচিত্র</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowAreaSearch((v) => !v)}
              className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-stone-200 dark:border-emerald-900/70 text-xs sm:text-sm font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/40 transition-colors whitespace-nowrap"
            >
              <Search className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>এলাকা খুঁজুন</span>
            </button>

            <button
              type="button"
              onClick={onDetectGps}
              disabled={isLocating}
              className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-stone-200 dark:border-emerald-900/70 text-xs sm:text-sm font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/40 transition-colors whitespace-nowrap"
            >
              <MapPin className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>{isLocating ? 'নির্ণয় হচ্ছে...' : 'GPS লোকেশন'}</span>
            </button>

            {viewMode === 'compass' && (
              <button
                type="button"
                onClick={enableCompassSensor}
                className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
              >
                <Compass className="w-4 h-4" />
                <span>
                  {sensorMode === 'sensor-3d'
                    ? '3D জাইরো সক্রিয়'
                    : sensorMode === 'ios-compass' || sensorMode === 'absolute'
                      ? 'লাইভ সেন্সর সক্রিয়'
                      : sensorMode === 'gyroscope'
                        ? 'জাইরোস্কোপ সক্রিয়'
                        : 'সেন্সর চালু করুন'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Exact Neighborhood / Area Search Drawer */}
        {showAreaSearch && (
          <div className="mt-4 rounded-2xl border border-emerald-200/80 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] p-4 space-y-3">
            <form onSubmit={handleSearchArea} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={areaQuery}
                onChange={(e) => setAreaQuery(e.target.value)}
                placeholder="আপনার সঠিক এলাকা লিখুন (যেমন: মোহাম্মদপুর, ঢাকা বা Mohammadpur Dhaka)"
                className="flex-1 min-h-[42px] px-3.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-sm"
              />
              <button
                type="submit"
                disabled={isSearchingArea}
                className="min-h-[42px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-medium shrink-0"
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

        {/* Sensor Diagnostics & Calibration Required Indicator */}
        {viewMode === 'compass' && (
          <div className="mt-4 space-y-2.5">
            <div
              className={`flex flex-wrap items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs ${
                calibrationRequired
                  ? 'border-amber-300 dark:border-amber-800/80 bg-amber-50/90 dark:bg-amber-950/35'
                  : 'border-emerald-200/80 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815]'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                {calibrationRequired ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-600 text-white font-bold tracking-tight shrink-0 animate-pulse">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Calibration Required</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-semibold shrink-0">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Calibrated · True North</span>
                  </span>
                )}

                <span className="font-medium text-stone-700 dark:text-stone-200">
                  {sensorMode === 'sensor-3d'
                    ? `৩ডি জাইরো-ম্যাগনেটোমিটার সক্রিয় · ট্রু নর্থ বিচ্যুতি: ${
                        magneticDeclination >= 0 ? '+' : ''
                      }${toBengaliDigits(magneticDeclination.toFixed(1))}°`
                    : sensorMode === 'ios-compass'
                      ? `iOS কোর-লোকেশন কম্পাস সক্রিয়${
                          compassAccuracyDeg !== null && compassAccuracyDeg > 0
                            ? ` (±${toBengaliDigits(Math.round(compassAccuracyDeg))}°)`
                            : ''
                        }`
                      : sensorMode === 'absolute'
                        ? `DeviceOrientation অ্যাবসলিউট সক্রিয় · চুম্বকীয় বিচ্যুতি: ${
                            magneticDeclination >= 0 ? '+' : ''
                          }${toBengaliDigits(magneticDeclination.toFixed(1))}°`
                        : sensorMode === 'gyroscope'
                          ? isGyroCalibrated
                            ? 'জাইরোস্কোপ লাইভ ট্র্যাকিং সক্রিয় (ট্রু নর্থ ক্যালিব্রেটেড)'
                            : 'জাইরোস্কোপে ম্যাগনেটিক নর্থ ও ট্রু নর্থ পার্থক্য ক্যালিব্রেট করুন'
                          : sensorMode === 'manual'
                            ? 'হস্তচালিত / সূর্য-দিক নির্দেশনা সক্রিয়'
                            : 'ডিভাইস ওরিয়েন্টেশন সেন্সরের জন্য প্রস্তুত — নিচে ক্যালিব্রেশন বা দিক বাটন দেখুন'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowCalibrationGuide((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold border transition-colors ${
                    calibrationRequired
                      ? 'bg-white dark:bg-[#121C19] border-amber-400 text-amber-900 dark:text-amber-200 hover:bg-amber-100/60'
                      : 'bg-white dark:bg-[#121C19] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200'
                  }`}
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>{showCalibrationGuide ? 'ক্যালিব্রেশন লুকান' : 'ক্যালিব্রেট করুন'}</span>
                </button>
                {isSunVisible && (
                  <button
                    type="button"
                    onClick={handleAlignWithSun}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-semibold transition-colors"
                  >
                    <Sun className="w-3 h-3" />
                    <span>সূর্যের সাথে মিলান</span>
                  </button>
                )}
                {(sensorMode === 'gyroscope' || hasGyroSignal) && (
                  <button
                    type="button"
                    onClick={handleZeroGyroNorth}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>উত্তর (০°) সেট</span>
                  </button>
                )}
              </div>
            </div>

            {/* Interactive Magnetic North vs True North Calibration Drawer */}
            {(showCalibrationGuide || (calibrationRequired && sensorMode === 'gyroscope')) && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-white dark:bg-[#101916] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-stone-900 dark:text-stone-100">
                      ম্যাগনেটিক নর্থ বনাম ট্রু নর্থ ক্যালিব্রেশন (Magnetic vs True North)
                    </p>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                      আপনার অবস্থান ({city.nameBn}) অনুযায়ী চুম্বকীয় উত্তর ও ভৌগোলিক ট্রু নর্থের পার্থক্য{' '}
                      <strong className="tabular-nums text-stone-800 dark:text-stone-200">
                        {magneticDeclination >= 0 ? '+' : ''}
                        {toBengaliDigits(magneticDeclination.toFixed(2))}°
                      </strong>
                    </p>
                  </div>

                  <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-700 dark:text-stone-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={applyTrueNorthDeclination}
                      onChange={(e) => setApplyTrueNorthDeclination(e.target.checked)}
                      className="w-4 h-4 accent-emerald-700"
                    />
                    <span>অটো True North ডিক্লিনেশন</span>
                  </label>
                </div>

                {/* Quick 1-Tap True Direction Anchors + Mirror/180 Fix */}
                <div className="space-y-2 rounded-lg bg-stone-50 dark:bg-[#0B1210] border border-stone-200/80 dark:border-emerald-950/60 p-3">
                  <p className="text-[11px] font-semibold text-stone-700 dark:text-stone-200">
                    আপনার ফোনের মাথা এখন বাস্তবে যেদিকে আছে সেটি ট্যাপ করে ক্যালিব্রেট করুন:
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {[
                      {label: 'উত্তরমুখী (০°)', deg: 0},
                      {label: 'পূর্বমুখী (৯০°)', deg: 90},
                      {label: 'দক্ষিণমুখী (১৮০°)', deg: 180},
                      {label: 'পশ্চিমমুখী (২৭০°)', deg: 270},
                    ].map((anchor) => (
                      <button
                        key={anchor.deg}
                        type="button"
                        onClick={() => handleAnchorKnownDirection(anchor.deg)}
                        className="min-h-[34px] px-2.5 rounded-lg bg-white dark:bg-[#121C19] border border-stone-200 dark:border-emerald-900/70 hover:border-emerald-600 text-xs font-medium text-stone-800 dark:text-stone-200 transition-colors"
                      >
                        {anchor.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <label className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#121C19] border border-stone-200 dark:border-emerald-900/70 text-[11px] font-medium text-stone-700 dark:text-stone-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={invertSensorYaw}
                        onChange={(e) => setInvertSensorYaw(e.target.checked)}
                        className="w-3.5 h-3.5 accent-amber-600"
                      />
                      <span>পূর্ব ↔ পশ্চিম উল্টালে ঠিক করুন (Mirror Fix)</span>
                    </label>
                    <button
                      type="button"
                      onClick={handleFlip180}
                      className="min-h-[30px] px-2.5 rounded-lg bg-white dark:bg-[#121C19] border border-stone-200 dark:border-emerald-900/70 hover:border-amber-500 text-[11px] font-medium text-stone-700 dark:text-stone-200"
                    >
                      ১৮০° দিক উল্টান
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="rounded-lg bg-stone-50 dark:bg-[#0B1210] border border-stone-200/80 dark:border-emerald-950/60 p-2.5">
                    <p className="text-[11px] text-stone-500">ম্যাগনেটিক/কাঁচা সেন্সর</p>
                    <p className="font-bold text-stone-900 dark:text-stone-100 tabular-nums mt-0.5">
                      {toBengaliDigits(Math.round(rawMagneticHeading))}°
                    </p>
                  </div>
                  <div className="rounded-lg bg-stone-50 dark:bg-[#0B1210] border border-stone-200/80 dark:border-emerald-950/60 p-2.5">
                    <p className="text-[11px] text-stone-500">সমন্বয় (Declination + Offset)</p>
                    <p className="font-bold text-amber-700 dark:text-amber-300 tabular-nums mt-0.5">
                      {(applyTrueNorthDeclination ? magneticDeclination : 0) + northOffset >= 0
                        ? '+'
                        : ''}
                      {toBengaliDigits(
                        ((applyTrueNorthDeclination ? magneticDeclination : 0) + northOffset).toFixed(1)
                      )}
                      °
                    </p>
                  </div>
                  <div className="rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 p-2.5">
                    <p className="text-[11px] text-emerald-800 dark:text-emerald-300">ক্যালিব্রেটেড ট্রু নর্থ হেডিং</p>
                    <p className="font-bold text-emerald-900 dark:text-emerald-200 tabular-nums mt-0.5">
                      {toBengaliDigits(Math.round(deviceHeading))}° ({getCardinalNameBn(deviceHeading)})
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-stone-600 dark:text-stone-400">
                    <span>ম্যাগনেটিক ও ট্রু নর্থ অফসেট সমন্বয় (-১৮০° থেকে +১৮০°)</span>
                    <span className="tabular-nums font-semibold">
                      {northOffset > 0
                        ? `+${toBengaliDigits(northOffset)}°`
                        : `${toBengaliDigits(northOffset)}°`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    value={northOffset}
                    onChange={(e) => setNorthOffset(Number(e.target.value))}
                    className="w-full accent-amber-600"
                    aria-label="ম্যাগনেটিক ও ট্রু নর্থ ক্যালিব্রেশন অফসেট"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <p className="text-[11px] text-stone-500 dark:text-stone-400">
                    ফোনটি ∞ (৮-আকৃতিতে) ২-৩ বার ঘুরিয়ে সূর্য বা বাস্তব দিকের সাথে মিলিয়ে নিশ্চিত করুন।
                  </p>
                  <div className="flex items-center gap-2">
                    {isGyroCalibrated && (
                      <button
                        type="button"
                        onClick={() => {
                          setInvertSensorYaw(false);
                          handleResetCalibration();
                        }}
                        className="min-h-[34px] px-3 rounded-lg border border-stone-200 dark:border-emerald-900 text-xs font-medium text-stone-600 dark:text-stone-300"
                      >
                        রিসেট
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleConfirmCalibration}
                      className="min-h-[34px] px-3.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors"
                    >
                      ক্যালিব্রেশন সম্পন্ন
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {sensorMessage && viewMode === 'compass' && (
          <div className="mt-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 px-4 py-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
            {sensorMessage}
          </div>
        )}

        {viewMode === 'map' ? (
          <div className="pt-5 space-y-3">
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300">
              সবুজ রেখাটি আপনার অবস্থান ({city.nameBn}) থেকে সরাসরি পবিত্র কাবা শরীফের দিক নির্দেশ করছে। অবস্থান ঠিক করতে চাইলে "এলাকা খুঁজুন" বা ম্যাপে "পিন সেট করুন" চাপুন।
            </p>
            <QiblaMapSection
              city={city}
              qiblaBearing={qiblaBearing}
              distanceToKaabaKm={distanceToKaabaKm}
              hasMapsApiKey={hasMapsApiKey}
              mapsQuotaExceeded={mapsQuotaExceeded}
              onPickLocation={handlePickMapCoordinates}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pt-6">
            {/* Real-Time Animated Graphical Compass & Luminous Qibla Arrow */}
            <div className="lg:col-span-7 flex flex-col items-center justify-center">
              <p className="text-xs font-medium text-stone-500 dark:text-stone-400 mb-3 text-center">
                {sensorMode !== 'none' && sensorMode !== 'manual'
                  ? 'ফোনের ওপরের নীল নিশান বরাবর অ্যানিমেটেড সবুজ-স্বর্ণালী তীরটি মিলিয়ে নিন'
                  : 'নীল নিশান = আপনার মুখের দিক · অ্যানিমেটেড তীর = কিবলার দিক'}
              </p>

              <div
                className={`relative w-76 h-76 sm:w-88 sm:h-88 rounded-full flex items-center justify-center border-2 transition-colors duration-300 ${
                  isAligned
                    ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/45 shadow-[0_0_40px_rgba(16,185,129,0.28)]'
                    : 'border-stone-200 dark:border-emerald-900/70 bg-gradient-to-b from-stone-50 to-white dark:from-[#0F1815] dark:to-[#121C19]'
                }`}
              >
                {/* Alignment Pulse Halo */}
                {isAligned && (
                  <span className="pointer-events-none absolute inset-2 rounded-full border-2 border-emerald-400/50 animate-ping" />
                )}

                {/* Fixed Top Aiming Reticle */}
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center">
                  <div
                    className={`w-4 h-4 rotate-45 border-t-2 border-l-2 shadow-sm transition-colors ${
                      isAligned
                        ? 'border-emerald-700 bg-emerald-500'
                        : 'border-sky-700 bg-sky-500'
                    }`}
                  />
                  <div
                    className={`w-0.5 h-6 -mt-1 transition-colors ${
                      isAligned ? 'bg-emerald-500' : 'bg-sky-500/75'
                    }`}
                  />
                </div>

                {/* Real-time 60fps SVG Compass Dial + Animated Graphical Qibla Needle */}
                <svg viewBox="0 0 300 300" className="w-full h-full p-2">
                  <defs>
                    <linearGradient id="qiblaShaftGrad" x1="0%" y1="100%" x2="0%" y2="0%">
                      <stop offset="0%" stopColor="#065F46" />
                      <stop offset="60%" stopColor="#10B981" />
                      <stop offset="100%" stopColor="#F59E0B" />
                    </linearGradient>
                    <linearGradient id="qiblaHeadGrad" x1="0%" y1="100%" x2="0%" y2="0%">
                      <stop offset="0%" stopColor="#059669" />
                      <stop offset="100%" stopColor="#FBBF24" />
                    </linearGradient>
                    <filter id="needleGlow" x="-20%" y="-20%" width="140%" height="140%">
                      <feGaussianBlur stdDeviation="2.5" result="blur" />
                      <feComposite in="SourceGraphic" in2="blur" operator="over" />
                    </filter>
                  </defs>

                  {/* Rotating Outer Azimuth Ring */}
                  <g transform={`rotate(${animatedDialRot} 150 150)`}>
                    <circle
                      cx="150"
                      cy="150"
                      r="124"
                      fill="none"
                      stroke="currentColor"
                      className="text-stone-300 dark:text-emerald-900"
                      strokeWidth="1.8"
                    />
                    <circle
                      cx="150"
                      cy="150"
                      r="102"
                      fill="none"
                      stroke="currentColor"
                      className="text-stone-200/90 dark:text-emerald-950"
                      strokeDasharray="3 5"
                      strokeWidth="1"
                    />

                    {/* 5-degree graduation ticks */}
                    {Array.from({length: 72}, (_, i) => i * 5).map((deg) => (
                      <line
                        key={deg}
                        x1="150"
                        y1="26"
                        x2="150"
                        y2={
                          deg % 90 === 0
                            ? '40'
                            : deg % 30 === 0
                              ? '36'
                              : deg % 15 === 0
                                ? '33'
                                : '30'
                        }
                        stroke="currentColor"
                        className={
                          deg === 0
                            ? 'text-rose-500'
                            : deg % 90 === 0
                              ? 'text-stone-600 dark:text-stone-300'
                              : 'text-stone-300 dark:text-stone-700'
                        }
                        strokeWidth={deg % 90 === 0 ? '2.5' : deg % 30 === 0 ? '1.5' : '0.9'}
                        transform={`rotate(${deg} 150 150)`}
                      />
                    ))}

                    <text
                      x="150"
                      y="17"
                      textAnchor="middle"
                      className="fill-rose-600 dark:fill-rose-400 text-[11px] font-bold"
                    >
                      উত্তর (N)
                    </text>
                    <text
                      x="283"
                      y="154"
                      textAnchor="middle"
                      className="fill-stone-600 dark:fill-stone-300 text-[11px] font-semibold"
                    >
                      পূর্ব
                    </text>
                    <text
                      x="150"
                      y="293"
                      textAnchor="middle"
                      className="fill-stone-600 dark:fill-stone-300 text-[11px] font-semibold"
                    >
                      দক্ষিণ
                    </text>
                    <text
                      x="17"
                      y="154"
                      textAnchor="middle"
                      className="fill-stone-600 dark:fill-stone-300 text-[11px] font-semibold"
                    >
                      পশ্চিম
                    </text>

                    {/* Live Sun Azimuth Marker */}
                    {isSunVisible && (
                      <g transform={`rotate(${solarPos.azimuth} 150 150)`}>
                        <circle cx="150" cy="46" r="8" fill="#F59E0B" opacity="0.22" />
                        <circle
                          cx="150"
                          cy="46"
                          r="4.5"
                          fill="#F59E0B"
                          stroke="#FFFFFF"
                          strokeWidth="1.2"
                        />
                      </g>
                    )}
                  </g>

                  {/* Real-Time Animated Graphical Qibla Arrow / Needle */}
                  <g
                    transform={`rotate(${animatedQiblaScreenAngle} 150 150)`}
                    filter={isAligned ? 'url(#needleGlow)' : undefined}
                  >
                    {/* Tail Counterweight */}
                    <polygon
                      points="150,150 144,205 150,196 156,205"
                      fill="#94A3B8"
                      opacity="0.7"
                    />
                    {/* Luminous Gradient Shaft */}
                    <polygon
                      points="146,150 147,62 153,62 154,150"
                      fill="url(#qiblaShaftGrad)"
                    />
                    {/* Animated Pulse Chevrons moving toward Kaaba */}
                    <path
                      d="M145 122 L150 115 L155 122"
                      fill="none"
                      stroke="#FEF3C7"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="animate-pulse"
                    />
                    <path
                      d="M145 102 L150 95 L155 102"
                      fill="none"
                      stroke="#FDE68A"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="animate-pulse"
                    />
                    {/* Aerodynamic Arrowhead */}
                    <polygon
                      points="150,36 137,68 150,60 163,68"
                      fill="url(#qiblaHeadGrad)"
                      stroke="#064E3B"
                      strokeWidth="1"
                    />
                    {/* Kaaba Emblem on Needle */}
                    <rect
                      x="140"
                      y="72"
                      width="20"
                      height="20"
                      rx="3"
                      fill="#1C1917"
                      stroke="#F59E0B"
                      strokeWidth="1.8"
                    />
                    <line x1="140" y1="78" x2="160" y2="78" stroke="#FBBF24" strokeWidth="2" />
                  </g>

                  {/* Center Spirit-Level Hub */}
                  <circle
                    cx="150"
                    cy="150"
                    r="21"
                    fill="currentColor"
                    className="text-white dark:text-[#121C19]"
                    stroke="#0D6E4F"
                    strokeWidth="2"
                  />
                  <circle
                    cx="150"
                    cy="150"
                    r="11"
                    fill="none"
                    stroke="#10B981"
                    strokeOpacity="0.35"
                    strokeWidth="1"
                  />
                  <circle
                    cx={150 + tiltBubble.x}
                    cy={150 + tiltBubble.y}
                    r="5"
                    fill={
                      Math.hypot(tiltBubble.x, tiltBubble.y) < 5 ? '#10B981' : '#F59E0B'
                    }
                  />
                </svg>
              </div>

              <div className="mt-4 text-center space-y-1.5">
                {isAligned ? (
                  <div className="inline-flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold text-sm">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>আপনি সঠিক কিবলামুখী অবস্থানে আছেন</span>
                  </div>
                ) : (
                  <p className="text-sm text-stone-700 dark:text-stone-200">
                    কাবা শরীফ বরাবর ঘুরতে হলে{' '}
                    <strong className="tabular-nums">{toBengaliDigits(Math.round(shortestDiff))}°</strong>{' '}
                    {relativeAngle <= 180 ? 'ডানদিকে' : 'বামদিকে'} ঘুরুন
                  </p>
                )}

                {isSunVisible && (
                  <p className="text-xs text-amber-700 dark:text-amber-300 flex items-center justify-center gap-1.5">
                    <Sun className="w-3.5 h-3.5" />
                    <span>
                      এই মুহূর্তে সূর্য {toBengaliDigits(Math.round(solarPos.azimuth))}° (
                      {getCardinalNameBn(solarPos.azimuth)}) দিকে · কাবা সূর্য থেকে{' '}
                      {toBengaliDigits(Math.round(sunToQiblaShortest))}°{' '}
                      {sunToQiblaAngle <= 180 ? 'ডানদিকে' : 'বামদিকে'}
                    </span>
                  </p>
                )}
              </div>
            </div>

            {/* Metrics & Calibration Panel */}
            <div className="lg:col-span-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-stone-200/80 dark:border-emerald-950/70 bg-stone-50/70 dark:bg-[#0F1815] p-4">
                  <p className="text-xs text-stone-500 dark:text-stone-400">কিবলার কৌণিক দিক</p>
                  <p className="text-2xl font-bold text-stone-900 dark:text-stone-100 tabular-nums mt-1">
                    {toBengaliDigits(qiblaBearing.toFixed(1))}°
                  </p>
                  <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1">
                    {getCardinalNameBn(qiblaBearing)}
                  </p>
                </div>
                <div className="rounded-xl border border-stone-200/80 dark:border-emerald-950/70 bg-stone-50/70 dark:bg-[#0F1815] p-4">
                  <p className="text-xs text-stone-500 dark:text-stone-400">আপনার বর্তমান মুখ</p>
                  <p className="text-2xl font-bold text-stone-900 dark:text-stone-100 tabular-nums mt-1">
                    {toBengaliDigits(Math.round(deviceHeading))}°
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                    {getCardinalNameBn(deviceHeading)}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-stone-200/80 dark:border-emerald-950/70 bg-stone-50/70 dark:bg-[#0F1815] p-4 space-y-3">
                <div className="flex items-center justify-between text-xs font-medium text-stone-700 dark:text-stone-300">
                  <span className="flex items-center gap-1.5">
                    <Navigation className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                    <span>হস্তচালিত দিক নির্বাচন</span>
                  </span>
                  <span className="tabular-nums">{toBengaliDigits(Math.round(deviceHeading))}°</span>
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    {label: 'উত্তর (০°)', deg: 0},
                    {label: 'উ-পূ (৪৫°)', deg: 45},
                    {label: 'পূর্ব (৯০°)', deg: 90},
                    {label: 'দ-পূ (১৩৫°)', deg: 135},
                    {label: 'দক্ষিণ (১৮০°)', deg: 180},
                    {label: 'দ-প (২২৫°)', deg: 225},
                    {label: 'পশ্চিম (২৭০°)', deg: 270},
                    {label: 'উ-প (৩১৫°)', deg: 315},
                  ].map((preset) => (
                    <button
                      key={preset.deg}
                      type="button"
                      onClick={() => handleManualHeadingChange(preset.deg)}
                      className={`min-h-[34px] rounded-lg text-[11px] font-medium border transition-colors ${
                        Math.round(deviceHeading) === preset.deg
                          ? 'bg-emerald-700 border-emerald-700 text-white'
                          : 'bg-white dark:bg-[#121C19] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <input
                  type="range"
                  min={0}
                  max={359}
                  value={Math.round(deviceHeading)}
                  onChange={(e) => handleManualHeadingChange(Number(e.target.value))}
                  className="w-full accent-emerald-700"
                  aria-label="কম্পাসের দিক পরিবর্তন করুন"
                />

                {(sensorMode === 'sensor-3d' ||
                  sensorMode === 'ios-compass' ||
                  sensorMode === 'absolute' ||
                  sensorMode === 'gyroscope') && (
                  <div className="pt-2 border-t border-stone-200/70 dark:border-emerald-950/60 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-stone-600 dark:text-stone-400">
                      <span>সূক্ষ্ম ক্যালিব্রেশন অফসেট (True North)</span>
                      <span className="tabular-nums">
                        {northOffset > 0
                          ? `+${toBengaliDigits(northOffset)}°`
                          : `${toBengaliDigits(northOffset)}°`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      value={northOffset}
                      onChange={(e) => setNorthOffset(Number(e.target.value))}
                      className="w-full accent-amber-600"
                      aria-label="উত্তর দিকের ক্যালিব্রেশন অফসেট"
                    />
                  </div>
                )}

                <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
                  কেন্দ্রের সবুজ বুদবুদটি মাঝখানে রেখে ফোন সমতল ধরুন। চুম্বকীয় হস্তক্ষেপ থাকলে <strong>"সূর্যের সাথে মিলান"</strong> ব্যবহার করুন অথবা <strong>"এলাকা খুঁজুন"</strong> থেকে আপনার সঠিক এলাকা সেট করুন।
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
