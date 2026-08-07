import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase, type Report, type Status, type StatusHistoryEntry, type NewReport } from './supabase';
import { computePriority, recomputeAllPriorities } from './civic';

export function useReports() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from('reports')
      .select('*')
      .order('created_at', { ascending: false });
    if (err) {
      setError(err.message);
    } else {
      setReports(recomputeAllPriorities((data ?? []) as Report[]));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    const channel = supabase
      .channel('reports-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, () => {
        load();
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [load]);

  return { reports, loading, error, reload: load };
}

export function useCreateReport() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = useCallback(async (input: NewReport): Promise<Report | null> => {
    setSubmitting(true);
    setError(null);
    const payload = { ...input, priority: computePriority(input.category, 1) };
    const { data, error: err } = await supabase
      .from('reports')
      .insert(payload)
      .select()
      .single();
    setSubmitting(false);
    if (err) {
      setError(err.message);
      return null;
    }
    const report = data as Report;
    await supabase.from('status_history').insert({
      report_id: report.id,
      status: 'open' as Status,
      note: 'Report created',
    });
    return report;
  }, []);

  return { create, submitting, error };
}

export function useConfirmReport() {
  const [confirming, setConfirming] = useState(false);

  const confirm = useCallback(async (id: string): Promise<boolean> => {
    setConfirming(true);
    const { data, error: err } = await supabase
      .from('reports')
      .select('confirmations, category')
      .eq('id', id)
      .single();
    if (err || !data) {
      setConfirming(false);
      return false;
    }
    const next = (data.confirmations as number) + 1;
    const { error: upErr } = await supabase
      .from('reports')
      .update({
        confirmations: next,
        priority: computePriority(data.category as never, next),
      })
      .eq('id', id);
    setConfirming(false);
    return !upErr;
  }, []);

  return { confirm, confirming };
}

export function useUpdateStatus() {
  const [updating, setUpdating] = useState(false);

  const update = useCallback(
    async (id: string, status: Status, note?: string): Promise<boolean> => {
      setUpdating(true);
      const { error: err } = await supabase
        .from('reports')
        .update({ status, status_updated_at: new Date().toISOString() })
        .eq('id', id);
      if (!err) {
        await supabase.from('status_history').insert({
          report_id: id,
          status,
          note: note ?? null,
        });
      }
      setUpdating(false);
      return !err;
    },
    [],
  );

  return { update, updating };
}

export function useStatusHistory(reportId: string | null) {
  const [history, setHistory] = useState<StatusHistoryEntry[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!reportId) {
      setHistory([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    supabase
      .from('status_history')
      .select('*')
      .eq('report_id', reportId)
      .order('changed_at', { ascending: true })
      .then(({ data }) => {
        if (!cancelled) {
          setHistory((data ?? []) as StatusHistoryEntry[]);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [reportId]);

  return { history, loading };
}

export function useGeolocation() {
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const requested = useRef(false);

  useEffect(() => {
    if (requested.current) return;
    requested.current = true;
    if (!navigator.geolocation) {
      setError('Geolocation not supported by this browser.');
      setLoading(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLoading(false);
      },
      (err) => {
        setError(err.message || 'Unable to get location.');
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  }, []);

  return { coords, error, loading, setCoords };
}
