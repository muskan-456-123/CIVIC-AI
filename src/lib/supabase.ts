import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase env vars. VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be set.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: { persistSession: false },
});

export type Priority = 'high' | 'medium' | 'low';
export type Status = 'open' | 'in_progress' | 'resolved';

export type Category =
  | 'Garbage'
  | 'Road Damage'
  | 'Electrical'
  | 'Water Leakage'
  | 'Safety Concern'
  | 'Other';

export interface Report {
  id: string;
  description: string;
  category: Category;
  photo_url: string;
  address: string;
  latitude: number;
  longitude: number;
  priority: Priority;
  status: Status;
  confirmations: number;
  status_updated_at: string;
  created_at: string;
}

export interface StatusHistoryEntry {
  id: string;
  report_id: string;
  status: Status;
  changed_at: string;
  note: string | null;
}

export interface NewReport {
  description: string;
  category: Category;
  photo_url: string;
  address: string;
  latitude: number;
  longitude: number;
  priority: Priority;
}
