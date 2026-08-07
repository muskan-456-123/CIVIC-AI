import { useMemo } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
  Filler,
  type ChartOptions,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { BarChart3, PieChart, TrendingUp, Map } from 'lucide-react';
import type { Report } from '@/lib/supabase';
import { categoryIcon, priorityColor, statusColor, statusLabel } from '@/lib/civic';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
  Filler,
);

const CHART_TEXT = '#94a3b8';
const GRID = 'rgba(42, 58, 102, 0.4)';

const baseOptions: ChartOptions<'bar'> = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: {
    x: { ticks: { color: CHART_TEXT }, grid: { color: GRID } },
    y: { ticks: { color: CHART_TEXT }, grid: { color: GRID }, beginAtZero: true },
  },
};

export default function Dashboard({ reports }: { reports: Report[] }) {
  const byCategory = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const r of reports) counts[r.category] = (counts[r.category] || 0) + 1;
    const labels = Object.keys(counts);
    return {
      labels,
      data: Object.values(counts),
    };
  }, [reports]);

  const byStatus = useMemo(() => {
    const order = ['open', 'in_progress', 'resolved'];
    const counts: Record<string, number> = { open: 0, in_progress: 0, resolved: 0 };
    for (const r of reports) counts[r.status] = (counts[r.status] || 0) + 1;
    return {
      labels: order.map(statusLabel),
      data: order.map((s) => counts[s]),
      colors: order.map(statusColor),
    };
  }, [reports]);

  const trend = useMemo(() => {
    const days: string[] = [];
    const counts: number[] = [];
    const today = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      days.push(d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }));
      counts.push(reports.filter((r) => r.created_at.slice(0, 10) === key).length);
    }
    return { labels: days, data: counts };
  }, [reports]);

  const byArea = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const r of reports) {
      const area = r.address.split(',').slice(-2).join(',').trim() || 'Unknown';
      counts[area] = (counts[area] || 0) + 1;
    }
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 8);
    return {
      labels: sorted.map((s) => s[0]),
      data: sorted.map((s) => s[1]),
    };
  }, [reports]);

  const total = reports.length;
  const open = reports.filter((r) => r.status === 'open').length;
  const inProgress = reports.filter((r) => r.status === 'in_progress').length;
  const resolved = reports.filter((r) => r.status === 'resolved').length;
  const highPriority = reports.filter((r) => r.priority === 'high').length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total Reports" value={total} accent="#22d3ee" />
        <StatCard label="Open" value={open} accent={statusColor('open')} />
        <StatCard label="In Progress" value={inProgress} accent={statusColor('in_progress')} />
        <StatCard label="High Priority" value={highPriority} accent={priorityColor('high')} />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <ChartCard title="Issues by Category" icon={<BarChart3 className="w-4 h-4" />}>
          <Bar
            data={{
              labels: byCategory.labels.map((l) => `${categoryIcon(l as never)} ${l}`),
              datasets: [
                {
                  data: byCategory.data,
                  backgroundColor: '#22d3ee',
                  borderRadius: 6,
                  barThickness: 36,
                },
              ],
            }}
            options={baseOptions}
          />
        </ChartCard>

        <ChartCard title="Issues by Status" icon={<PieChart className="w-4 h-4" />}>
          <Doughnut
            data={{
              labels: byStatus.labels,
              datasets: [
                {
                  data: byStatus.data,
                  backgroundColor: byStatus.colors,
                  borderColor: '#0a1020',
                  borderWidth: 3,
                },
              ],
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { position: 'bottom', labels: { color: CHART_TEXT, padding: 12 } } },
            }}
          />
        </ChartCard>

        <ChartCard title="Reports Trend (14 days)" icon={<TrendingUp className="w-4 h-4" />}>
          <Line
            data={{
              labels: trend.labels,
              datasets: [
                {
                  data: trend.data,
                  borderColor: '#84cc16',
                  backgroundColor: 'rgba(132, 204, 22, 0.15)',
                  fill: true,
                  tension: 0.4,
                  pointBackgroundColor: '#84cc16',
                  pointRadius: 3,
                },
              ],
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { display: false } },
              scales: {
                x: { ticks: { color: CHART_TEXT }, grid: { color: GRID } },
                y: { ticks: { color: CHART_TEXT, precision: 0 }, grid: { color: GRID }, beginAtZero: true },
              },
            }}
          />
        </ChartCard>

        <ChartCard title="Area-wise Distribution" icon={<Map className="w-4 h-4" />}>
          <Bar
            data={{
              labels: byArea.labels,
              datasets: [
                {
                  data: byArea.data,
                  backgroundColor: '#f59e0b',
                  borderRadius: 6,
                  barThickness: 24,
                },
              ],
            }}
            options={{
              ...baseOptions,
              indexAxis: 'y',
              scales: {
                x: { ticks: { color: CHART_TEXT, precision: 0 }, grid: { color: GRID }, beginAtZero: true },
                y: { ticks: { color: CHART_TEXT }, grid: { display: false } },
              },
            }}
          />
        </ChartCard>
      </div>
    </div>
  );
}

function StatCard({ label, value, accent }: { label: string; value: number; accent: string }) {
  return (
    <div className="glass rounded-xl p-4">
      <div className="text-3xl font-display font-bold" style={{ color: accent }}>{value}</div>
      <div className="text-xs text-slate-400 mt-1">{label}</div>
    </div>
  );
}

function ChartCard({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex items-center gap-2 text-brand-300 mb-4">
        {icon}
        <h3 className="font-display text-sm font-semibold">{title}</h3>
      </div>
      <div className="h-64">{children}</div>
    </div>
  );
}
