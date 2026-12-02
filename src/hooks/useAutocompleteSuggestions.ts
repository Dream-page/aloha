import { useEffect, useState } from 'react';

export interface FreePlaceSuggestion {
  id: string;
  title: string;
  address: string;
  lat: number;
  lng: number;
}

export interface ParsedMapLinkResult {
  title?: string;
  lat: number;
  lng: number;
}

/**
 * Extracts latitude/longitude (and optional place name) from:
 * - Google Maps URLs containing @lat,lng or !3dlat!4dlng or ?q=lat,lng / ?ll=lat,lng
 * - Raw "lat, lng" coordinate strings
 */
export function parseMapUrlOrCoords(raw: string): ParsedMapLinkResult | null {
  const input = raw.trim();
  if (!input) return null;

  const isValidHawaiiOrWorld = (lat: number, lng: number) =>
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180;

  let extractedTitle: string | undefined;
  const placeMatch = input.match(/\/maps\/place\/([^/@?#]+)/);
  if (placeMatch?.[1]) {
    try {
      extractedTitle = decodeURIComponent(placeMatch[1].replace(/\+/g, ' ')).trim();
    } catch {
      extractedTitle = placeMatch[1].replace(/\+/g, ' ').trim();
    }
  }

  // !3dLAT!4dLNG (most accurate pin coords in Google Maps URLs)
  const bangMatch = input.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if (bangMatch) {
    const lat = Number(bangMatch[1]);
    const lng = Number(bangMatch[2]);
    if (isValidHawaiiOrWorld(lat, lng)) {
      return { title: extractedTitle, lat, lng };
    }
  }

  // @LAT,LNG
  const atMatch = input.match(/@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/);
  if (atMatch) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (isValidHawaiiOrWorld(lat, lng)) {
      return { title: extractedTitle, lat, lng };
    }
  }

  // q=LAT,LNG or ll=LAT,LNG
  const queryMatch = input.match(/[?&](?:q|ll)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/);
  if (queryMatch) {
    const lat = Number(queryMatch[1]);
    const lng = Number(queryMatch[2]);
    if (isValidHawaiiOrWorld(lat, lng)) {
      return { title: extractedTitle, lat, lng };
    }
  }

  // Raw "19.6392, -155.9969"
  const rawCoordMatch = input.match(/^(-?\d+(?:\.\d+)?)\s*[,/\s]\s*(-?\d+(?:\.\d+)?)$/);
  if (rawCoordMatch) {
    const lat = Number(rawCoordMatch[1]);
    const lng = Number(rawCoordMatch[2]);
    if (isValidHawaiiOrWorld(lat, lng)) {
      return { lat, lng };
    }
  }

  return null;
}

interface NominatimResult {
  place_id: number;
  display_name: string;
  name?: string;
  lat: string;
  lon: string;
}

export function useFreePlaceSearch(query: string) {
  const [suggestions, setSuggestions] = useState<FreePlaceSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2 || parseMapUrlOrCoords(trimmed)) {
      setSuggestions([]);
      setIsLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsLoading(true);
      setError(null);
      try {
        const searchQuery = /하와이|hawaii|kona|oahu|waikiki|honolulu|hilo/i.test(
          trimmed
        )
          ? trimmed
          : `${trimmed} Hawaii`;
        const url = new URL('https://nominatim.openstreetmap.org/search');
        url.searchParams.set('format', 'json');
        url.searchParams.set('limit', '6');
        url.searchParams.set('viewbox', '-160.5,22.4,-154.7,18.8');
        url.searchParams.set('q', searchQuery);

        const res = await fetch(url.toString(), {
          signal: controller.signal,
          headers: {
            Accept: 'application/json',
          },
        });
        if (!res.ok) {
          throw new Error('Search request failed');
        }
        const data = (await res.json()) as NominatimResult[];
        const mapped: FreePlaceSuggestion[] = data
          .map((item) => {
            const lat = Number(item.lat);
            const lng = Number(item.lon);
            const parts = item.display_name.split(',').map((s) => s.trim());
            const title = item.name?.trim() || parts[0] || trimmed;
            const address = parts.slice(1, 4).join(', ');
            return {
              id: String(item.place_id),
              title,
              address: address || item.display_name,
              lat,
              lng,
            };
          })
          .filter((item) => Number.isFinite(item.lat) && Number.isFinite(item.lng));

        setSuggestions(mapped);
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        setSuggestions([]);
        setError('검색 연결이 원활하지 않아요. 구글 지도 링크나 좌표를 붙여넣어 보세요.');
      } finally {
        setIsLoading(false);
      }
    }, 380);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query]);

  return { suggestions, isLoading, error, clearSuggestions: () => setSuggestions([]) };
}
