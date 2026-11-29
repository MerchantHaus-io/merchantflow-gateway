import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserRole } from "@/hooks/useUserRole";
import { AppLayout } from "@/components/AppLayout";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Ban, Search, Trash2, RefreshCw, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  filterSuppressions, suppressionReasonLabel, suppressionSourceLabel, unconfirmedWriteMessage,
  SUPPRESSION_REASONS, type SuppressionRow,
} from "@/lib/outreachOptOut";

/**
 * The tenant's outreach suppression list. Read through the normal client, so RLS
 * scopes it to internal staff of the current tenant. Removal is a DELETE that only
 * admins pass; the button is hidden for everyone else, and a no-op delete is
 * reported rather than shown as success.
 */
export default function OutreachSuppressions() {
  const queryClient = useQueryClient();
  const { isAdmin } = useUserRole();
  const [query, setQuery] = useState("");
  const [reason, setReason] = useState("all");
  const [pendingRemove, setPendingRemove] = useState<SuppressionRow | null>(null);

  const list = useQuery({
    queryKey: ["outreach-suppressions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("outreach_suppressions")
        .select("id, email, reason, source, created_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as SuppressionRow[];
    },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.from("outreach_suppressions").delete().eq("id", id).select("id");
      if (error) throw error;
      const failed = unconfirmedWriteMessage(data, "removal");
      if (failed) throw new Error(failed);
    },
    onSuccess: () => toast.success("Address removed from the suppression list"),
    onError: (e: Error) => toast.error(e.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["outreach-suppressions"] }),
  });

  const rows = useMemo(() => filterSuppressions(list.data ?? [], query, reason), [list.data, query, reason]);
  const total = list.data?.length ?? 0;

  return (
    <AppLayout>
      <div className="flex flex-col h-full overflow-hidden">
        <PageHeader
          icon={Ban}
          title="Suppression List"
          description="Addresses outreach will never email or enrol again"
          color="warning"
        />

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-40 flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <Input aria-label="Search suppressed addresses" className="pl-9" placeholder="Email address" value={query} onChange={e => setQuery(e.target.value)} />
            </div>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger className="w-44" aria-label="Reason"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All reasons</SelectItem>
                {SUPPRESSION_REASONS.map(r => <SelectItem key={r} value={r}>{suppressionReasonLabel(r)}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button variant="outline" size="icon" aria-label="Refresh suppression list" title="Refresh" onClick={() => list.refetch()}>
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>

          {list.isError ? (
            <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">
              <AlertCircle className="h-4 w-4" />{(list.error as Error).message}
              <Button variant="link" onClick={() => list.refetch()}>Retry</Button>
            </div>
          ) : list.isLoading ? (
            <div role="status" className="py-12 text-center text-sm text-muted-foreground">Loading suppression list…</div>
          ) : total === 0 ? (
            <EmptyState icon={Ban} title="No suppressed addresses" description="Opt-outs, unsubscribe replies and spam complaints appear here." />
          ) : (
            <>
              <p className="text-xs text-muted-foreground" role="status">{rows.length} of {total} address{total === 1 ? "" : "es"}</p>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Email</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>Source</TableHead>
                      <TableHead>Added</TableHead>
                      {isAdmin && <TableHead><span className="sr-only">Actions</span></TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map(r => (
                      <TableRow key={r.id}>
                        <TableCell className="max-w-72 break-all font-medium">{r.email}</TableCell>
                        <TableCell className="text-sm">{suppressionReasonLabel(r.reason)}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">{suppressionSourceLabel(r.source)}</TableCell>
                        <TableCell className="text-xs whitespace-nowrap">{format(new Date(r.created_at), "MMM d, yyyy HH:mm")}</TableCell>
                        {isAdmin && (
                          <TableCell>
                            <Button size="icon" variant="ghost" aria-label={`Remove ${r.email} from the suppression list`} title="Remove" disabled={remove.isPending} onClick={() => setPendingRemove(r)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </div>

        <AlertDialog open={!!pendingRemove} onOpenChange={o => { if (!o) setPendingRemove(null); }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove {pendingRemove?.email}?</AlertDialogTitle>
              <AlertDialogDescription>
                Outreach will be able to email this address again and enrol it as a new contact. Only do this if the person has
                asked to be contacted. A contact row already marked opted out stays opted out.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={() => { if (pendingRemove) remove.mutate(pendingRemove.id); setPendingRemove(null); }}
              >
                Remove
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AppLayout>
  );
}
