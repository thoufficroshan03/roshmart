export const LOCATION_STORAGE_KEY = 'roshmart_selected_location_v1';

export const POPULAR_LOCATIONS = [
  { label: 'T. Nagar, Chennai', area: 'T. Nagar', city: 'Chennai', pincode: '600017' },
  { label: 'Adyar, Chennai', area: 'Adyar', city: 'Chennai', pincode: '600020' },
  { label: 'Velachery, Chennai', area: 'Velachery', city: 'Chennai', pincode: '600042' },
  { label: 'Anna Nagar, Chennai', area: 'Anna Nagar', city: 'Chennai', pincode: '600040' },
  { label: 'Nungambakkam, Chennai', area: 'Nungambakkam', city: 'Chennai', pincode: '600034' },
  { label: 'OMR, Chennai', area: 'OMR', city: 'Chennai', pincode: '600097' },
  { label: 'Mylapore, Chennai', area: 'Mylapore', city: 'Chennai', pincode: '600004' },
  { label: 'Mount Road, Chennai', area: 'Mount Road', city: 'Chennai', pincode: '600002' },
  { label: 'Besant Nagar, Chennai', area: 'Besant Nagar', city: 'Chennai', pincode: '600090' },
  { label: 'Erode, Tamil Nadu', area: 'Erode', city: 'Erode', pincode: '638001' },
  { label: 'Coimbatore, Tamil Nadu', area: 'Coimbatore', city: 'Coimbatore', pincode: '641001' },
  { label: 'Madurai, Tamil Nadu', area: 'Madurai', city: 'Madurai', pincode: '625001' },
];

export function loadSavedLocation() {
  try {
    const parsed = JSON.parse(localStorage.getItem(LOCATION_STORAGE_KEY));
    if (parsed && typeof parsed.label === 'string' && parsed.label.trim()) {
      return parsed;
    }
  } catch {
    // ignore corrupt storage
  }
  return null;
}

export function saveLocation(loc) {
  try {
    if (loc && loc.label) {
      localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(loc));
    } else {
      localStorage.removeItem(LOCATION_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function getLocationShortLabel(loc) {
  if (!loc) return 'Select location';
  return loc.area || loc.city || loc.label;
}

/**
 * Uses browser Geolocation + OpenStreetMap Nominatim reverse geocoding.
 * Falls back cleanly to lat/lng coordinates if reverse geocoding is unreachable.
 */
export function detectCurrentLocation() {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Location access is not supported in this browser.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        const coordText = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 7000);
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`,
            { signal: controller.signal, headers: { Accept: 'application/json' } }
          );
          clearTimeout(timer);
          if (!res.ok) throw new Error('Reverse geocode failed');
          const data = await res.json();
          const addr = data?.address || {};
          const area =
            addr.suburb ||
            addr.neighbourhood ||
            addr.quarter ||
            addr.road ||
            addr.town ||
            addr.village ||
            addr.city_district ||
            '';
          const city =
            addr.city ||
            addr.town ||
            addr.state_district ||
            addr.county ||
            addr.state ||
            '';
          const pincode = (addr.postcode || '').replace(/\D/g, '').slice(0, 6);
          const fullAddress =
            data?.display_name ||
            [area, city, pincode].filter(Boolean).join(', ') ||
            `Current Location (${coordText})`;
          const label = [area, city].filter(Boolean).join(', ') || fullAddress;

          resolve({
            label,
            area: area || city || 'Current Location',
            city: city || '',
            pincode,
            fullAddress,
            lat: latitude,
            lng: longitude,
            isCurrent: true,
          });
        } catch {
          resolve({
            label: `Current Location (${coordText})`,
            area: 'Current Location',
            city: '',
            pincode: '',
            fullAddress: `Current GPS Location (${coordText})`,
            lat: latitude,
            lng: longitude,
            isCurrent: true,
          });
        }
      },
      (err) => {
        if (err.code === 1) {
          reject(new Error('Location permission denied. Please allow location access in your browser.'));
        } else if (err.code === 2) {
          reject(new Error('Could not detect your location. Please pick an area manually.'));
        } else {
          reject(new Error('Location request timed out. Please try again or enter your area.'));
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 120000 }
    );
  });
}

/**
 * Matches a restaurant's location text against the user's selected location.
 * Returns { score, badge, isNearby } so matching nearby shops appear first.
 */
export function matchNearbyRestaurant(restaurantLocation, selectedLocation) {
  if (!selectedLocation) {
    return { score: 0, badge: '', isNearby: false };
  }
  const restText = (restaurantLocation || '').toLowerCase();
  const area = (selectedLocation.area || '').toLowerCase().trim();
  const city = (selectedLocation.city || '').toLowerCase().trim();
  const label = (selectedLocation.label || '').toLowerCase().trim();

  if (area && area !== 'current location' && restText.includes(area)) {
    return { score: 3, badge: 'Nearby • Same Area', isNearby: true };
  }
  if (label && restText && (restText.includes(label) || label.includes(restText.split(',')[0].trim()))) {
    return { score: 3, badge: 'Nearby • Same Area', isNearby: true };
  }
  if (city && restText.includes(city)) {
    return { score: 2, badge: `Nearby • ${selectedLocation.city}`, isNearby: true };
  }
  return { score: 0, badge: '', isNearby: false };
}
