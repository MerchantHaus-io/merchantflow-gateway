import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useUserRole } from "@/hooks/useUserRole";
import { AppLayout } from "@/components/AppLayout";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { AlertCircle, ArrowLeft, Ban, Plus, Search, Trash2 } from "lucide-react";
import { filterSuppressions, isAlreadySuppressedError, normalizeSuppressionEmail } from "@/lib/outreachSuppressionList";

type Suppression = { id: string; email: string; reason: string; source: string; created_at: string };

/** Rows loaded per visit. If the list ever reaches this, the page says so rather than silently truncating. */
const LIST_LIMIT = 1000;

export default function OutreachSuppressions() {
  const queryClient = useQueryClient();
  const { isAdmin } = useUserRole();
  const [search, setSearch] = useState("");
  const [email, setEmail] = useState("");
  const [pendingRemove, setPendingRemove] = useState<Suppression | null>(null);

  const list = useQuery({
    queryKey: ["outreach-suppressions", "list"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("outreach_suppressions")
        .select("id, email, reason, source, created_at")
        .order("created_at", { ascending: false })
        .limit(LIST_LIMIT);
      if (error) throw error;
      return data as Suppression[];
    },
  });
  const rows = useMemo(() => list.data ?? [], [list.data]);
  const visible = useMemo(() => filterSuppressions(rows, search), [rows, search]);
  const normalized = normalizeSuppressionEmail(email);

  const add = useMutation({
    mutationFn: async (address: string) => {
      // tenant_id defaults in the DB and created_by is set by trigger, so neither is sent.
      const { error } = await supabase.from("outreach_suppressions").insert({ email: address, reason: "manual", source: "manual" });
      if (error) {
        if (isAlreadySuppressedError(error)) return "exists" as const;
        throw error;
      }
      return "added" as const;
    },
    onSuccess: (result, address) => {
      queryClient.invalidateQueries({ queryKey: ["outreach-suppressions"] });
      setEmail("");
      if (result === "exists") toast.info(`${address} is already suppressed`);
      else toast.success(`${address} added to the suppression list`);
    },
    onError: (e: Error) => toast.error(e.message || "Could not add the address"),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.from("outreach_suppressions").delete().eq("id", id).select("id");
      if (error) throw error;
      // RLS returns 0 rows (not an error) for non-admins; never report a false success.
      if (!data?.length) throw new Error("This address could not be removed. Only admins can remove suppressions.");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["outreach-suppressions"] });
      toast.success("Address removed from the suppression list");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AppLayout>
      <div className="flex flex-col h-full overflow-hidden">
        <PageHeader
          icon={Ban}
          title="Suppression List"
          description="Addresses outreach will never contact"
          color="warning"
          actions={
            <Button asChild size="sm" variant="outline" className="gap-1.5">
              <Link to="/outreach"><ArrowLeft className="h-4 w-4" />Sequences</Link>
            </Button>
          }
        />

        <AlertDialog open={!!pendingRemove} onOpenChange={o => { if (!o) setPendingRemove(null); }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="break-words">Remove {pendingRemove?.email}?</AlertDialogTitle>
              <AlertDialogDescription>
                Removing this address allows outreach to be sent to it again. Contacts already marked opted out stay excluded from sequences.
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

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          <form
            className="flex flex-col gap-2 sm:flex-row sm:items-end"
            onSubmit={e => { e.preventDefault(); if (normalized && !add.isPending) add.mutate(normalized); }}
          >
            <div className="min-w-0 flex-1">
              <Label htmlFor="suppression-email" className="text-xs">Add address</Label>
              <Input
                id="suppression-email" type="email" inputMode="email" autoComplete="off" className="mt-1"
                placeholder="name@company.com" value={email} onChange={e => setEmail(e.target.value)}
                aria-invalid={!!email.trim() && !normalized}
              />
            </div>
            <Button type="submit" className="gap-1.5" disabled={!normalized || add.isPending}>
              <Plus className="h-4 w-4" />{add.isPending ? "Adding…" : "Suppress"}
            </Button>
          </form>
          {!!email.trim() && !normalized && <p className="text-xs text-destructive -mt-3">Enter a valid email address.</p>}

          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input aria-label="Search suppression list" className="pl-9" placeholder="Email, reason or source" value={search} onChange={e => setSearch(e.target.value)} />
          </div>

          {list.isError ? (
            <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">
              <AlertCircle className="h-4 w-4" />{list.error instanceof Error ? list.error.message : "Could not load the suppression list"}
              <Button variant="link" onClick={() => list.refetch()}>Retry</Button>
            </div>
          ) : list.isLoading ? (
            <div className="py-12 text-center text-muted-foreground" role="status">Loading suppression list…</div>
          ) : rows.length === 0 ? (
            <EmptyState icon={Ban} title="No suppressed addresses" description="Opted-out contacts, unsubscribes and addresses you add here are never contacted." />
          ) : (
            <>
              <p className="text-xs text-muted-foreground">
                {visible.length} of {rows.length} shown
                {rows.length >= LIST_LIMIT && ` · only the newest ${LIST_LIMIT} are loaded; search covers those only`}
              </p>
              {visible.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">No addresses match “{search}”.</p>
              ) : (
                <ul className="divide-y divide-border rounded-md border border-border">
                  {visible.map(r => (
                    <li key={r.id} className="flex items-start gap-3 p-3 sm:items-center">
                      <div className="min-w-0 flex-1 sm:grid sm:grid-cols-[minmax(0,1fr)_auto_auto_auto] sm:items-center sm:gap-4">
                        <p className="font-medium text-sm break-all">{r.email}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground sm:contents">
                          <Badge variant="outline" className="capitalize">{r.reason.replace(/_/g, " ")}</Badge>
                          <span>{r.source}</span>
                          <span className="whitespace-nowrap">{format(new Date(r.created_at), "MMM d, yyyy")}</span>
                        </div>
                      </div>
                      {isAdmin && (
                        <Button
                          size="icon" variant="ghost" className="h-8 w-8 shrink-0 text-destructive"
                          aria-label={`Remove ${r.email} from suppression list`} title="Remove from suppression list"
                          disabled={remove.isPending} onClick={() => setPendingRemove(r)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
