import { useRef, useState, useEffect } from 'react';
import { MessageSquare, Send, X, Bot } from 'lucide-react';

interface FaqEntry {
  match: string[];
  answer: string;
}

const FAQ: FaqEntry[] = [
  {
    match: ['how do i report', 'report an issue', 'create report', 'file a report', 'submit a report'],
    answer: "To report an issue, go to the 'Report' tab. Take or upload a photo, write a short description, and your location is auto-filled — you can drag the pin to adjust. We'll auto-suggest a category and submit it to the community map.",
  },
  {
    match: ['duplicate', 'already reported', 'nearby', 'same issue', 'confirmation', 'confirm'],
    answer: "Before you submit, we check for similar open reports within ~100m in the last 7 days. If found, you'll see a prompt to tap 'I see this too' instead of creating a duplicate. Confirmations boost the report's priority.",
  },
  {
    match: ['priority', 'high', 'medium', 'low', 'urgent'],
    answer: 'Priority is auto-assigned: Electrical and Safety Concerns are High by default. Road Damage and Water Leakage are Medium. Garbage and Other are Low. 5+ confirmations push any report to High; 2-4 to Medium.',
  },
  {
    match: ['status', 'workflow', 'open', 'in progress', 'resolved', 'progress'],
    answer: "Every report moves through Open → In Progress → Resolved. You can see the full status change history on a report's detail view. Authorities update the status from the Admin console.",
  },
  {
    match: ['ambulance', '108'],
    answer: 'Ambulance number is 108. Tap the Ambulance quick-action on the home page to call directly.',
  },
  {
    match: ['police', '100'],
    answer: 'Police helpline is 100. Tap the Police quick-action on the home page to call directly.',
  },
  {
    match: ['fire', '101'],
    answer: 'Fire emergency number is 101. Tap the Fire quick-action on the home page to call directly.',
  },
  {
    match: ['women', "women's", '1091', 'helpline'],
    answer: "Women's helpline is 1091. Tap the Women's Helpline quick-action on the home page to call directly.",
  },
  {
    match: ['admin', 'authority', 'login', 'password', 'manage'],
    answer: "Authorities can log in from the 'Admin' tab. The demo password is civic2024. Once logged in, you can filter by priority/category, sort the queue, and update report statuses.",
  },
  {
    match: ['category', 'categories', 'type', 'classify'],
    answer: 'Categories are: Garbage, Road Damage, Electrical, Water Leakage, Safety Concern, and Other. The app auto-suggests a category from your description text.',
  },
  {
    match: ['location', 'gps', 'map', 'address', 'where'],
    answer: "On the Report page, we request your browser location and reverse-geocode it into an address. You can drag the pin or type an address in the search box to correct it.",
  },
];

const DEFAULT_ANSWER =
  "I can help with reporting issues, duplicates, priority, status, emergency numbers, and the admin console. Try asking something like 'how do I report an issue?' or 'what's the number for police?'";

interface Message {
  role: 'user' | 'bot';
  text: string;
}

function findAnswer(query: string): string {
  const q = query.toLowerCase();
  for (const entry of FAQ) {
    if (entry.match.some((m) => q.includes(m))) return entry.answer;
  }
  return DEFAULT_ANSWER;
}

export default function Chatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    { role: 'bot', text: "Hi! I'm CivicBot. Ask me about reporting issues, emergency numbers, or how priority works." },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = (text: string) => {
    if (!text.trim()) return;
    const userMsg: Message = { role: 'user', text: text.trim() };
    setMessages((m) => [...m, userMsg]);
    setInput('');
    const answer = findAnswer(text);
    setTimeout(() => {
      setMessages((m) => [...m, { role: 'bot', text: answer }]);
    }, 350);
  };

  return (
    <>
      <button
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-6 right-6 z-[900] w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-500 to-accent-500 text-base-950 shadow-lg shadow-brand-500/30 hover:scale-105 transition flex items-center justify-center"
        aria-label="Open chatbot"
      >
        {open ? <X className="w-6 h-6" /> : <MessageSquare className="w-6 h-6" />}
      </button>

      {open && (
        <div className="fixed bottom-24 right-6 z-[900] w-[min(380px,calc(100vw-3rem))] h-[min(520px,calc(100vh-8rem))] glass-strong rounded-2xl flex flex-col overflow-hidden animate-slide-in-right">
          <div className="flex items-center gap-2 p-4 border-b border-base-700">
            <div className="w-9 h-9 rounded-xl bg-brand-500/20 border border-brand-400/40 flex items-center justify-center">
              <Bot className="w-5 h-5 text-brand-300" />
            </div>
            <div>
              <div className="font-display text-sm font-semibold text-slate-200">CivicBot</div>
              <div className="text-[10px] text-accent-400 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-accent-400" /> Online</div>
            </div>
          </div>

          <div className="flex-1 overflow-auto p-4 space-y-3">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm ${
                    m.role === 'user'
                      ? 'bg-brand-500/20 border border-brand-400/40 text-brand-100 rounded-br-sm'
                      : 'bg-base-800/70 border border-base-700 text-slate-200 rounded-bl-sm'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => { e.preventDefault(); send(input); }}
            className="p-3 border-t border-base-700 flex gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question…"
              className="flex-1 rounded-xl bg-base-900/70 border border-base-700 focus:border-brand-400 px-3 py-2 text-sm outline-none"
            />
            <button type="submit" className="p-2.5 rounded-xl bg-brand-500/20 border border-brand-400/40 text-brand-300 hover:bg-brand-500/30">
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
