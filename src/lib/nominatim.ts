import { useEffect, useRef, useState } from 'react';

export interface NominatimResult {
  displayName: string;
  lat: number;
  lng: number;
}

async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T | null> {
  const res = await fetch(url, {
    signal,
    headers: { 'Accept-Language': 'en' },
  });
  if (!res.ok) return null;
  return (await res.json()) as T;
}

export function useReverseGeocode() {
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const reverse = async (lat: number, lng: number) => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchJson<any>(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
        ctrl.signal,
      );
      if (data && data.display_name) {
        setAddress(data.display_name as string);
      } else {
        setAddress(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
      }
    } catch (e: any) {
      if (e.name !== 'AbortError') {
        setError('Could not resolve address.');
        setAddress(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
      }
    } finally {
      if (!ctrl.signal.aborted) setLoading(false);
    }
  };

  useEffect(() => () => abortRef.current?.abort(), []);

  return { address, setAddress, loading, error, reverse };
}

export function useForwardGeocode() {
  const [results, setResults] = useState<NominatimResult[]>([]);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const search = async (query: string) => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    try {
      const data = await fetchJson<any[]>(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&addressdetails=1`,
        ctrl.signal,
      );
      setResults(
        (data ?? []).map((d) => ({
          displayName: d.display_name as string,
          lat: parseFloat(d.lat),
          lng: parseFloat(d.lon),
        })),
      );
    } catch {
      setResults([]);
    } finally {
      if (!ctrl.signal.aborted) setLoading(false);
    }
  };

  return { results, loading, search, setResults };
}
