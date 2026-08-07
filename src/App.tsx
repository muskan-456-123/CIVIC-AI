import { Suspense, lazy, useState, useCallback } from 'react';
import { MapPin, FilePlus, BarChart3, Shield, Activity, AlertCircle, CheckCircle2, X } from 'lucide-react';
import { useReports, useCreateReport, useConfirmReport } from '@/lib/hooks';
import ReportForm from '@/components/ReportForm';
import CommunityMap from '@/components/CommunityMap';
import Dashboard from '@/components/Dashboard';
import AdminView from '@/components/AdminView';
import EmergencyActions from '@/components/EmergencyActions';
import Chatbot from '@/components/Chatbot';
import { categoryIcon, timeAgo, priorityColor } from '@/lib/civic';
import type { Category, Report } from '@/lib/supabase';

const HeroScene = lazy(() => import('@/components/HeroScene'));

type Tab = 'home' | 'report' | 'map' | 'dashboard' | 'admin';

const NAV: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'home', label: 'Home', icon: <MapPin className="w-4 h-4" /> },
  { id: 'report', label: 'Report', icon: <FilePlus className="w-4 h-4" /> },
  { id: 'map', label: 'Map', icon: <MapPin className="w-4 h-4" /> },
  { id: 'dashboard', label: 'Dashboard', icon: <BarChart3 className="w-4 h-4" /> },
  { id: 'admin', label: 'Admin', icon: <Shield className="w-4 h-4" /> },
];

interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error';
}

export default function App() {
  const [tab, setTab] = useState<Tab>('home');
  const [toasts, setToasts] = useState<Toast[]>([]);
  const { reports, loading, error } = useReports();
  const { create, submitting, error: createError } = useCreateReport();
  const { confirm, confirming } = useConfirmReport();

  const pushToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => {
      setToasts((t) => t.filter((toast) => toast.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((t) => t.filter((toast) => toast.id !== id));
  }, []);

  const recent = reports.slice(0, 6);
  const openCount = reports.filter((r) => r.status === 'open').length;
  const resolvedCount = reports.filter((r) => r.status === 'resolved').length;

  return (
    <div className="min-h-screen bg-base-950 text-slate-100">
      <Header tab={tab} setTab={setTab} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pb-24">
        {error && (
          <div className="mt-6 flex items-center gap-2 text-sm text-priority-high bg-priority-high/10 border border-priority-high/30 rounded-lg px-4 py-3">
            <AlertCircle className="w-4 h-4 shrink-0" />
            Couldn't load reports: {error}
          </div>
        )}

        {tab === 'home' && (
          <Home
            reports={reports}
            recent={recent}
            openCount={openCount}
            resolvedCount={resolvedCount}
            loading={loading}
            onReport={() => setTab('report')}
            onSeeMap={() => setTab('map')}
          />
        )}

        {tab === 'report' && (
          <div className="mt-6">
            <ReportForm
              reports={reports}
              submitting={submitting}
              error={createError}
              confirming={confirming}
              onConfirmExisting={async (r) => {
                const ok = await confirm(r.id);
                if (ok) {
                  pushToast('Confirmation added — priority boosted', 'success');
                } else {
                  pushToast('Could not confirm that report', 'error');
                }
              }}
              onSubmit={async (data) => {
                const created = await create({
                  description: data.description,
                  category: data.category as Category,
                  photo_url: data.photoUrl,
                  address: data.address,
                  latitude: data.latitude,
                  longitude: data.longitude,
                  priority: 'low',
                });
                if (created) {
                  pushToast('Report submitted successfully', 'success');
                  setTab('map');
                } else {
                  pushToast('Could not submit report — please try again', 'error');
                }
              }}
            />
          </div>
        )}

        {tab === 'map' && (
          <div className="mt-6">
            <CommunityMap reports={reports} loading={loading} />
          </div>
        )}

        {tab === 'dashboard' && (
          <div className="mt-6">
            <Dashboard reports={reports} />
          </div>
        )}

        {tab === 'admin' && (
          <div className="mt-6">
            <AdminView reports={reports} />
          </div>
        )}
      </main>

      <footer className="border-t border-base-800 py-8 px-6 text-center text-xs text-slate-500">
        <p>CivicAI — Smart Community Assistance Platform. Built for citizens and authorities.</p>
        <p className="mt-1">Maps &copy; OpenStreetMap · Geocoding by Nominatim · Charts by Chart.js</p>
      </footer>

      <Chatbot />

      <div className="fixed top-20 right-6 z-[950] space-y-2 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-3 rounded-xl px-4 py-3 shadow-lg animate-slide-in-right min-w-[260px] max-w-sm ${
              toast.type === 'success'
                ? 'bg-accent-500/15 border border-accent-500/50 text-accent-400'
                : 'bg-priority-high/15 border border-priority-high/50 text-priority-high'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 shrink-0" />
            )}
            <span className="text-sm flex-1">{toast.message}</span>
            <button
              onClick={() => dismissToast(toast.id)}
              className="text-slate-500 hover:text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function Header({ tab, setTab }: { tab: Tab; setTab: (t: Tab) => void }) {
  return (
    <header className="sticky top-0 z-[600] glass-strong border-b border-base-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <button onClick={() => setTab('home')} className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center text-base-950">
            <Activity className="w-5 h-5" />
          </div>
          <div className="text-left">
            <div className="font-display font-bold text-base leading-none">CivicAI</div>
            <div className="text-[10px] text-slate-400 leading-none mt-0.5">Smart Community Assistance</div>
          </div>
        </button>

        <nav className="flex items-center gap-1 bg-base-900/60 border border-base-800 rounded-xl p-1">
          {NAV.map((n) => (
            <button
              key={n.id}
              onClick={() => setTab(n.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                tab === n.id ? 'bg-brand-500/20 text-brand-200 border border-brand-400/40' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {n.icon}
              <span className="hidden sm:inline">{n.label}</span>
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}

function Home({
  reports,
  recent,
  openCount,
  resolvedCount,
  loading,
  onReport,
  onSeeMap,
}: {
  reports: Report[];
  recent: Report[];
  openCount: number;
  resolvedCount: number;
  loading: boolean;
  onReport: () => void;
  onSeeMap: () => void;
}) {
  return (
    <>
      <section className="relative">
        <div className="absolute inset-0 grid-glow opacity-30 pointer-events-none" />
        <div className="relative grid lg:grid-cols-2 gap-8 items-center pt-12 pb-8 min-h-[520px]">
          <div className="space-y-6 animate-float-up">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-500/10 border border-brand-400/30 text-brand-300 text-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-accent-400 animate-pulse" />
              AI-assisted civic issue reporting
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.1]">
              Report local issues.<br />
              <span className="text-gradient">See them resolved.</span>
            </h1>
            <p className="text-slate-400 text-base sm:text-lg max-w-md leading-relaxed">
              Citizens report potholes, garbage, broken lights and safety concerns in one place.
              AI categorizes and prioritizes. Authorities respond to what matters most.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={onReport}
                className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-brand-500 to-accent-500 text-base-950 font-semibold font-display hover:opacity-95 transition flex items-center gap-2"
              >
                <FilePlus className="w-5 h-5" /> Report an Issue
              </button>
              <button
                onClick={onSeeMap}
                className="px-6 py-3.5 rounded-xl bg-base-800/60 border border-base-700 text-slate-200 hover:border-brand-400 transition flex items-center gap-2"
              >
                <MapPin className="w-5 h-5" /> View Community Map
              </button>
            </div>
            <div className="flex gap-6 pt-2">
              <div>
                <div className="font-display text-2xl font-bold text-brand-300">{reports.length}</div>
                <div className="text-xs text-slate-500">Total Reports</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold text-amber-400">{openCount}</div>
                <div className="text-xs text-slate-500">Open</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold text-accent-400">{resolvedCount}</div>
                <div className="text-xs text-slate-500">Resolved</div>
              </div>
            </div>
          </div>

          <div className="relative h-[360px] lg:h-[480px] rounded-2xl overflow-hidden border border-base-800 bg-base-900/40">
            <Suspense fallback={<div className="w-full h-full grid place-items-center text-slate-500 text-sm">Loading 3D scene…</div>}>
              <HeroScene />
            </Suspense>
          </div>
        </div>
      </section>

      <section className="mt-8">
        <EmergencyActions />
      </section>

      <section className="mt-8 grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold text-slate-200">Recent Reports</h2>
            <button onClick={onSeeMap} className="text-xs text-brand-300 hover:underline">See all →</button>
          </div>
          {loading ? (
            <div className="text-sm text-slate-500 py-8 text-center">Loading…</div>
          ) : recent.length === 0 ? (
            <div className="text-sm text-slate-500 py-8 text-center">No reports yet. Be the first to report an issue.</div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              {recent.map((r) => (
                <div key={r.id} className="rounded-xl border border-base-700 bg-base-900/50 p-3 flex gap-3">
                  <img src={r.photo_url} alt="" className="w-14 h-14 rounded-lg object-cover shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-slate-200 line-clamp-2">{r.description}</div>
                    <div className="text-[11px] text-slate-500 mt-1">{categoryIcon(r.category)} {r.category} · {timeAgo(r.created_at)}</div>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="w-2 h-2 rounded-full" style={{ background: priorityColor(r.priority), boxShadow: `0 0 6px ${priorityColor(r.priority)}` }} />
                      <span className="text-[10px] text-slate-500">{r.confirmations} confirmation{r.confirmations > 1 ? 's' : ''}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-200">How It Works</h2>
          <ol className="space-y-4">
            {[
              { n: 1, t: 'Report with photo + location', d: 'Auto-filled GPS, draggable map pin, address search.' },
              { n: 2, t: 'AI categorizes & prioritizes', d: 'Keyword classifier + rules engine set priority automatically.' },
              { n: 3, t: 'Neighbors confirm duplicates', d: 'Nearby reports merge confirmations, boosting urgency.' },
              { n: 4, t: 'Authorities resolve', d: 'Admin console sorts by priority and tracks status changes.' },
            ].map((s) => (
              <li key={s.n} className="flex gap-3">
                <div className="w-7 h-7 rounded-lg bg-brand-500/15 border border-brand-400/30 text-brand-300 font-display text-sm font-semibold flex items-center justify-center shrink-0">{s.n}</div>
                <div>
                  <div className="text-sm font-medium text-slate-200">{s.t}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{s.d}</div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
