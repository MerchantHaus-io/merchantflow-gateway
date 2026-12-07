import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Archive, Loader2, AlertTriangle, ShieldAlert } from "lucide-react";
import { toast } from "sonner";

type CloseReason = "standard" | "fraud";
type FundHandling = "hold" | "release_net_reserve" | "escalate_risk";

const FUND_HANDLING_LABEL: Record<FundHandling, string> = {
  hold: "Hold all funds pending Risk review",
  release_net_reserve: "Release net of reserve",
  escalate_risk: "Escalate to Risk to decide",
};

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accountId: string;
  accountName: string;
  nmiMerchantId?: string | null;
  /** True when every live opportunity on the account is gateway-only (no processing). */
  gatewayOnly?: boolean;
  onClosed?: () => void;
}

export const CloseAccountDialog = ({
  open,
  onOpenChange,
  accountId,
  accountName,
  nmiMerchantId,
  gatewayOnly = false,
  onClosed,
}: Props) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [reason, setReason] = useState<CloseReason>("standard");
  const [note, setNote] = useState("");
  const [closeOnNmi, setCloseOnNmi] = useState(!!nmiMerchantId);
  const [caseId, setCaseId] = useState("");
  const [fundHandling, setFundHandling] = useState<FundHandling>("hold");
  const [processorNotified, setProcessorNotified] = useState(false);
  const [processorRef, setProcessorRef] = useState("");
  const [fraudConfirmed, setFraudConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isFraud = reason === "fraud";

  const resetForm = () => {
    setReason("standard");
    setNote("");
    setCloseOnNmi(!!nmiMerchantId);
    setCaseId("");
    setFundHandling("hold");
    setProcessorNotified(false);
    setProcessorRef("");
    setFraudConfirmed(false);
  };

  // Fresh form every time the dialog opens.
  useEffect(() => {
    if (open) resetForm();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const canSubmit = isFraud
    ? caseId.trim().length > 0 && fraudConfirmed && (!gatewayOnly || processorNotified)
    : note.trim().length >= 5;

  const buildFraudNote = () => {
    const parts = [
      `Confirmed fraud closure. Case ${caseId.trim()}.`,
      gatewayOnly
        ? `Gateway only: settlement is with the merchant's processor, who has been notified${processorRef.trim() ? ` (ref ${processorRef.trim()})` : ""}.`
        : `Fund handling: ${FUND_HANDLING_LABEL[fundHandling]}.`,
    ];
    if (note.trim()) parts.push(`Notes: ${note.trim()}`);
    return parts.join(" ");
  };

  const handleClose = async () => {
    if (!user || !canSubmit) return;
    setSubmitting(true);
    try {
      const closerEmail = user.email || "";
      const closedAt = new Date().toISOString();
      const closureNote = isFraud ? buildFraudNote() : note;

      // 1. Archive all opportunities for this account
      const { data: opps, error: oppsErr } = await supabase
        .from("opportunities")
        .select("id")
        .eq("account_id", accountId);
      if (oppsErr) throw oppsErr;

      for (const opp of opps ?? []) {
        await supabase
          .from("opportunities")
          .update({
            status: "archived",
            outcome_notes: closureNote,
            outcome_closed_at: closedAt,
            outcome_closed_by: closerEmail,
            ...(isFraud ? { outcome_reason: "confirmed_fraud" } : {}),
          })
          .eq("id", opp.id);

        await supabase.from("activities").insert({
          opportunity_id: opp.id,
          type: "archived",
          description: isFraud
            ? `Account closed for confirmed fraud from Live & Billing. ${closureNote}`
            : `Account archived from Live & Billing. Note: ${closureNote}`,
          user_email: closerEmail,
          user_id: user.id,
        });
      }

      // 2. Log on the account-level interaction timeline
      await supabase.from("client_interactions").insert({
        account_id: accountId,
        subject: isFraud
          ? `Account closed for confirmed fraud — ${accountName}`
          : `Account closed — ${accountName}`,
        interaction_type: "note",
        channel: "internal",
        notes: closureNote,
        status: "closed",
        outcome: isFraud ? "closed_fraud" : "archived",
        created_by: user.id,
        created_by_email: closerEmail,
      });

      // 3. Push close to NMI gateway. Mandatory for fraud, optional otherwise.
      let nmiResult: { ok: boolean; message?: string } | null = null;
      if (nmiMerchantId && (isFraud || closeOnNmi)) {
        try {
          const { data, error } = await supabase.functions.invoke("nmi-close-gateway", {
            body: { gateway_id: nmiMerchantId, reason: closureNote },
          });
          if (error) {
            nmiResult = { ok: false, message: error.message };
          } else {
            nmiResult = { ok: !!data?.ok, message: data?.message };
          }
        } catch (err) {
          nmiResult = { ok: false, message: (err as Error).message };
        }
      }

      if (isFraud) {
        if (nmiResult && !nmiResult.ok) {
          toast.error(
            `Account closed for fraud, but the NMI gateway is still active (${nmiResult.message || "unknown error"}). Deactivate it on NMI now.`,
            { duration: 15000 },
          );
        } else if (!nmiMerchantId) {
          toast.warning(
            `Account closed for fraud. Case ${caseId.trim()} logged. No NMI merchant ID is linked, so deactivate the gateway manually.`,
            { duration: 15000 },
          );
        } else {
          toast.success(
            gatewayOnly
              ? `Account closed for fraud. Gateway deactivated, case ${caseId.trim()} logged. Settlement is with the processor.`
              : `Account closed for fraud. Gateway deactivated, case ${caseId.trim()} logged.`,
          );
        }
      } else if (nmiResult?.ok) {
        toast.success("Account archived · NMI gateway deactivated");
      } else if (nmiResult && !nmiResult.ok) {
        toast.warning(`Account archived. NMI gateway close failed: ${nmiResult.message || "unknown error"}`);
      } else {
        toast.success("Account archived");
      }

      await queryClient.invalidateQueries({ queryKey: ["live-billing-opportunities"] });
      await queryClient.invalidateQueries({ queryKey: ["live-account-detail", accountId] });
      onOpenChange(false);
      resetForm();
      onClosed?.();
    } catch (err) {
      toast.error(`Failed to close account: ${(err as Error).message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!submitting) onOpenChange(o); }}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isFraud ? (
              <ShieldAlert className="h-5 w-5 text-destructive" />
            ) : (
              <Archive className="h-5 w-5 text-destructive" />
            )}
            {isFraud ? "Close live account for confirmed fraud?" : "Close & Archive Account"}
          </DialogTitle>
          <DialogDescription>
            {isFraud ? (
              <>
                <span className="font-medium text-foreground">{accountName}</span> is live and billing
                {gatewayOnly ? " (gateway only)" : ""}. Closing will immediately:
              </>
            ) : (
              <>
                Archiving <span className="font-medium text-foreground">{accountName}</span> removes it from Live &amp; Billing and stamps a closure note on every linked opportunity.
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1">
          <div className="space-y-2">
            <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Reason for closing
            </Label>
            <RadioGroup
              value={reason}
              onValueChange={(v) => setReason(v as CloseReason)}
              className="grid grid-cols-2 gap-2"
            >
              <Label
                htmlFor="reason-standard"
                className="flex items-center gap-2 rounded-lg border border-border p-3 cursor-pointer has-[:checked]:border-foreground"
              >
                <RadioGroupItem id="reason-standard" value="standard" />
                <span className="text-sm">Standard closure</span>
              </Label>
              <Label
                htmlFor="reason-fraud"
                className="flex items-center gap-2 rounded-lg border border-border p-3 cursor-pointer has-[:checked]:border-destructive"
              >
                <RadioGroupItem id="reason-fraud" value="fraud" />
                <span className="text-sm">Confirmed fraud</span>
              </Label>
            </RadioGroup>
          </div>

          {isFraud ? (
            <>
              <ul className="list-disc pl-5 space-y-1 text-sm">
                {gatewayOnly ? (
                  <>
                    <li>Deactivate the NMI gateway and stop new transactions</li>
                    <li>Cancel gateway billing</li>
                    <li>Archive every linked opportunity and remove it from Live &amp; Billing</li>
                  </>
                ) : (
                  <>
                    <li>Deactivate the NMI gateway and stop all processing</li>
                    <li>Cancel billing and pending transactions</li>
                    <li>Apply the fund handling chosen below</li>
                    <li>Archive every linked opportunity and remove it from Live &amp; Billing</li>
                  </>
                )}
              </ul>
              <p className="text-sm font-semibold text-destructive">This can't be undone.</p>

              {gatewayOnly && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
                  <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                  <p className="text-xs leading-relaxed">
                    <span className="font-semibold">Gateway only: we don't hold this merchant's funds.</span>{" "}
                    Settlement is with their processor. Ask the processor to freeze funds before you close, or the merchant may still be paid out.
                  </p>
                </div>
              )}

              {!nmiMerchantId && (
                <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/30 p-3">
                  <AlertTriangle className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    No NMI merchant ID is linked, so the gateway can't be deactivated from here. Use <span className="font-medium">Link Gateway</span> first, or deactivate it on NMI manually.
                  </p>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="fraud-case-id" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Fraud case ID <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="fraud-case-id"
                  autoFocus
                  value={caseId}
                  onChange={(e) => setCaseId(e.target.value)}
                  className="font-mono"
                />
              </div>

              {gatewayOnly ? (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="processor-ref" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Processor notification reference
                    </Label>
                    <Input
                      id="processor-ref"
                      value={processorRef}
                      onChange={(e) => setProcessorRef(e.target.value)}
                      placeholder="Ticket or email reference (optional)"
                    />
                  </div>
                  <div className="flex items-start gap-2">
                    <Checkbox
                      id="processor-notified"
                      checked={processorNotified}
                      onCheckedChange={(c) => setProcessorNotified(c === true)}
                      className="mt-0.5"
                    />
                    <Label htmlFor="processor-notified" className="text-sm font-normal leading-snug cursor-pointer">
                      I've told the merchant's processor about the fraud and asked them to freeze settlement
                    </Label>
                  </div>
                </>
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="fund-handling" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Fund handling
                  </Label>
                  <Select value={fundHandling} onValueChange={(v) => setFundHandling(v as FundHandling)}>
                    <SelectTrigger id="fund-handling">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(FUND_HANDLING_LABEL) as FundHandling[]).map((k) => (
                        <SelectItem key={k} value={k}>{FUND_HANDLING_LABEL[k]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="close-note" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Notes
                </Label>
                <Textarea
                  id="close-note"
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Optional"
                />
              </div>

              <div className="flex items-start gap-2">
                <Checkbox
                  id="fraud-confirmed"
                  checked={fraudConfirmed}
                  onCheckedChange={(c) => setFraudConfirmed(c === true)}
                  className="mt-0.5"
                />
                <Label htmlFor="fraud-confirmed" className="text-sm font-normal leading-snug cursor-pointer">
                  I confirm this fraud has been verified and approved per policy
                </Label>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="close-note" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Closure Note <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  id="close-note"
                  autoFocus
                  rows={4}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Reason for closing this account (e.g. merchant requested cancellation, switched processors, business closed)…"
                />
              </div>

              {nmiMerchantId ? (
                <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
                  <Checkbox
                    id="close-nmi"
                    checked={closeOnNmi}
                    onCheckedChange={(c) => setCloseOnNmi(c === true)}
                    className="mt-0.5"
                  />
                  <div className="space-y-1">
                    <Label htmlFor="close-nmi" className="text-xs font-medium cursor-pointer">
                      Also deactivate NMI gateway <span className="font-mono text-muted-foreground">({nmiMerchantId})</span>
                    </Label>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      Sends a deactivation request to NMI's Affiliate Boarding API. Failure here will not block the archive.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/30 p-3">
                  <AlertTriangle className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    No NMI merchant ID linked — closure is internal only. Use <span className="font-medium">Link Gateway</span> first if you also need to deactivate it on NMI.
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
            {isFraud ? "Keep account live" : "Cancel"}
          </Button>
          <Button variant="destructive" onClick={handleClose} disabled={submitting || !canSubmit} className="gap-1.5">
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : isFraud ? (
              <ShieldAlert className="h-4 w-4" />
            ) : (
              <Archive className="h-4 w-4" />
            )}
            {isFraud ? "Close account for fraud" : "Close & Archive"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
