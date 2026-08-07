import type { Category, Priority, Report } from './supabase';

export const CATEGORIES: Category[] = [
  'Garbage',
  'Road Damage',
  'Electrical',
  'Water Leakage',
  'Safety Concern',
  'Other',
];

const CATEGORY_KEYWORDS: Record<Category, string[]> = {
  Garbage: ['garbage', 'trash', 'waste', 'rubbish', 'litter', 'dump', 'bin', 'dustbin', 'recycle'],
  'Road Damage': ['pothole', 'road', 'street', 'crack', 'speedbreaker', 'speed breaker', 'pavement', 'sidewalk', 'asphalt'],
  Electrical: ['wire', 'spark', 'electric', 'pole', 'streetlight', 'street light', 'lamp', 'transformer', 'power', 'short circuit'],
  'Water Leakage': ['leak', 'pipe', 'water', 'drainage', 'sewage', 'tap', 'flood', 'overflow', 'sewer'],
  'Safety Concern': ['unsafe', 'dark', 'harassment', 'danger', 'crime', 'theft', 'suspicious', 'stalking', 'assault', 'unsafe area'],
  Other: [],
};

export function suggestCategory(description: string): Category {
  const lower = description.toLowerCase();
  let best: Category = 'Other';
  let bestScore = 0;
  for (const cat of CATEGORIES) {
    const score = CATEGORY_KEYWORDS[cat].reduce(
      (acc, kw) => acc + (lower.includes(kw) ? 1 : 0),
      0,
    );
    if (score > bestScore) {
      bestScore = score;
      best = cat;
    }
  }
  return best;
}

export function computePriority(category: Category, confirmations: number): Priority {
  if (category === 'Electrical' || category === 'Safety Concern') return 'high';
  if (confirmations >= 5) return 'high';
  if (category === 'Road Damage' || category === 'Water Leakage') return 'medium';
  if (confirmations >= 2) return 'medium';
  return 'low';
}

export function recomputeAllPriorities(reports: Report[]): Report[] {
  return reports.map((r) => ({
    ...r,
    priority: computePriority(r.category, r.confirmations),
  }));
}

const EARTH_RADIUS_M = 6371000;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_M * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearbyDuplicates(
  reports: Report[],
  lat: number,
  lng: number,
  category: Category,
  radiusM = 100,
  withinDays = 7,
): Report[] {
  const cutoff = Date.now() - withinDays * 24 * 60 * 60 * 1000;
  return reports.filter((r) => {
    if (r.category !== category) return false;
    if (r.status === 'resolved') return false;
    if (new Date(r.created_at).getTime() < cutoff) return false;
    return haversineMeters(lat, lng, r.latitude, r.longitude) <= radiusM;
  });
}

export function priorityColor(priority: Priority): string {
  if (priority === 'high') return '#ef4444';
  if (priority === 'medium') return '#f59e0b';
  return '#22c55e';
}

export function priorityLabel(priority: Priority): string {
  return priority.charAt(0).toUpperCase() + priority.slice(1);
}

export function statusColor(status: string): string {
  if (status === 'open') return '#22d3ee';
  if (status === 'in_progress') return '#f59e0b';
  if (status === 'resolved') return '#22c55e';
  return '#64748b';
}

export function statusLabel(status: string): string {
  if (status === 'open') return 'Open';
  if (status === 'in_progress') return 'In Progress';
  if (status === 'resolved') return 'Resolved';
  return status;
}

export function categoryIcon(category: Category): string {
  const map: Record<Category, string> = {
    Garbage: '🗑',
    'Road Damage': '🚧',
    Electrical: '⚡',
    'Water Leakage': '💧',
    'Safety Concern': '🛡',
    Other: '📍',
  };
  return map[category];
}

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return 'just now';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 30) return `${day}d ago`;
  const mo = Math.floor(day / 30);
  if (mo < 12) return `${mo}mo ago`;
  return `${Math.floor(mo / 12)}y ago`;
}
