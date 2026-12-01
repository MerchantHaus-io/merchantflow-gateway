import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { isImpersonationTab } from '@/integrations/supabase/impersonationClient';

const HEARTBEAT_MS = 60_000;

/**
 * Keeps the current `user_sessions` row fresh while a partner is inside the
 * portal, so time-on-portal is known even when they close the tab instead of
 * signing out. Writes `logged_out_at` (last seen) only — `duration_minutes` is
 * a generated column the database derives from `logged_out_at - logged_in_at`,
 * so it must never be written from the client.
 *
 * Skipped in admin impersonation tabs — an admin looking around must not show
 * up as partner activity.
 */
export function usePortalSessionHeartbeat(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    if (typeof window === 'undefined') return;
    if (isImpersonationTab()) return;

    const sessionId = localStorage.getItem('current_session_id');
    if (!sessionId) return;

    let cancelled = false;

    const touch = async () => {
      if (cancelled) return;
      await supabase
        .from('user_sessions')
        .update({ logged_out_at: new Date().toISOString() })
        .eq('id', sessionId);
    };

    void touch();
    const timer = window.setInterval(() => void touch(), HEARTBEAT_MS);
    const onHide = () => {
      if (document.visibilityState === 'hidden') void touch();
    };
    document.addEventListener('visibilitychange', onHide);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [enabled]);
}
