export interface SolarPosition {
  azimuth: number; // 0 = North, 90 = East, 180 = South, 270 = West
  altitudeDeg: number; // > 0 means above horizon
}

export function getScreenOrientationAngle(): number {
  if (typeof window === 'undefined') return 0;
  if (window.screen?.orientation && typeof window.screen.orientation.angle === 'number') {
    return window.screen.orientation.angle;
  }
  const legacyOrientation = (window as unknown as {orientation?: number}).orientation;
  return typeof legacyOrientation === 'number' ? legacyOrientation : 0;
}

/**
 * Computes true tilt-compensated compass heading (0° = North, 90° = East)
 * from a 3D Earth-to-Device quaternion [x, y, z, w] (W3C AbsoluteOrientationSensor
 * with referenceFrame: 'screen').
 */
export function headingFromQuaternion(x: number, y: number, z: number, w: number): number {
  // Screen top-edge vector (+Y_device) mapped into Earth (East, North, Up)
  const yEast = 2 * (x * y - w * z);
  const yNorth = 1 - 2 * (x * x + z * z);

  // Back-of-device camera vector (-Z_device) mapped into Earth (East, North, Up)
  const camEast = -2 * (x * z + w * y);
  const camNorth = -2 * (y * z - w * x);

  // Up component of screen normal (+Z_device)
  const zUp = 1 - 2 * (x * x + y * y);

  // Use top edge (+Y) for normal flat/tilted holding (up to ~77°), smoothly blending to back camera (-Z) when held upright
  const weightCam = zUp < 0 ? 1 : Math.max(0, Math.min(1, (0.22 - zUp) / 0.14));
  const east = yEast * (1 - weightCam) + camEast * weightCam;
  const north = yNorth * (1 - weightCam) + camNorth * weightCam;

  return ((Math.atan2(east, north) * 180) / Math.PI + 360) % 360;
}

/**
 * Converts W3C DeviceOrientation Z-X'-Y'' Euler angles (in degrees) plus current
 * screen orientation angle into a screen-adjusted 3D quaternion and extracts heading.
 */
export function headingFromEuler3D(
  alphaDeg: number,
  betaDeg: number | null,
  gammaDeg: number | null,
  screenAngleDeg: number
): number {
  if (
    typeof betaDeg !== 'number' ||
    Number.isNaN(betaDeg) ||
    typeof gammaDeg !== 'number' ||
    Number.isNaN(gammaDeg)
  ) {
    return (((360 - alphaDeg + screenAngleDeg) % 360) + 360) % 360;
  }

  const d2r = Math.PI / 180;
  const a = (alphaDeg * d2r) / 2;
  const b = (betaDeg * d2r) / 2;
  const g = (gammaDeg * d2r) / 2;

  const cZ = Math.cos(a);
  const sZ = Math.sin(a);
  const cX = Math.cos(b);
  const sX = Math.sin(b);
  const cY = Math.cos(g);
  const sY = Math.sin(g);

  // q_earth_device = Rz(alpha) * Rx(beta) * Ry(gamma)
  const qx = sX * cY * cZ - cX * sY * sZ;
  const qy = cX * sY * cZ + sX * cY * sZ;
  const qz = cX * cY * sZ + sX * sY * cZ;
  const qw = cX * cY * cZ - sX * sY * sZ;

  // Apply screen orientation rotation around device Z: q_screen = [0, 0, sin(-s/2), cos(-s/2)]
  const sRad = (-screenAngleDeg * d2r) / 2;
  const sz = Math.sin(sRad);
  const sw = Math.cos(sRad);

  // q_total = q_earth_device * q_screen
  const tx = qw * 0 + qx * sw + qy * sz - qz * 0;
  const ty = qw * 0 - qx * sz + qy * sw + qz * 0;
  const tz = qw * sz + qx * 0 - qy * 0 + qz * sw;
  const tw = qw * sw - qx * 0 - qy * 0 - qz * sz;

  return headingFromQuaternion(tx, ty, tz, tw);
}

/**
 * Estimates geomagnetic declination (Magnetic North -> True North offset in degrees)
 * using the tilted geomagnetic dipole model (~±2° accuracy globally; ~ -0.5° in Bangladesh).
 */
export function estimateMagneticDeclination(latDeg: number, lngDeg: number): number {
  const rad = Math.PI / 180;
  // Geomagnetic North Pole coordinates (~80.8°N, 72.8°W)
  const poleLat = 80.8 * rad;
  const poleLng = -72.8 * rad;
  const lat = latDeg * rad;
  const dLng = poleLng - lngDeg * rad;

  const declRad = Math.atan2(
    Math.cos(poleLat) * Math.sin(dLng),
    Math.cos(lat) * Math.sin(poleLat) - Math.sin(lat) * Math.cos(poleLat) * Math.cos(dLng)
  );
  return (declRad * 180) / Math.PI;
}

/**
 * Computes current Sun Azimuth (0°=North, 90°=East, 180°=South, 270°=West)
 * and Solar Altitude angle for visual daytime Qibla verification.
 */
export function getSolarPosition(date: Date, latDeg: number, lngDeg: number): SolarPosition {
  const rad = Math.PI / 180;
  const dayMs = 86400000;
  const J1970 = 2440588;
  const J2000 = 2451545;
  const julian = date.valueOf() / dayMs - 0.5 + J1970;
  const d = julian - J2000;

  const M = rad * (357.5291 + 0.98560028 * d);
  const C = rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
  const P = rad * 102.9372;
  const L = M + C + P + Math.PI;

  const e = rad * 23.4397;
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const ra = Math.atan2(Math.sin(L) * Math.cos(e), Math.cos(L));

  const lw = rad * -lngDeg;
  const sidereal = rad * (280.16 + 360.9856235 * d) - lw;
  const H = sidereal - ra;
  const phi = rad * latDeg;

  const altitude = Math.asin(
    Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H)
  );
  const azSouth = Math.atan2(
    Math.sin(H),
    Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)
  );
  const azimuth = ((azSouth * 180) / Math.PI + 180 + 360) % 360;

  return {
    azimuth,
    altitudeDeg: (altitude * 180) / Math.PI,
  };
}

/**
 * Generates Great-Circle geodesic intermediate points between two coordinates
 * for rendering an accurate curved Qibla ray on web maps.
 */
export function buildGeodesicPoints(
  lat1Deg: number,
  lng1Deg: number,
  lat2Deg: number,
  lng2Deg: number,
  segments = 48
): [number, number][] {
  const rad = Math.PI / 180;
  const lat1 = lat1Deg * rad;
  const lng1 = lng1Deg * rad;
  const lat2 = lat2Deg * rad;
  const lng2 = lng2Deg * rad;

  const cosD =
    Math.sin(lat1) * Math.sin(lat2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.cos(lng2 - lng1);
  const d = Math.acos(Math.max(-1, Math.min(1, cosD)));

  if (d < 1e-6) {
    return [
      [lat1Deg, lng1Deg],
      [lat2Deg, lng2Deg],
    ];
  }

  const points: [number, number][] = [];
  const sinD = Math.sin(d);
  for (let i = 0; i <= segments; i++) {
    const f = i / segments;
    const A = Math.sin((1 - f) * d) / sinD;
    const B = Math.sin(f * d) / sinD;
    const x = A * Math.cos(lat1) * Math.cos(lng1) + B * Math.cos(lat2) * Math.cos(lng2);
    const y = A * Math.cos(lat1) * Math.sin(lng1) + B * Math.cos(lat2) * Math.sin(lng2);
    const z = A * Math.sin(lat1) + B * Math.sin(lat2);
    const lat = Math.atan2(z, Math.sqrt(x * x + y * y)) / rad;
    const lng = Math.atan2(y, x) / rad;
    points.push([lat, lng]);
  }
  return points;
}
