import { useMemo, useState } from 'react';
import { Shield, Loader2, Lock, Filter, ArrowUpDown, CheckCircle2, Clock, CircleDot } from 'lucide-react';
import MapView from './MapView';
import { priorityColor, statusColor, statusLabel, priorityLabel, timeAgo, categoryIcon } from '@/lib/civic';
import type { Report, Status } from '@/lib/supabase';
import { useUpdateStatus, useStatusHistory } from '@/lib/hooks';
import { X } from 'lucide-react';

const ADMIN_PASSWORD = 'civic2024';

interface AdminViewProps {
  reports: Report[];
}

export default function AdminView({ reports }: AdminViewProps) {
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sort, setSort] = useState<'priority' | 'recent' | 'confirmations'>('priority');
  const [selected, setSelected] = useState<Report | null>(null);

  const filtered = useMemo(() => {
    const priorityRank: Record<string, number> = { high: 0, medium: 1, low: 2 };
    return reports
      .filter((r) => (priorityFilter === 'all' || r.priority === priorityFilter) && (categoryFilter === 'all' || r.category === categoryFilter))
      .sort((a, b) => {
        if (sort === 'priority') return priorityRank[a.priority] - priorityRank[b.priority] || b.confirmations - a.confirmations;
        if (sort === 'confirmations') return b.confirmations - a.confirmations;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });
  }, [reports, priorityFilter, categoryFilter, sort]);

  const center = useMemo<[number, number]>(() => {
    if (filtered.length) {
      return [
        filtered.reduce((s, r) => s + r.latitude, 0) / filtered.length,
        filtered.reduce((s, r) => s + r.longitude, 0) / filtered.length,
      ];
    }
    return [17.385, 78.4867];
  }, [filtered]);

  if (!authed) {
    return (
      <div className="flex items-center justify-center py-16">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (password === ADMIN_PASSWORD) {
              setAuthed(true);
              setLoginError(null);
            } else {
              setLoginError('Incorrect password.');
            }
          }}
          className="glass rounded-2xl p-8 max-w-sm w-full space-y-5"
        >
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="w-14 h-14 rounded-2xl bg-brand-500/15 border border-brand-400/40 flex items-center justify-center">
              <Shield className="w-7 h-7 text-brand-300" />
            </div>
            <h2 className="font-display text-xl font-semibold">Authority Login</h2>
            <p className="text-xs text-slate-400">Enter the admin password to manage reports.</p>
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-xl bg-base-900/70 border border-base-700 focus:border-brand-400 pl-10 pr-4 py-3 text-sm outline-none"
              />
            </div>
            {loginError && <div className="text-xs text-priority-high mt-2">{loginError}</div>}
          </div>
          <button type="submit" className="w-full py-3 rounded-xl bg-gradient-to-r from-brand-500 to-accent-500 text-base-950 font-semibold font-display hover:opacity-95 transition">
            Log In
          </button>
          <div className="text-[11px] text-slate-600 text-center">Demo password: civic2024</div>
        </form>
      </div>
    );
  }

  const categories = Array.from(new Set(reports.map((r) => r.category)));

  return (
    <div className="space-y-6">
      <div className="glass rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-brand-300">
          <Shield className="w-5 h-5" />
          <h2 className="font-display text-lg font-semibold">Authority Console</h2>
          <span className="text-xs text-slate-500">({filtered.length} reports)</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="w-4 h-4 text-slate-500" />
          <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="bg-base-900/70 border border-base-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 outline-none focus:border-brand-400">
            <option value="all">All priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="bg-base-900/70 border border-base-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 outline-none focus:border-brand-400">
            <option value="all">All categories</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <ArrowUpDown className="w-4 h-4 text-slate-500" />
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="bg-base-900/70 border border-base-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 outline-none focus:border-brand-400">
            <option value="priority">Sort: Priority</option>
            <option value="recent">Sort: Recent</option>
            <option value="confirmations">Sort: Confirmations</option>
          </select>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_380px] gap-6">
        <div className="glass rounded-2xl p-4">
          <div className="rounded-xl overflow-hidden border border-base-700 min-h-[420px]">
            <MapView
              center={center}
              zoom={12}
              pins={filtered.map((r) => ({
                id: r.id,
                lat: r.latitude,
                lng: r.longitude,
                color: priorityColor(r.priority),
                popupHtml: `<div style="min-width:180px"><div style="font-size:13px;color:#e7eefc;margin-bottom:4px">${r.description.replace(/</g, '&lt;')}</div><div style="font-size:11px;color:#94a3b8">${categoryIcon(r.category)} ${r.category} · ${statusLabel(r.status)}</div></div>`,
              }))}
              className="w-full h-full min-h-[420px]"
            />
          </div>
        </div>

        <div className="glass rounded-2xl p-4 max-h-[560px] flex flex-col">
          <h3 className="font-display text-sm font-semibold text-slate-200 mb-3">Queue</h3>
          <div className="space-y-2 overflow-auto pr-1">
            {filtered.length === 0 && <div className="text-sm text-slate-500 text-center py-8">No reports match these filters.</div>}
            {filtered.map((r) => (
              <button
                key={r.id}
                onClick={() => setSelected(r)}
                className={`w-full text-left rounded-xl border p-3 flex gap-3 transition ${selected?.id === r.id ? 'bg-brand-500/10 border-brand-400/60' : 'bg-base-900/50 border-base-700 hover:border-base-600'}`}
              >
                <img src={r.photo_url} alt="" className="w-12 h-12 rounded-lg object-cover shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-slate-200 line-clamp-1">{r.description}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{categoryIcon(r.category)} {r.category} · {timeAgo(r.created_at)} · {r.confirmations}✓</div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: `${priorityColor(r.priority)}22`, color: priorityColor(r.priority) }}>{priorityLabel(r.priority)}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: `${statusColor(r.status)}22`, color: statusColor(r.status) }}>{statusLabel(r.status)}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {selected && <AdminReportPanel report={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

function AdminReportPanel({ report, onClose }: { report: Report; onClose: () => void }) {
  const { update, updating } = useUpdateStatus();
  const { history } = useStatusHistory(report.id);
  const statuses: Status[] = ['open', 'in_progress', 'resolved'];

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-base-950/70 backdrop-blur-sm" onClick={onClose}>
      <div className="glass-strong rounded-2xl max-w-lg w-full max-h-[90vh] overflow-auto animate-float-up" onClick={(e) => e.stopPropagation()}>
        <div className="relative">
          <img src={report.photo_url} alt="" className="w-full h-56 object-cover rounded-t-2xl" />
          <button onClick={onClose} className="absolute top-3 right-3 p-2 rounded-lg bg-base-950/70 hover:bg-base-900 text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <div className="text-xs text-slate-500 mb-1">{categoryIcon(report.category)} {report.category} · {report.confirmations} confirmations</div>
            <p className="text-sm text-slate-200">{report.description}</p>
            <p className="text-xs text-slate-400 mt-2">{report.address}</p>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-slate-300 mb-2">Update Status</h4>
            <div className="flex gap-2">
              {statuses.map((s) => (
                <button
                  key={s}
                  disabled={updating || report.status === s}
                  onClick={async () => { await update(report.id, s); onClose(); }}
                  className="flex-1 py-2 rounded-lg text-xs font-medium border transition disabled:opacity-40 flex items-center justify-center gap-1.5"
                  style={{
                    borderColor: report.status === s ? statusColor(s) : '#1b2747',
                    background: report.status === s ? `${statusColor(s)}22` : 'rgba(10,16,32,0.6)',
                    color: report.status === s ? statusColor(s) : '#94a3b8',
                  }}
                >
                  {s === 'open' ? <CircleDot className="w-3.5 h-3.5" /> : s === 'in_progress' ? <Clock className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                  {statusLabel(s)}
                </button>
              ))}
            </div>
            {updating && <div className="flex items-center gap-2 text-xs text-slate-500 mt-2"><Loader2 className="w-3.5 h-3.5 animate-spin" /> Updating…</div>}
          </div>

          <div>
            <h4 className="text-xs font-semibold text-slate-300 mb-2">Status History</h4>
            {history.length === 0 ? (
              <div className="text-xs text-slate-500">No status changes yet.</div>
            ) : (
              <ol className="space-y-2 relative before:absolute before:left-[5px] before:top-1 before:bottom-1 before:w-px before:bg-base-700">
                {history.map((h) => (
                  <li key={h.id} className="relative pl-5">
                    <span className="absolute left-0 top-1.5 w-2.5 h-2.5 rounded-full" style={{ background: statusColor(h.status) }} />
                    <div className="text-xs text-slate-300"><span style={{ color: statusColor(h.status) }}>{statusLabel(h.status)}</span>{h.note ? <span className="text-slate-500"> — {h.note}</span> : null}</div>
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
