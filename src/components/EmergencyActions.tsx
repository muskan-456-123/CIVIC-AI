import { Phone, Ambulance, Shield, Flame, Heart } from 'lucide-react';

interface Emergency {
  name: string;
  number: string;
  icon: React.ReactNode;
  color: string;
}

const EMERGENCIES: Emergency[] = [
  { name: 'Ambulance', number: '108', icon: <Ambulance className="w-5 h-5" />, color: '#ef4444' },
  { name: 'Police', number: '100', icon: <Shield className="w-5 h-5" />, color: '#3b82f6' },
  { name: 'Fire', number: '101', icon: <Flame className="w-5 h-5" />, color: '#f59e0b' },
  { name: "Women's Helpline", number: '1091', icon: <Heart className="w-5 h-5" />, color: '#ec4899' },
];

export default function EmergencyActions() {
  return (
    <div className="glass rounded-2xl p-6">
      <div className="flex items-center gap-2 text-priority-high mb-1">
        <Phone className="w-5 h-5" />
        <h2 className="font-display text-lg font-semibold">Emergency Quick-Actions</h2>
      </div>
      <p className="text-xs text-slate-400 mb-4">Tap to call directly. Real Indian emergency numbers.</p>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {EMERGENCIES.map((e) => (
          <a
            key={e.name}
            href={`tel:${e.number}`}
            className="group rounded-xl border border-base-700 bg-base-900/60 p-4 text-center hover:border-base-600 transition relative overflow-hidden"
            style={{ '--ec': e.color } as React.CSSProperties}
          >
            <div
              className="mx-auto w-12 h-12 rounded-xl flex items-center justify-center mb-2 transition group-hover:scale-110"
              style={{ background: `${e.color}22`, color: e.color }}
            >
              {e.icon}
            </div>
            <div className="text-sm font-medium text-slate-200">{e.name}</div>
            <div className="text-xl font-display font-bold mt-1" style={{ color: e.color }}>{e.number}</div>
          </a>
        ))}
      </div>
    </div>
  );
}
