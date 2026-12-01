import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { summarizeOutreach, type HomeCampaign, type HomeEnrollment, type HomeOutreach } from "@/lib/outreachHome";
import type { QueueContact, QueueTouch } from "@/lib/outreachQueue";

/**
 * The signed-in rep's outreach cadences across every campaign, for the home
 * screen. Only active enrollments assigned to this user are loaded, and only
 * their pending touches — that is all nextTouch() ever looks at.
 */
export function useHomeOutreach(userId: string | null | undefined) {
  const query = useQuery({
    queryKey: ["home-outreach", userId],
    enabled: !!userId,
    staleTime: 60_000,
    refetchInterval: 5 * 60_000,
    queryFn: async () => {
      const [enrollments, touches] = await Promise.all([
        supabase
          .from("outreach_enrollments")
          .select("id,status,assigned_user_id,contact_id,campaign_id,outreach_contacts(id,email,company,first_name,last_name),outreach_campaigns(id,name)")
          .eq("assigned_user_id", userId!)
          .eq("status", "active")
          .limit(2000),
        supabase
          .from("outreach_touches")
          .select("id,enrollment_id,touch_number,status,channel,title,due_at,outreach_enrollments!inner(assigned_user_id,status)")
          .eq("status", "pending")
          .eq("outreach_enrollments.assigned_user_id", userId!)
          .eq("outreach_enrollments.status", "active")
          .order("due_at")
          .limit(10000),
      ]);
      if (enrollments.error) throw enrollments.error;
      if (touches.error) throw touches.error;

      const contacts: QueueContact[] = [];
      const campaigns = new Map<string, HomeCampaign>();
      const rows: HomeEnrollment[] = enrollments.data.map((e) => {
        if (e.outreach_contacts) contacts.push(e.outreach_contacts);
        if (e.outreach_campaigns) campaigns.set(e.outreach_campaigns.id, e.outreach_campaigns);
        return { id: e.id, status: e.status, assigned_user_id: e.assigned_user_id, contact_id: e.contact_id, campaign_id: e.campaign_id };
      });
      const touchRows: QueueTouch[] = touches.data.map(({ outreach_enrollments: _join, ...t }) => t);
      return { enrollments: rows, touches: touchRows, contacts, campaigns: [...campaigns.values()] };
    },
  });

  // Recomputed on every render so "overdue" rolls over without a refetch.
  const data: HomeOutreach | null = query.data
    ? summarizeOutreach(query.data.enrollments, query.data.touches, query.data.contacts, query.data.campaigns, userId, new Date())
    : null;

  return { data, loading: query.isLoading, error: query.error instanceof Error ? query.error.message : query.error ? String(query.error) : null };
}
