import { useEffect, useRef } from 'react';
import L from 'leaflet';

interface PinData {
  id: string;
  lat: number;
  lng: number;
  color: string;
  popupHtml: string;
}

interface MapViewProps {
  center: [number, number];
  zoom?: number;
  pins?: PinData[];
  draggablePin?: {
    lat: number;
    lng: number;
    color?: string;
    onMove?: (lat: number, lng: number) => void;
  };
  className?: string;
  onMapClick?: (lat: number, lng: number) => void;
}

function makePinIcon(color: string, pulse = false): L.DivIcon {
  const ring = pulse
    ? `<span class="absolute inset-0 rounded-full" style="animation:pulse-ring 2s ease-out infinite;background:${color}"></span>`
    : '';
  return L.divIcon({
    className: 'civic-pin',
    html: `<div class="relative flex items-center justify-center" style="width:18px;height:18px">${ring}<span style="width:14px;height:14px;border-radius:9999px;background:${color};box-shadow:0 0 12px ${color},0 0 4px #000;display:block;border:2px solid #0a1020"></span></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

export default function MapView({
  center,
  zoom = 14,
  pins = [],
  draggablePin,
  className,
  onMapClick,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Record<string, L.Marker>>({});
  const dragMarkerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center,
      zoom,
      zoomControl: true,
      attributionControl: true,
    });
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      maxZoom: 19,
    }).addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current = {};
      dragMarkerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setView(center, zoom, { animate: true });
  }, [center[0], center[1], zoom]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const seen = new Set<string>();
    for (const pin of pins) {
      seen.add(pin.id);
      const existing = markersRef.current[pin.id];
      if (existing) {
        existing.setLatLng([pin.lat, pin.lng]);
        existing.setPopupContent(pin.popupHtml);
      } else {
        const marker = L.marker([pin.lat, pin.lng], {
          icon: makePinIcon(pin.color, pin.id === '__drag'),
        }).addTo(map);
        marker.bindPopup(pin.popupHtml, { maxWidth: 260 });
        markersRef.current[pin.id] = marker;
      }
    }
    for (const [id, marker] of Object.entries(markersRef.current)) {
      if (!seen.has(id) && id !== '__drag') {
        map.removeLayer(marker);
        delete markersRef.current[id];
      }
    }
  }, [pins]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (draggablePin) {
      if (!dragMarkerRef.current) {
        dragMarkerRef.current = L.marker([draggablePin.lat, draggablePin.lng], {
          icon: makePinIcon(draggablePin.color ?? '#22d3ee', true),
          draggable: true,
          zIndexOffset: 1000,
        }).addTo(map);
        dragMarkerRef.current.on('dragend', (ev) => {
          const ll = (ev.target as L.Marker).getLatLng();
          draggablePin.onMove?.(ll.lat, ll.lng);
        });
      } else {
        dragMarkerRef.current.setLatLng([draggablePin.lat, draggablePin.lng]);
      }
    } else if (dragMarkerRef.current) {
      map.removeLayer(dragMarkerRef.current);
      dragMarkerRef.current = null;
    }
  }, [draggablePin?.lat, draggablePin?.lng, draggablePin?.color]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!onMapClick) return;
    const handler = (e: L.LeafletMouseEvent) => onMapClick(e.latlng.lat, e.latlng.lng);
    map.on('click', handler);
    return () => {
      map.off('click', handler);
    };
  }, [onMapClick]);

  return <div ref={containerRef} className={className} />;
}
