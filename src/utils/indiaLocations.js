/** Major Indian cities & areas for geocoding job locations (lat/lng). */
export const INDIA_CITIES = [
  { name: 'Mumbai', state: 'Maharashtra', lat: 19.076, lng: 72.8777, aliases: ['bombay', 'andheri', 'bandra', 'dadar', 'bandra west'] },
  { name: 'Delhi', state: 'Delhi NCR', lat: 28.7041, lng: 77.1025, aliases: ['new delhi', 'ncr', 'connaught', 'karol bagh'] },
  { name: 'Bengaluru', state: 'Karnataka', lat: 12.9716, lng: 77.5946, aliases: ['bangalore', 'koramangala', 'indiranagar', 'whitefield'] },
  { name: 'Hyderabad', state: 'Telangana', lat: 17.385, lng: 78.4867, aliases: ['hitech city', 'gachibowli', 'secunderabad'] },
  { name: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2707, aliases: ['madras', 't nagar', 'anna nagar'] },
  { name: 'Kolkata', state: 'West Bengal', lat: 22.5726, lng: 88.3639, aliases: ['calcutta', 'salt lake', 'park street'] },
  { name: 'Pune', state: 'Maharashtra', lat: 18.5204, lng: 73.8567, aliases: ['hinjewadi', 'kothrud', 'viman nagar'] },
  { name: 'Ahmedabad', state: 'Gujarat', lat: 23.0225, lng: 72.5714, aliases: ['satellite'] },
  { name: 'Jaipur', state: 'Rajasthan', lat: 26.9124, lng: 75.7873, aliases: ['pink city', 'malviya nagar'] },
  { name: 'Lucknow', state: 'Uttar Pradesh', lat: 26.8467, lng: 80.9462, aliases: ['gomti nagar', 'hazratganj'] },
  { name: 'Chandigarh', state: 'Chandigarh', lat: 30.7333, lng: 76.7794, aliases: ['sector 17', 'sector 22'] },
  { name: 'Kochi', state: 'Kerala', lat: 9.9312, lng: 76.2673, aliases: ['cochin', 'ernakulam'] },
  { name: 'Indore', state: 'Madhya Pradesh', lat: 22.7196, lng: 75.8577, aliases: ['vijay nagar'] },
  { name: 'Bhopal', state: 'Madhya Pradesh', lat: 23.2599, lng: 77.4126, aliases: [] },
  { name: 'Visakhapatnam', state: 'Andhra Pradesh', lat: 17.6868, lng: 83.2185, aliases: ['vizag'] },
  { name: 'Surat', state: 'Gujarat', lat: 21.1702, lng: 72.8311, aliases: [] },
  { name: 'Nagpur', state: 'Maharashtra', lat: 21.1458, lng: 79.0882, aliases: [] },
  { name: 'Patna', state: 'Bihar', lat: 25.5941, lng: 85.1376, aliases: [] },
  { name: 'Thiruvananthapuram', state: 'Kerala', lat: 8.5241, lng: 76.9366, aliases: ['trivandrum'] },
  { name: 'Coimbatore', state: 'Tamil Nadu', lat: 11.0168, lng: 76.9558, aliases: [] },
  { name: 'Guwahati', state: 'Assam', lat: 26.1445, lng: 91.7362, aliases: [] },
  { name: 'Noida', state: 'Uttar Pradesh', lat: 28.5355, lng: 77.391, aliases: ['greater noida'] },
  { name: 'Gurugram', state: 'Haryana', lat: 28.4595, lng: 77.0266, aliases: ['gurgaon'] },
  { name: 'Faridabad', state: 'Haryana', lat: 28.4089, lng: 77.3178, aliases: [] },
  { name: 'Mysuru', state: 'Karnataka', lat: 12.2958, lng: 76.6394, aliases: ['mysore'] },
];

export const INDIA_CENTER = { lat: 20.5937, lng: 78.9629, zoom: 5 };
export const NEARBY_RADIUS_KM = 3;

const INDIA_BOUNDS = { latMin: 6.5, latMax: 37.5, lngMin: 68, lngMax: 97.5 };

export function isCoordInIndia(lat, lng) {
  if (lat == null || lng == null || Number.isNaN(Number(lat)) || Number.isNaN(Number(lng))) {
    return false;
  }
  const la = Number(lat);
  const ln = Number(lng);
  return la >= INDIA_BOUNDS.latMin && la <= INDIA_BOUNDS.latMax && ln >= INDIA_BOUNDS.lngMin && ln <= INDIA_BOUNDS.lngMax;
}

function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

/** Deterministic offset within ~2 km of city center based on area/locality text */
function areaOffsetWithinCity(areaText) {
  if (!areaText || !areaText.trim()) {
    return { lat: 0, lng: 0 };
  }
  const hash = hashString(areaText.toLowerCase().trim());
  const angle = (hash % 360) * (Math.PI / 180);
  const radius = 0.003 + (hash % 7) * 0.0015;
  return {
    lat: Math.cos(angle) * radius,
    lng: Math.sin(angle) * radius,
  };
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function partMatchesCityPart(part, name) {
  const p = part.toLowerCase().trim();
  const n = name.toLowerCase().trim();
  if (!p || !n) return false;
  if (p === n) return true;
  if (p.length >= 3 && n.length >= 3) {
    const re = new RegExp(`\\b${escapeRegex(n)}\\b`, 'i');
    return re.test(p);
  }
  return false;
}

export function findCityByName(cityName) {
  if (!cityName) return null;
  const normalized = cityName.toLowerCase().trim();

  const exact =
    INDIA_CITIES.find((c) => c.name.toLowerCase() === normalized) ||
    INDIA_CITIES.find((c) => (c.aliases || []).some((a) => a.toLowerCase() === normalized));
  if (exact) return exact;

  const sorted = [...INDIA_CITIES].sort((a, b) => b.name.length - a.name.length);
  for (const city of sorted) {
    const names = [city.name, ...(city.aliases || [])];
    if (names.some((n) => partMatchesCityPart(normalized, n))) {
      return city;
    }
  }

  return null;
}

function matchCityFromText(text) {
  if (!text) return null;
  const parts = text
    .toLowerCase()
    .split(/[,|/]+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const sortedCities = [...INDIA_CITIES].sort((a, b) => b.name.length - a.name.length);

  for (const part of [...parts].reverse()) {
    for (const city of sortedCities) {
      const names = [city.name, ...(city.aliases || [])];
      if (names.some((n) => partMatchesCityPart(part, n))) {
        return city;
      }
    }
  }

  for (const part of parts) {
    for (const city of sortedCities) {
      const names = [city.name, ...(city.aliases || [])];
      if (names.some((n) => partMatchesCityPart(part, n))) {
        return city;
      }
    }
  }

  return null;
}

/**
 * Resolve a free-text location (and optional city) to coordinates in India.
 */
export function geocodeIndiaLocation(locationText, cityName = '') {
  const explicitCity = findCityByName(cityName);
  if (explicitCity) {
    const areaPart =
      locationText && typeof locationText === 'string'
        ? locationText
            .split(/[,|/]+/)
            .map((p) => p.trim())
            .find((p) => !partMatchesCityPart(p, explicitCity.name) && !(explicitCity.aliases || []).some((a) => partMatchesCityPart(p, a))) || ''
        : '';
    const offset = areaOffsetWithinCity(areaPart || locationText || cityName);
    return {
      lat: explicitCity.lat + offset.lat,
      lng: explicitCity.lng + offset.lng,
      city: explicitCity.name,
      state: explicitCity.state,
      matched: true,
    };
  }

  if (!locationText || typeof locationText !== 'string') {
    return { ...INDIA_CENTER, city: 'India', matched: false };
  }

  const matched = matchCityFromText(locationText);
  if (matched) {
    const parts = locationText
      .split(/[,|/]+/)
      .map((p) => p.trim())
      .filter(Boolean);
    const areaPart =
      parts.find(
        (p) =>
          !partMatchesCityPart(p, matched.name) &&
          !(matched.aliases || []).some((a) => partMatchesCityPart(p, a))
      ) || parts[0] || '';
    const offset = areaOffsetWithinCity(areaPart);
    return {
      lat: matched.lat + offset.lat,
      lng: matched.lng + offset.lng,
      city: matched.name,
      state: matched.state,
      matched: true,
    };
  }

  const normalized = locationText.toLowerCase().trim();
  let hash = 0;
  for (let i = 0; i < normalized.length; i++) {
    hash = (hash << 5) - hash + normalized.charCodeAt(i);
    hash |= 0;
  }
  const lat = INDIA_CENTER.lat + ((hash % 1000) / 1000 - 0.5) * 8;
  const lng = INDIA_CENTER.lng + (((hash >> 10) % 1000) / 1000 - 0.5) * 10;

  return { lat, lng, city: locationText, state: 'India', matched: false };
}

/** Haversine distance in km */
export function getDistanceKm(a, b) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) ** 2 + Math.sin(dLng / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

/**
 * Resolve coordinates for a job from city + location text.
 * Matched city geocoding wins over stale stored coords (e.g. old hash fallbacks).
 */
export function resolveJobCoordinates(job) {
  const location = job.location || '';
  const city = job.city || '';
  const geo = geocodeIndiaLocation(location, city);

  const storedLat = job.latitude != null ? Number(job.latitude) : null;
  const storedLng = job.longitude != null ? Number(job.longitude) : null;
  const hasStored = isCoordInIndia(storedLat, storedLng);

  if (geo.matched) {
    return {
      lat: geo.lat,
      lng: geo.lng,
      city: geo.city,
      state: geo.state,
      matched: true,
    };
  }

  if (hasStored) {
    return {
      lat: storedLat,
      lng: storedLng,
      city: city || geo.city,
      state: geo.state,
      matched: false,
    };
  }

  return {
    lat: geo.lat,
    lng: geo.lng,
    city: geo.city,
    state: geo.state,
    matched: geo.matched,
  };
}

/** Persist coordinates when missing, invalid, or corrected by geocoding */
export async function syncJobCoordinates(job) {
  const resolved = resolveJobCoordinates(job);
  const lat = Number(resolved.lat);
  const lng = Number(resolved.lng);
  const storedLat = job.latitude != null ? Number(job.latitude) : null;
  const storedLng = job.longitude != null ? Number(job.longitude) : null;
  const storedDriftKm =
    isCoordInIndia(storedLat, storedLng) && resolved.matched
      ? getDistanceKm({ lat: storedLat, lng: storedLng }, { lat, lng })
      : null;

  const needsSave =
    job.latitude == null ||
    job.longitude == null ||
    !isCoordInIndia(job.latitude, job.longitude) ||
    Math.abs(storedLat - lat) > 0.0001 ||
    Math.abs(storedLng - lng) > 0.0001 ||
    (resolved.matched && storedDriftKm != null && storedDriftKm > 1);

  if (needsSave) {
    job.latitude = lat;
    job.longitude = lng;
    if (!job.city && resolved.city) job.city = resolved.city;
    await job.save();
  }

  return { lat, lng };
}

/** Tiny spread only when multiple jobs share the same point (~30 m per duplicate) */
export function spreadDuplicateCoordinate(lat, lng, index) {
  if (index <= 0) return { lat, lng };
  const spread = index * 0.00025;
  const angle = index * 1.1;
  return {
    lat: lat + Math.cos(angle) * spread,
    lng: lng + Math.sin(angle) * spread,
  };
}

/** Sort jobs nearest-first by distance from seeker to geocoded gig location. */
export function sortJobsByDistance(jobs, userLat, userLng) {
  const hasUser =
    userLat != null &&
    userLng != null &&
    !Number.isNaN(Number(userLat)) &&
    !Number.isNaN(Number(userLng));

  if (!hasUser) {
    return jobs.map((j) => ({ ...j, distanceKm: j.distanceKm ?? -1 }));
  }

  const seeker = { lat: Number(userLat), lng: Number(userLng) };

  return jobs
    .map((job) => {
      const jobLat = job.latitude != null ? Number(job.latitude) : null;
      const jobLng = job.longitude != null ? Number(job.longitude) : null;
      const hasJobCoords =
        jobLat != null &&
        jobLng != null &&
        !Number.isNaN(jobLat) &&
        !Number.isNaN(jobLng) &&
        isCoordInIndia(jobLat, jobLng);

      const distanceKm = hasJobCoords
        ? getDistanceKm(seeker, { lat: jobLat, lng: jobLng })
        : Number.POSITIVE_INFINITY;

      return { ...job, distanceKm };
    })
    .sort((a, b) => {
      const aOk = Number.isFinite(a.distanceKm);
      const bOk = Number.isFinite(b.distanceKm);
      if (aOk && bOk) return a.distanceKm - b.distanceKm;
      if (aOk) return -1;
      if (bOk) return 1;
      return 0;
    });
}

export function applyCoordinatesToJobData(data) {
  const fullLocation =
    data.location ||
    (data.area && data.city ? `${data.area}, ${data.city}` : data.city || data.area || '');

  if (!fullLocation && !data.city) return data;

  const geo = geocodeIndiaLocation(fullLocation, data.city || '');

  return {
    ...data,
    location: fullLocation || data.city,
    city: data.city || geo.city,
    latitude: geo.lat,
    longitude: geo.lng,
  };
}
