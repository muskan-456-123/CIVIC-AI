import { useMemo, useState } from 'react';
import { Filter, Loader2, MapPin } from 'lucide-react';
import MapView from './MapView';
import { priorityColor, statusColor, statusLabel, priorityLabel, timeAgo, categoryIcon } from '@/lib/civic';
import type { Report, Status } from '@/lib/supabase';
import { useConfirmReport } from '@/lib/hooks';

interface CommunityMapProps {
  reports: Report[];
  loading: boolean;
}

function popupFor(r: Report): string {
  return `
    <div style="min-width:200px">
      <img src="${r.photo_url}" style="width:100%;height:120px;object-fit:cover;border-radius:8px;margin-bottom:8px" />
      <div style="font-size:11px;color:#94a3b8;margin-bottom:4px">${categoryIcon(r.category)} ${r.category} · <span style="color:${statusColor(r.status)}">${statusLabel(r.status)}</span></div>
      <div style="font-size:13px;color:#e7eefc;margin-bottom:6px">${r.description.replace(/</g, '&lt;')}</div>
      <div style="font-size:11px;color:#64748b">${r.address || 'No address'} · ${timeAgo(r.created_at)}</div>
      <div style="margin-top:6px;display:flex;align-items:center;gap:6px">
        <span style="width:8px;height:8px;border-radius:99px;background:${priorityColor(r.priority)};box-shadow:0 0 8px ${priorityColor(r.priority)}"></span>
        <span style="font-size:11px;color:#94a3b8">${priorityLabel(r.priority)} priority · ${r.confirmations} confirmation${r.confirmations > 1 ? 's' : ''}</span>
      </div>
    </div>
  `;
}

export default function CommunityMap({ reports, loading }: CommunityMapProps) {
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selected, setSelected] = useState<Report | null>(null);
  const { confirm, confirming } = useConfirmReport();

  const filtered = useMemo(() => {
    return reports.filter((r) => {
      if (priorityFilter !== 'all' && r.priority !== priorityFilter) return false;
      if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
      return true;
    });
  }, [reports, priorityFilter, categoryFilter]);

  const center = useMemo<[number, number]>(() => {
    if (filtered.length) {
      const lat = filtered.reduce((s, r) => s + r.latitude, 0) / filtered.length;
      const lng = filtered.reduce((s, r) => s + r.longitude, 0) / filtered.length;
      return [lat, lng];
    }
    return [17.385, 78.4867];
  }, [filtered]);

  const pins = filtered.map((r) => ({
    id: r.id,
    lat: r.latitude,
    lng: r.longitude,
    color: priorityColor(r.priority),
    popupHtml: popupFor(r),
  }));

  const categories = Array.from(new Set(reports.map((r) => r.category)));

  return (
    <div className="grid lg:grid-cols-[1fr_360px] gap-6">
      <div className="glass rounded-2xl p-4 flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2 text-brand-300">
            <MapPin className="w-5 h-5" />
            <h2 className="font-display text-lg font-semibold">Community Map</h2>
            <span className="text-xs text-slate-500">({filtered.length} reports)</span>
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-500" />
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="bg-base-900/70 border border-base-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 outline-none focus:border-brand-400"
            >
              <option value="all">All priorities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-base-900/70 border border-base-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 outline-none focus:border-brand-400"
            >
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="rounded-xl overflow-hidden border border-base-700 flex-1 min-h-[420px] relative">
          {loading && (
            <div className="absolute inset-0 z-[500] flex items-center justify-center bg-base-950/60">
              <Loader2 className="w-6 h-6 animate-spin text-brand-400" />
            </div>
          )}
          <MapView center={center} zoom={12} pins={pins} className="w-full h-full min-h-[420px]" />
        </div>
        <div className="flex items-center gap-4 mt-3 text-xs text-slate-400">
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full" style={{ background: '#ef4444' }} /> High</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full" style={{ background: '#f59e0b' }} /> Medium</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full" style={{ background: '#22c55e' }} /> Low</span>
        </div>
      </div>

      <div className="glass rounded-2xl p-4 flex flex-col max-h-[640px]">
        <h3 className="font-display text-sm font-semibold text-slate-200 mb-3">Recent Reports</h3>
        <div className="space-y-2 overflow-auto pr-1">
          {filtered.length === 0 && (
            <div className="text-sm text-slate-500 text-center py-8">No reports match these filters.</div>
          )}
          {filtered.slice(0, 30).map((r) => (
            <button
              key={r.id}
              onClick={() => setSelected(r)}
              className={`w-full text-left rounded-xl border p-3 flex gap-3 transition ${
                selected?.id === r.id
                  ? 'bg-brand-500/10 border-brand-400/60'
                  : 'bg-base-900/50 border-base-700 hover:border-base-600'
              }`}
            >
              <img src={r.photo_url} alt="" className="w-12 h-12 rounded-lg object-cover shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-xs text-slate-200 line-clamp-1">{r.description}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{categoryIcon(r.category)} {r.category} · {timeAgo(r.created_at)}</div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: `${priorityColor(r.priority)}22`, color: priorityColor(r.priority) }}>
                    {priorityLabel(r.priority)}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: `${statusColor(r.status)}22`, color: statusColor(r.status) }}>
                    {statusLabel(r.status)}
                  </span>
                  <span className="text-[10px] text-slate-500">{r.confirmations}✓</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {selected && (
        <ReportDetail
          report={selected}
          onClose={() => setSelected(null)}
          onConfirm={async () => {
            const ok = await confirm(selected.id);
            if (ok) setSelected(null);
          }}
          confirming={confirming}
        />
      )}
    </div>
  );
}

import { useStatusHistory } from '@/lib/hooks';
import { X } from 'lucide-react';

function ReportDetail({
  report,
  onClose,
  onConfirm,
  confirming,
}: {
  report: Report;
  onClose: () => void;
  onConfirm: () => void;
  confirming: boolean;
}) {
  const { history } = useStatusHistory(report.id);
  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-base-950/70 backdrop-blur-sm" onClick={onClose}>
      <div
        className="glass-strong rounded-2xl max-w-lg w-full max-h-[90vh] overflow-auto animate-float-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative">
          <img src={report.photo_url} alt="" className="w-full h-56 object-cover rounded-t-2xl" />
          <button onClick={onClose} className="absolute top-3 right-3 p-2 rounded-lg bg-base-950/70 hover:bg-base-900 text-white">
            <X className="w-4 h-4" />
          </button>
          <div className="absolute bottom-3 left-3 flex gap-2">
            <span className="text-xs px-2 py-1 rounded-md" style={{ background: `${priorityColor(report.priority)}22`, color: priorityColor(report.priority) }}>
              {priorityLabel(report.priority)} priority
            </span>
            <span className="text-xs px-2 py-1 rounded-md" style={{ background: `${statusColor(report.status)}22`, color: statusColor(report.status) }}>
              {statusLabel(report.status)}
            </span>
          </div>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <div className="text-xs text-slate-500 mb-1">{categoryIcon(report.category)} {report.category}</div>
            <p className="text-sm text-slate-200">{report.description}</p>
          </div>
          <div className="text-xs text-slate-400 flex items-start gap-2">
            <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{report.address || `${report.latitude.toFixed(5)}, ${report.longitude.toFixed(5)}`}</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <div className="flex items-center gap-1.5 text-slate-300">
              <span className="text-base">{report.confirmations}</span>
              <span className="text-xs text-slate-500">confirmations</span>
            </div>
            <span className="text-slate-600">·</span>
            <span className="text-xs text-slate-500">Reported {timeAgo(report.created_at)}</span>
          </div>

          {report.status !== 'resolved' && (
            <button
              onClick={onConfirm}
              disabled={confirming}
              className="w-full py-2.5 rounded-xl bg-amber-500/20 border border-amber-500/50 text-amber-200 hover:bg-amber-500/30 disabled:opacity-50 text-sm font-medium flex items-center justify-center gap-2"
            >
              {confirming ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              I see this too ({report.confirmations})
            </button>
          )}

          <div>
            <h4 className="text-xs font-semibold text-slate-300 mb-2">Status History</h4>
            {history.length === 0 ? (
              <div className="text-xs text-slate-500">No status changes yet.</div>
            ) : (
              <ol className="space-y-2 relative before:absolute before:left-[5px] before:top-1 before:bottom-1 before:w-px before:bg-base-700">
                {history.map((h) => (
                  <li key={h.id} className="relative pl-5">
                    <span className="absolute left-0 top-1.5 w-2.5 h-2.5 rounded-full" style={{ background: statusColor(h.status) }} />
                    <div className="text-xs text-slate-300">
                      <span style={{ color: statusColor(h.status) }}>{statusLabel(h.status)}</span>
                      {h.note ? <span className="text-slate-500"> — {h.note}</span> : null}
                    </div>
                    <div className="text-[10px] text-slate-500">{new Date(h.changed_at).toLocaleString()}</div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
