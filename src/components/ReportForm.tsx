import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Crosshair, Loader2, MapPin, Search, Sparkles, Check, AlertTriangle, X } from 'lucide-react';
import MapView from './MapView';
import { useGeolocation } from '@/lib/hooks';
import { useReverseGeocode, useForwardGeocode } from '@/lib/nominatim';
import { suggestCategory, CATEGORIES, findNearbyDuplicates, categoryIcon, timeAgo, priorityColor } from '@/lib/civic';
import type { Category, Report } from '@/lib/supabase';

interface ReportFormProps {
  reports: Report[];
  submitting: boolean;
  error: string | null;
  onSubmit: (data: {
    description: string;
    category: Category;
    photoUrl: string;
    address: string;
    latitude: number;
    longitude: number;
  }) => void;
  onConfirmExisting: (report: Report) => void;
  confirming: boolean;
}

const DEFAULT_CENTER: [number, number] = [17.385, 78.4867]; // Hyderabad

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function resizeImage(dataUrl: string, maxSize = 1024): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > height && width > maxSize) {
        height = (height * maxSize) / width;
        width = maxSize;
      } else if (height > maxSize) {
        width = (width * maxSize) / height;
        height = maxSize;
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(dataUrl);
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export default function ReportForm({
  reports,
  submitting,
  error,
  onSubmit,
  onConfirmExisting,
  confirming,
}: ReportFormProps) {
  const { coords, loading: geoLoading, error: geoError, setCoords } = useGeolocation();
  const { address, setAddress, loading: revLoading, reverse } = useReverseGeocode();
  const { results: geoResults, loading: geoSearchLoading, search, setResults } = useForwardGeocode();

  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Category>('Other');
  const [photoUrl, setPhotoUrl] = useState('');
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const suggested = useMemo(() => suggestCategory(description), [description]);

  useEffect(() => {
    if (description && suggested !== 'Other') {
      setCategory(suggested);
    }
  }, [suggested]);

  useEffect(() => {
    if (coords) {
      setPin(coords);
      reverse(coords.lat, coords.lng);
    }
  }, [coords]);

  const nearby = useMemo(() => {
    if (!pin) return [];
    return findNearbyDuplicates(reports, pin.lat, pin.lng, category).sort(
      (a, b) => b.confirmations - a.confirmations,
    );
  }, [pin, category, reports]);

  const center: [number, number] = pin ? [pin.lat, pin.lng] : DEFAULT_CENTER;

  const handlePhoto = async (file: File) => {
    const dataUrl = await fileToDataUrl(file);
    const resized = await resizeImage(dataUrl);
    setPhotoUrl(resized);
  };

  const handlePinMove = (lat: number, lng: number) => {
    setPin({ lat, lng });
    reverse(lat, lng);
  };

  const handleSearchSelect = (lat: number, lng: number, label: string) => {
    setPin({ lat, lng });
    setAddress(label);
    setShowSearch(false);
    setResults([]);
    setSearchQuery('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!photoUrl) {
      setFormError('A photo is required.');
      return;
    }
    if (!description.trim()) {
      setFormError('A short description is required.');
      return;
    }
    if (!pin) {
      setFormError('Please set a location on the map.');
      return;
    }
    onSubmit({
      description: description.trim(),
      category,
      photoUrl,
      address: address || `${pin.lat.toFixed(5)}, ${pin.lng.toFixed(5)}`,
      latitude: pin.lat,
      longitude: pin.lng,
    });
  };

  return (
    <div className="grid lg:grid-cols-[1fr_1.1fr] gap-6">
      <form onSubmit={handleSubmit} className="glass rounded-2xl p-6 space-y-5">
        <div className="flex items-center gap-2 text-brand-300">
          <Sparkles className="w-5 h-5" />
          <h2 className="font-display text-lg font-semibold">Report a Civic Issue</h2>
        </div>

        <div>
          <label className="block text-sm text-slate-300 mb-2">Photo <span className="text-priority-high">*</span></label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handlePhoto(file);
            }}
          />
          {photoUrl ? (
            <div className="relative rounded-xl overflow-hidden border border-base-700">
              <img src={photoUrl} alt="Report preview" className="w-full h-48 object-cover" />
              <button
                type="button"
                onClick={() => setPhotoUrl('')}
                className="absolute top-2 right-2 p-1.5 rounded-lg bg-base-950/80 text-white hover:bg-base-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full h-48 rounded-xl border-2 border-dashed border-base-600 hover:border-brand-400 hover:bg-brand-500/5 transition flex flex-col items-center justify-center gap-2 text-slate-400"
            >
              <Camera className="w-8 h-8" />
              <span className="text-sm">Tap to upload or take a photo</span>
            </button>
          )}
        </div>

        <div>
          <label className="block text-sm text-slate-300 mb-2">Description <span className="text-priority-high">*</span></label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Describe the issue, e.g. 'Large pothole near the bus stop'"
            className="w-full rounded-xl bg-base-900/70 border border-base-700 focus:border-brand-400 focus:ring-1 focus:ring-brand-400/40 px-4 py-3 text-sm outline-none resize-none"
          />
          {suggested !== 'Other' && description.trim() && (
            <div className="mt-2 flex items-center gap-2 text-xs text-brand-300">
              <Sparkles className="w-3.5 h-3.5" />
              Suggested category: <button type="button" onClick={() => setCategory(suggested)} className="underline">{suggested}</button>
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm text-slate-300 mb-2">Category</label>
          <div className="grid grid-cols-3 gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-2 rounded-lg text-xs font-medium border transition flex items-center gap-1.5 justify-center ${
                  category === cat
                    ? 'bg-brand-500/20 border-brand-400 text-brand-200'
                    : 'bg-base-900/60 border-base-700 text-slate-400 hover:border-base-600'
                }`}
              >
                <span>{categoryIcon(cat)}</span>
                {cat}
              </button>
            ))}
          </div>
        </div>

        {formError && (
          <div className="flex items-center gap-2 text-sm text-priority-high bg-priority-high/10 border border-priority-high/30 rounded-lg px-3 py-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {formError}
          </div>
        )}
        {error && (
          <div className="flex items-center gap-2 text-sm text-priority-high bg-priority-high/10 border border-priority-high/30 rounded-lg px-3 py-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3.5 rounded-xl bg-gradient-to-r from-brand-500 to-accent-500 text-base-950 font-semibold font-display hover:opacity-95 disabled:opacity-50 transition flex items-center justify-center gap-2"
        >
          {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
          {submitting ? 'Submitting…' : 'Submit Report'}
        </button>
      </form>

      <div className="glass rounded-2xl p-6 space-y-4 flex flex-col">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-brand-300">
            <MapPin className="w-5 h-5" />
            <h2 className="font-display text-lg font-semibold">Location</h2>
          </div>
          <button
            type="button"
            onClick={() => setShowSearch((s) => !s)}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-base-900/70 border border-base-700 hover:border-brand-400 text-slate-300"
          >
            <Search className="w-3.5 h-3.5" /> Search address
          </button>
        </div>

        {geoLoading && (
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <Crosshair className="w-4 h-4 animate-pulse" /> Detecting your location…
          </div>
        )}
        {geoError && !geoLoading && (
          <div className="text-xs text-amber-400/90 bg-amber-400/10 border border-amber-400/30 rounded-lg px-3 py-2">
            Couldn't auto-detect location: {geoError}. Drag the pin or search an address instead.
          </div>
        )}

        {showSearch && (
          <div className="space-y-2">
            <div className="flex gap-2">
              <input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  search(e.target.value);
                }}
                placeholder="Type an address, e.g. MG Road, Hyderabad"
                className="flex-1 rounded-lg bg-base-900/70 border border-base-700 focus:border-brand-400 px-3 py-2 text-sm outline-none"
              />
            </div>
            {geoSearchLoading && <div className="text-xs text-slate-500">Searching…</div>}
            {geoResults.length > 0 && (
              <ul className="rounded-lg border border-base-700 bg-base-900/90 divide-y divide-base-700 max-h-40 overflow-auto">
                {geoResults.map((r, i) => (
                  <li key={i}>
                    <button
                      type="button"
                      onClick={() => handleSearchSelect(r.lat, r.lng, r.displayName)}
                      className="w-full text-left px-3 py-2 text-xs text-slate-300 hover:bg-base-800"
                    >
                      {r.displayName}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div>
          <label className="block text-xs text-slate-400 mb-1">Address (editable)</label>
          {revLoading ? (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Resolving address…
            </div>
          ) : (
            <textarea
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              rows={2}
              className="w-full rounded-lg bg-base-900/70 border border-base-700 focus:border-brand-400 px-3 py-2 text-sm outline-none resize-none"
            />
          )}
          {pin && (
            <div className="mt-1 text-[11px] text-slate-500 font-mono">
              {pin.lat.toFixed(5)}, {pin.lng.toFixed(5)}
            </div>
          )}
        </div>

        <div className="rounded-xl overflow-hidden border border-base-700 flex-1 min-h-[320px]">
          <MapView
            center={center}
            zoom={15}
            draggablePin={
              pin
                ? { lat: pin.lat, lng: pin.lng, color: '#22d3ee', onMove: handlePinMove }
                : undefined
            }
            className="w-full h-full min-h-[320px]"
          />
        </div>
        <p className="text-[11px] text-slate-500">Drag the pin to fine-tune the location. The address updates automatically.</p>

        {nearby.length > 0 && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-3">
            <div className="flex items-center gap-2 text-amber-300 text-sm font-medium">
              <AlertTriangle className="w-4 h-4" />
              {nearby.length} similar report{nearby.length > 1 ? 's' : ''} nearby
            </div>
            <div className="space-y-2 max-h-56 overflow-auto">
              {nearby.map((r) => (
                <div key={r.id} className="rounded-lg bg-base-900/70 border border-base-700 p-3 flex gap-3">
                  <img src={r.photo_url} alt="" className="w-14 h-14 rounded-lg object-cover shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-slate-200 line-clamp-2">{r.description}</p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {r.address || 'Nearby'} · {timeAgo(r.created_at)} · {r.confirmations} confirmation{r.confirmations > 1 ? 's' : ''}
                    </p>
                    <button
                      type="button"
                      disabled={confirming}
                      onClick={() => onConfirmExisting(r)}
                      className="mt-2 text-xs px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/50 text-amber-200 hover:bg-amber-500/30 disabled:opacity-50 flex items-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5" /> I see this too
                    </button>
                  </div>
                  <span className="w-2.5 h-2.5 rounded-full mt-1 shrink-0" style={{ background: priorityColor(r.priority), boxShadow: `0 0 8px ${priorityColor(r.priority)}` }} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
