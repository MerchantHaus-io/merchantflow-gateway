import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { 
  ArrowLeft,
  Building2,
  User,
  Briefcase,
  FileText,
  Activity,
  Pencil,
  X,
  Trash2,
  MessageSquare,
  Skull,
  ClipboardList,
  ListChecks,
  Zap,
  Send,
  CreditCard,
  Calendar,
  Clock,
  Mail,
  RotateCcw,
  Phone,
  Download,
  Copy
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { cleanContactField, DealIsWonError, markDealDead } from "@/lib/dealWrites";
import { toast } from "sonner";
import { useUserRole } from "@/hooks/useUserRole";
import { useAuth } from "@/contexts/AuthContext";
import type { DocumentRow } from "@/types/db";
import { useTasks } from "@/contexts/TasksContext";
import { cn } from "@/lib/utils";
import { 
  Opportunity, 
  STAGE_CONFIG, 
  OpportunityStage,
  TEAM_MEMBERS,
  getServiceType,
  migrateStage,
  GATEWAY_ONLY_PIPELINE_STAGES,
} from "@/types/opportunity";
import ThemeToggle from "@/components/ThemeToggle";
import ActivitiesTab from "@/components/ActivitiesTab";
import { StatusBlockerPanel } from "@/components/opportunity-detail/StatusBlockerPanel";
import { StagePath } from "@/components/opportunity-detail/StagePath";
import { ApplicationProgress } from "@/components/opportunity-detail/ApplicationProgress";
import { OpportunityTasks } from "@/components/opportunity-detail/OpportunityTasks";
import { NotesSection } from "@/components/opportunity-detail/NotesSection";
import GameSplash from "@/components/GameSplash";
import { ClickToCall } from "@/components/ClickToCall";
import { CommunicationLogPanel } from "@/components/CommunicationLogPanel";
import { useAutoSave } from "@/hooks/useAutoSave";
import { AutoSaveIndicator } from "@/components/AutoSaveIndicator";
import { PortalActivationDialog } from "@/components/opportunity-detail/PortalActivationDialog";
import { scopingLink } from "@/config/scopingFields";
import { KurvSubmitDialog } from "@/components/kurv/KurvSubmitDialog";
import { PricingBadges } from "@/components/PricingBadges";


// Helper components
const InfoItem = ({ label, value }: { label: string; value?: string | null }) => (
  <div className="space-y-1">
    <p className="text-xs text-muted-foreground">{label}</p>
    <p className="text-sm font-medium">{value || '-'}</p>
  </div>
);

const EditField = ({ 
  label, 
  value, 
  onChange, 
  type = "text" 
}: { 
  label: string; 
  value: string; 
  onChange: (v: string) => void; 
  type?: string;
}) => (
  <div className="space-y-1">
    <Label className="text-xs">{label}</Label>
    <Input 
      type={type} 
      value={value} 
      onChange={(e) => onChange(e.target.value)}
      className="h-8"
    />
  </div>
);

// Emails component - shows client_interactions of type email for the account
const EmailsSection = ({ accountId, opportunityId }: { accountId: string; opportunityId?: string }) => {
  type EmailRow = {
    id: string;
    source: 'interaction' | 'gmail';
    subject: string | null;
    from: string;
    to: string;
    toName: string;
    body: string;
    status: string | null;
    date: string | null;
    channel: string | null;
    resolution: string | null;
  };
  const [emails, setEmails] = useState<EmailRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    const fetchEmails = async () => {
      setLoading(true);

      const { data: interactions } = await supabase
        .from('client_interactions')
        .select('*')
        .eq('account_id', accountId)
        .in('interaction_type', ['email', 'note'])
        .or('outcome.eq.sent,outcome.eq.received,outcome.eq.delivered,interaction_type.eq.email')
        .order('created_at', { ascending: false })
        .limit(50);

      const { data: syncedEmails } = await supabase
        .from('synced_emails')
        .select('*')
        .eq('matched_account_id', accountId)
        .order('received_at', { ascending: false })
        .limit(100);

      const merged: any[] = [];

      for (const i of interactions || []) {
        merged.push({
          id: i.id,
          source: 'interaction',
          subject: i.subject,
          from: i.created_by_email || 'Team',
          to: i.contact_email || '',
          toName: i.contact_name || '',
          body: i.notes || '',
          status: i.outcome || i.status,
          date: i.created_at,
          channel: i.channel,
          resolution: i.resolution,
        });
      }

      for (const s of syncedEmails || []) {
        merged.push({
          id: `synced-${s.id}`,
          source: 'gmail',
          subject: s.subject || '(no subject)',
          from: s.from_name ? `${s.from_name} <${s.from_email}>` : s.from_email,
          to: (s.to_emails || []).join(', '),
          toName: '',
          body: s.body_text || s.snippet || '',
          status: s.from_email?.endsWith('@merchanthaus.io') ? 'sent' : 'received',
          date: s.received_at,
          channel: 'gmail',
          resolution: null,
        });
      }

      merged.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setEmails(merged);
      setLoading(false);
    };
    fetchEmails();
  }, [accountId]);

  if (loading) return <div className="space-y-2"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></div>;

  if (emails.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <Mail className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">No email history yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-2 max-h-[500px] overflow-y-auto">
      {emails.map((e) => {
        const isExpanded = expandedId === e.id;
        const isGmail = e.source === 'gmail';
        return (
          <div
            key={e.id}
            className={cn(
              "border rounded-lg transition-colors cursor-pointer",
              isExpanded ? "bg-muted/50" : "hover:bg-muted/30"
            )}
            onClick={() => setExpandedId(isExpanded ? null : e.id)}
          >
            <div className="p-3 space-y-1">
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <span className="text-sm font-medium truncate flex-1">{e.subject}</span>
                <div className="flex items-center gap-1">
                  {isGmail && (
                    <Badge variant="outline" className="text-[9px] px-1">Gmail</Badge>
                  )}
                  <Badge variant={e.status === 'sent' || e.status === 'delivered' ? 'secondary' : 'outline'} className="text-[10px]">
                    {e.status}
                  </Badge>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                {e.status === 'sent' || e.status === 'delivered' ? 'To' : 'From'}: {e.toName || e.to || e.from}
              </p>
              {!isExpanded && e.body && <p className="text-xs text-muted-foreground truncate">{e.body.slice(0, 120)}</p>}
              <div className="flex items-center gap-1">
                <p className="text-[11px] text-muted-foreground">
                  {formatDistanceToNow(new Date(e.date), { addSuffix: true })}
                </p>
                {!isExpanded && <span className="text-[10px] text-primary">▸ click to read</span>}
              </div>
            </div>

            {isExpanded && (
              <div className="px-3 pb-3 border-t pt-2 space-y-3">
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-0.5">From</p>
                  <p className="text-sm">{e.from}</p>
                </div>
                {e.to && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-0.5">To</p>
                    <p className="text-sm">{e.to}</p>
                  </div>
                )}
                {e.body && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-0.5">Content</p>
                    <p className="text-sm whitespace-pre-wrap leading-relaxed">{e.body}</p>
                  </div>
                )}
                {e.resolution && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-0.5">Resolution</p>
                    <p className="text-sm whitespace-pre-wrap">{e.resolution}</p>
                  </div>
                )}
                {e.channel && (
                  <p className="text-[11px] text-muted-foreground">Channel: {e.channel}</p>
                )}
                <p className="text-[11px] text-muted-foreground">
                  {format(new Date(e.date), 'PPpp')}
                </p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

// Documents component
const DocumentsSection = ({ opportunityId }: { opportunityId: string }) => {
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDownloadingAll, setIsDownloadingAll] = useState(false);
  const [isDeletingAll, setIsDeletingAll] = useState(false);
  const [showDeleteAllDialog, setShowDeleteAllDialog] = useState(false);

  useEffect(() => {
    const fetchDocs = async () => {
      const { data } = await supabase
        .from('documents')
        .select('*')
        .eq('opportunity_id', opportunityId)
        .order('created_at', { ascending: false });
      setDocuments(data || []);
      setLoading(false);
    };
    fetchDocs();
  }, [opportunityId]);

  const handleDownloadAll = async () => {
    if (documents.length === 0) return;
    setIsDownloadingAll(true);

    for (const doc of documents) {
      try {
        const { data, error } = await supabase.storage
          .from('opportunity-documents')
          .download(doc.file_path);

        if (error || !data) {
          toast.error(`Failed to download ${doc.file_name}`);
          continue;
        }

        const url = URL.createObjectURL(data);
        const link = document.createElement('a');
        link.href = url;
        link.download = doc.file_name;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        await new Promise((r) => setTimeout(r, 300));
      } catch {
        toast.error(`Failed to download ${doc.file_name}`);
      }
    }

    setIsDownloadingAll(false);
    toast.success('Downloads complete');
  };

  const handleDeleteAll = async () => {
    if (documents.length === 0) return;
    setIsDeletingAll(true);
    const deletedIds: string[] = [];
    let failed = 0;

    for (const doc of documents) {
      try {
        const { error: storageError } = await supabase.storage
          .from('opportunity-documents')
          .remove([doc.file_path]);
        if (storageError) {
          console.warn('Storage removal failed for', doc.file_name, storageError);
        }
        const { error: dbError } = await supabase
          .from('documents')
          .delete()
          .eq('id', doc.id);
        if (dbError) {
          failed++;
          continue;
        }
        deletedIds.push(doc.id);
      } catch {
        failed++;
      }
    }

    setDocuments((prev) => prev.filter((d) => !deletedIds.includes(d.id)));
    setIsDeletingAll(false);
    setShowDeleteAllDialog(false);
    if (deletedIds.length > 0) toast.success(`${deletedIds.length} document(s) deleted`);
    if (failed > 0) toast.error(`Failed to delete ${failed} document(s)`);
  };

  if (loading) return <Skeleton className="h-20 w-full" />;

  if (documents.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p>No documents uploaded yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex justify-end gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowDeleteAllDialog(true)}
          disabled={isDeletingAll || isDownloadingAll}
          className="text-destructive hover:text-destructive hover:bg-destructive/10"
        >
          <Trash2 className="h-4 w-4 mr-1" />
          Delete all
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={handleDownloadAll}
          disabled={isDownloadingAll}
        >
          <Download className="h-4 w-4 mr-1" />
          {isDownloadingAll ? 'Downloading...' : 'Download all'}
        </Button>
      </div>
      {documents.map((doc) => (
        <div key={doc.id} className="flex items-center justify-between p-3 border rounded-lg">
          <div className="flex items-center gap-3">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">{doc.file_name}</p>
              <p className="text-xs text-muted-foreground">{doc.document_type || 'Unassigned'}</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={async () => {
              try {
                const { data, error } = await supabase.storage
                  .from('opportunity-documents')
                  .download(doc.file_path);
                if (error || !data) {
                  toast.error(`Failed to download ${doc.file_name}`);
                  return;
                }
                const url = URL.createObjectURL(data);
                const link = document.createElement('a');
                link.href = url;
                link.download = doc.file_name;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(url);
              } catch {
                toast.error(`Failed to download ${doc.file_name}`);
              }
            }}>
              <Download className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive"
              onClick={async () => {
                if (!confirm(`Delete "${doc.file_name}"? This cannot be undone.`)) return;
                try {
                  const { error: storageError } = await supabase.storage
                    .from('opportunity-documents')
                    .remove([doc.file_path]);
                  if (storageError) {
                    console.warn('Storage removal failed:', storageError);
                  }
                  const { error: dbError } = await supabase
                    .from('documents')
                    .delete()
                    .eq('id', doc.id);
                  if (dbError) {
                    toast.error('Failed to delete document');
                    return;
                  }
                  setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
                  toast.success('Document deleted');
                } catch {
                  toast.error('Failed to delete document');
                }
              }}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ))}

      <AlertDialog open={showDeleteAllDialog} onOpenChange={setShowDeleteAllDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete all documents?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove {documents.length} document(s) from this opportunity, including the files in storage. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setShowDeleteAllDialog(false)} disabled={isDeletingAll}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteAll}
              disabled={isDeletingAll}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeletingAll ? 'Deleting...' : 'Delete all'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

const OpportunityDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAdmin } = useUserRole();
  const { user } = useAuth();
  const { getTasksForOpportunity } = useTasks();
  
  const [opportunity, setOpportunity] = useState<Opportunity | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [showDeadDialog, setShowDeadDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showDeathSplash, setShowDeathSplash] = useState(false);
  const [reactivateConfirm, setReactivateConfirm] = useState<{ assignee: string } | null>(null);
  const [showPipelineSwitch, setShowPipelineSwitch] = useState(false);
  const [showActivationDialog, setShowActivationDialog] = useState(false);
  const [showKurvDialog, setShowKurvDialog] = useState(false);
  // Form state
  const [accountName, setAccountName] = useState("");
  const [website, setWebsite] = useState("");
  const [address1, setAddress1] = useState("");
  const [address2, setAddress2] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [zip, setZip] = useState("");
  const [country, setCountry] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [fax, setFax] = useState("");
  const [username, setUsername] = useState("");
  const [referralSource, setReferralSource] = useState("");
  const [timezone, setTimezone] = useState("");
  const [language, setLanguage] = useState("");

  const formData = useMemo(() => ({
    accountName, website, address1, address2, city, state, zip, country,
    firstName, lastName, email, phone, fax,
    username, referralSource, timezone, language,
  }), [accountName, website, address1, address2, city, state, zip, country,
      firstName, lastName, email, phone, fax, username, referralSource, timezone, language]);

  const fetchOpportunity = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    
    const { data, error } = await supabase
      .from('opportunities')
      .select(`
        *,
        account:accounts(*),
        contact:contacts(*),
        wizard_state:onboarding_wizard_states(*)
      `)
      .eq('id', id)
      .single();

    if (error) {
      toast.error("Failed to load opportunity");
      navigate('/opportunities');
      return;
    }

    const mapped = {
      ...data,
      stage: migrateStage(data.stage),
      wizard_state: Array.isArray(data.wizard_state) ? data.wizard_state[0] : data.wizard_state,
    };
    setOpportunity(mapped as Opportunity);
    setLoading(false);
  }, [id, navigate]);

  useEffect(() => {
    fetchOpportunity();

    // Subscribe to real-time changes for this opportunity
    if (!id) return;
    
    const channel = supabase
      .channel(`opportunity-detail-${id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'opportunities',
          filter: `id=eq.${id}`,
        },
        (payload) => {
          console.log('Realtime opportunity update:', payload);
          setOpportunity(prev => {
            if (!prev) return prev;
            return {
              ...prev,
              stage: migrateStage(payload.new.stage) as OpportunityStage,
              status: payload.new.status as 'active' | 'dead' | 'won' | undefined,
              assigned_to: payload.new.assigned_to,
              sla_status: payload.new.sla_status,
              stage_entered_at: payload.new.stage_entered_at,
              updated_at: payload.new.updated_at,
            };
          });
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'opportunities',
          filter: `id=eq.${id}`,
        },
        () => {
          toast.info("This opportunity was deleted");
          navigate('/opportunities');
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchOpportunity, id, navigate]);

  const account = opportunity?.account;
  const contact = opportunity?.contact;
  const stageConfig = opportunity ? (STAGE_CONFIG[opportunity.stage as OpportunityStage] ?? STAGE_CONFIG.application_prep) : STAGE_CONFIG.discovery;
  const wizardState = opportunity?.wizard_state;
  const relatedTasks = useMemo(
    () => (opportunity ? getTasksForOpportunity(opportunity.id) : []),
    [getTasksForOpportunity, opportunity]
  );
  const serviceType = opportunity ? getServiceType(opportunity) : 'processing';

  const startEditing = () => {
    setAccountName(account?.name || "");
    setWebsite(account?.website || "");
    setAddress1(account?.address1 || "");
    setAddress2(account?.address2 || "");
    setCity(account?.city || "");
    setState(account?.state || "");
    setZip(account?.zip || "");
    setCountry(account?.country || "");
    setFirstName(contact?.first_name || "");
    setLastName(contact?.last_name || "");
    setEmail(contact?.email || "");
    setPhone(contact?.phone || "");
    setFax(contact?.fax || "");
    setUsername(opportunity?.username || "");
    setReferralSource(opportunity?.referral_source || "");
    setTimezone(opportunity?.timezone || "");
    setLanguage(opportunity?.language || "");
    setIsEditing(true);
  };

  const handleAutoSave = useCallback(async (data: typeof formData) => {
    if (!opportunity) return;
    
    if (account) {
      await supabase
        .from('accounts')
        .update({
          name: data.accountName,
          website: data.website || null,
          address1: data.address1 || null,
          address2: data.address2 || null,
          city: data.city || null,
          state: data.state || null,
          zip: data.zip || null,
          country: data.country || null,
        })
        .eq('id', account.id);
    }

    if (contact) {
      await supabase
        .from('contacts')
        .update({
          first_name: cleanContactField('first_name', data.firstName),
          last_name: cleanContactField('last_name', data.lastName),
          email: cleanContactField('email', data.email),
          phone: cleanContactField('phone', data.phone),
          fax: cleanContactField('fax', data.fax),
        })
        .eq('id', contact.id);
    }

    await supabase
      .from('opportunities')
      .update({
        username: data.username || null,
        referral_source: data.referralSource || null,
        timezone: data.timezone || null,
        language: data.language || null,
      })
      .eq('id', opportunity.id);

    fetchOpportunity();
  }, [opportunity, account, contact, fetchOpportunity]);

  const { status: saveStatus, resetInitialData } = useAutoSave({
    data: formData,
    onSave: handleAutoSave,
    delay: 800,
    enabled: isEditing && !!opportunity,
  });

  useEffect(() => {
    if (isEditing) resetInitialData();
  }, [isEditing, resetInitialData]);

  const performOwnerUpdate = async (value: string, isReactivation: boolean) => {
    if (!opportunity) return;
    const newAssignee = value === "unassigned" ? null : value;

    const updatePayload: { assigned_to: string | null; status?: string } = {
      assigned_to: newAssignee,
    };

    if (isReactivation && newAssignee) {
      updatePayload.status = 'active';
    }

    const { error } = await supabase
      .from('opportunities')
      .update(updatePayload)
      .eq('id', opportunity.id);

    if (error) {
      toast.error("Failed to update owner");
      return;
    }

    await supabase.from('activities').insert({
      opportunity_id: opportunity.id,
      type: isReactivation ? 'reactivated' : 'assignment_change',
      description: isReactivation
        ? `Reactivated and assigned to ${newAssignee}`
        : `Reassigned to ${newAssignee || 'Unassigned'}`,
      user_id: user?.id,
      user_email: user?.email,
    });

    setOpportunity(prev => prev ? {
      ...prev,
      assigned_to: newAssignee || undefined,
      ...(isReactivation ? { status: 'active' } : {}),
    } : null);

    toast.success(
      isReactivation
        ? `Reactivated and assigned to ${newAssignee}`
        : `Assigned to ${newAssignee || 'Unassigned'}`
    );
  };

  const handleOwnerChange = (value: string) => {
    if (!opportunity) return;
    const newAssignee = value === "unassigned" ? null : value;

    if (opportunity.status === 'dead' && newAssignee) {
      setReactivateConfirm({ assignee: value });
      return;
    }

    performOwnerUpdate(value, false);
  };

  const confirmReactivation = () => {
    if (!reactivateConfirm) return;
    performOwnerUpdate(reactivateConfirm.assignee, true);
    setReactivateConfirm(null);
  };

  const handleMarkAsDead = async () => {
    if (!opportunity) return;

    // Shared with the pipeline modal (src/lib/dealWrites.ts). This copy used to
    // store stage 'closed_lost' — not a stage — with no outcome, which
    // migrateStage() reads back as Discovery; and it killed the account even
    // when the merchant had other live or won deals.
    try {
      await markDealDead(opportunity, user);
    } catch (error) {
      console.error('Error marking as dead:', error);
      toast.error(error instanceof DealIsWonError ? error.message : "Failed to mark as dead");
      setShowDeadDialog(false);
      return;
    }

    setShowDeadDialog(false);
    setShowDeathSplash(true);
    
    setTimeout(() => {
      setShowDeathSplash(false);
      navigate('/opportunities');
    }, 2000);
  };

  const handleDelete = async () => {
    if (!opportunity) return;
    
    const { error } = await supabase
      .from('opportunities')
      .delete()
      .eq('id', opportunity.id);

    if (error) {
      toast.error("Failed to delete opportunity");
      return;
    }

    toast.success("Opportunity deleted permanently");
    navigate('/opportunities');
  };

  const handleUpdate = (updates: Partial<Opportunity>) => {
    setOpportunity(prev => prev ? { ...prev, ...updates } : null);
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="flex-1 p-6">
          <Skeleton className="h-6 w-48 mb-6" />
          <Skeleton className="h-[600px] w-full" />
        </div>
      </AppLayout>
    );
  }

  if (!opportunity) {
    return (
      <AppLayout>
        <div className="p-4">
          <Button variant="ghost" size="sm" onClick={() => window.history.length > 1 ? navigate(-1) : navigate('/opportunities')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <p className="text-muted-foreground">Opportunity not found</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout
      headerActions={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              await navigator.clipboard.writeText(scopingLink(opportunity.id));
              toast.success("Scoping link copied");
            }}
          >
            <Copy className="h-4 w-4 mr-2" />
            Copy scoping link
          </Button>
          <Button variant="ghost" size="sm" onClick={() => window.history.length > 1 ? navigate(-1) : navigate('/opportunities')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
        </div>
      }
    >
      <div className="flex-1 overflow-auto">
          <div className="container max-w-7xl mx-auto p-6 space-y-6">
            {/* Hero Section */}
            <div className="flex flex-col lg:flex-row gap-6">
              {/* Main Info Card */}
              <Card className="flex-1">
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-4">
                      <div className="bg-primary/10 text-primary p-3 rounded-lg">
                        <Building2 className="h-6 w-6" />
                      </div>
                        <div>
                        <CardTitle className="text-2xl">{account?.name || 'Unknown Business'}</CardTitle>
                        <div className="flex items-center gap-3 mt-2">
                          <Badge
                            className={cn("font-medium border", stageConfig.headerClass)}
                            style={{ borderColor: stageConfig.color }}
                          >
                            {stageConfig.label}
                          </Badge>
                          <PricingBadges
                            pricingPlan={opportunity.pricing_plan}
                            gatewayTier={opportunity.gateway_tier}
                            size="sm"
                          />
                          {opportunity.status === 'dead' && (
                            <div className="flex items-center gap-2">
                              <Badge variant="destructive">Archived</Badge>
                              {opportunity.assigned_to && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 px-2 text-xs"
                                  onClick={() => setReactivateConfirm({ assignee: opportunity.assigned_to as string })}
                                >
                                  <RotateCcw className="h-3 w-3 mr-1" />
                                  Reactivate
                                </Button>
                              )}
                            </div>
                          )}
                          {opportunity.portal_merchant_id && opportunity.stage === 'go_live_ready' && opportunity.status !== 'dead' && (
                            <button
                              onClick={() => setShowActivationDialog(true)}
                              className="text-xs font-semibold text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded hover:bg-amber-500/20 transition-colors flex items-center gap-1"
                            >
                              <Zap className="h-3 w-3" />
                              Pending Activation
                            </button>
                          )}
                          <button
                            onClick={() => setShowPipelineSwitch(true)}
                            className="flex items-center gap-1 text-sm hover:opacity-80 transition-opacity cursor-pointer rounded-md px-2 py-0.5 hover:bg-muted/50"
                          >
                            {serviceType === 'gateway_only' ? (
                              <span className="flex items-center gap-1 text-teal-600 dark:text-teal-400"><Zap className="h-3 w-3" /> Gateway</span>
                            ) : (
                              <span className="flex items-center gap-1 text-indigo-600 dark:text-indigo-400"><CreditCard className="h-3 w-3" /> Processing</span>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                    
                    {/* Actions */}
                    <div className="flex items-center gap-2">
                      {isEditing ? (
                        <>
                          <AutoSaveIndicator status={saveStatus} />
                          <Button variant="ghost" size="sm" onClick={() => setIsEditing(false)}>
                            <X className="h-4 w-4 mr-1" /> Done
                          </Button>
                        </>
                      ) : (
                        <>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button variant="outline" size="icon" onClick={startEditing}>
                                <Pencil className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Edit</TooltipContent>
                          </Tooltip>
                          
                          {/* Not on won deals: marking one dead used to overwrite the win. */}
                          {opportunity.status !== 'dead' &&
                            opportunity.stage !== 'closed_won' &&
                            opportunity.outcome_status !== 'closed_won' && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="outline"
                                  size="icon"
                                  aria-label="Mark as dead"
                                  className="text-[hsl(var(--toxic))] border-[hsl(var(--toxic))] hover:bg-[hsl(var(--toxic))]/10"
                                  onClick={() => setShowDeadDialog(true)}
                                >
                                  <Skull className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Mark as Dead</TooltipContent>
                            </Tooltip>
                          )}
                          
                          {isAdmin && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button 
                                  variant="destructive" 
                                  size="icon"
                                  onClick={() => setShowDeleteDialog(true)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Delete</TooltipContent>
                            </Tooltip>
                          )}

                          {/* Submit to Kurv */}
                          {opportunity.service_type !== "gateway_only" && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="outline"
                                  size="icon"
                                  className="text-sky-600 dark:text-sky-400 border-sky-600/30"
                                  onClick={() => setShowKurvDialog(true)}
                                >
                                  <Send className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Submit to Kurv (EMS)</TooltipContent>
                            </Tooltip>
                          )}

                          {/* Activate on Portal */}
                          {isAdmin && opportunity.portal_merchant_id && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="outline"
                                  size="icon"
                                  className="text-emerald-600 dark:text-emerald-400 border-emerald-600/30"
                                  onClick={() => setShowActivationDialog(true)}
                                >
                                  <Zap className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Activate on Portal</TooltipContent>
                            </Tooltip>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">Owner</p>
                      <Select
                        value={opportunity.assigned_to || "unassigned"}
                        onValueChange={handleOwnerChange}
                      >
                        <SelectTrigger className="h-8">
                          <User className="h-3 w-3 mr-2" />
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-popover">
                          <SelectItem value="unassigned">Unassigned</SelectItem>
                          {TEAM_MEMBERS.map((member) => (
                            <SelectItem key={member} value={member}>{member}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Calendar className="h-3 w-3" /> Created
                      </p>
                      <p className="text-sm font-medium">
                        {format(new Date(opportunity.created_at), 'MMM d, yyyy')}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" /> Last Updated
                      </p>
                      <p className="text-sm font-medium">
                        {formatDistanceToNow(new Date(opportunity.updated_at), { addSuffix: true })}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">Contact</p>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium">
                          {contact?.first_name} {contact?.last_name}
                        </p>
                        <ClickToCall 
                          phoneNumber={contact?.phone} 
                          contactName={`${contact?.first_name || ''} ${contact?.last_name || ''}`.trim()}
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">{contact?.email}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Status Panel */}
              <Card className="lg:w-80">
                <CardContent className="pt-6">
                  <StatusBlockerPanel 
                    opportunity={opportunity} 
                    wizardProgress={wizardState?.progress ?? 0}
                    onUpdate={handleUpdate}
                  />
                </CardContent>
              </Card>
            </div>

            {/* Stage Path */}
            <Card>
              <CardContent className="pt-6">
                <StagePath opportunity={opportunity} />
              </CardContent>
            </Card>

            {/* Main Content */}
            <div className="grid lg:grid-cols-3 gap-6">
              {/* Left Column - Tabs */}
              <div className="lg:col-span-2">
                <Card>
                  <CardContent className="pt-6">
                    <Tabs defaultValue="overview">
                      <TabsList className="grid w-full grid-cols-7">
                        <TabsTrigger value="overview" className="flex items-center gap-1">
                          <ClipboardList className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Overview</span>
                        </TabsTrigger>
                        <TabsTrigger value="tasks" className="flex items-center gap-1">
                          <ListChecks className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Tasks</span>
                        </TabsTrigger>
                        <TabsTrigger value="calls" className="flex items-center gap-1">
                          <Phone className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Calls</span>
                        </TabsTrigger>
                        <TabsTrigger value="emails" className="flex items-center gap-1">
                          <Mail className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Emails</span>
                        </TabsTrigger>
                        <TabsTrigger value="notes" className="flex items-center gap-1">
                          <MessageSquare className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Notes</span>
                        </TabsTrigger>
                        <TabsTrigger value="documents" className="flex items-center gap-1">
                          <FileText className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Docs</span>
                        </TabsTrigger>
                        <TabsTrigger value="details" className="flex items-center gap-1">
                          <Building2 className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Details</span>
                        </TabsTrigger>
                      </TabsList>

                      <TabsContent value="overview" className="mt-6">
                        <ApplicationProgress 
                          opportunity={opportunity} 
                          wizardState={wizardState ? {
                            progress: wizardState.progress,
                            step_index: wizardState.step_index,
                            form_state: wizardState.form_state as Record<string, unknown>,
                            updated_at: wizardState.updated_at
                          } : null}
                        />
                      </TabsContent>

                      <TabsContent value="tasks" className="mt-6">
                        <OpportunityTasks 
                          opportunityId={opportunity.id} 
                          tasks={relatedTasks}
                        />
                      </TabsContent>

                      <TabsContent value="calls" className="mt-6">
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <h3 className="text-sm font-medium">Call History</h3>
                            <ClickToCall 
                              phoneNumber={contact?.phone} 
                              contactName={`${contact?.first_name || ''} ${contact?.last_name || ''}`.trim()}
                              showLabel
                              variant="default"
                              size="sm"
                            />
                          </div>
                          <CommunicationLogPanel opportunityId={opportunity.id} />
                        </div>
                      </TabsContent>

                      <TabsContent value="emails" className="mt-6">
                        <EmailsSection accountId={opportunity.account_id} />
                      </TabsContent>

                      <TabsContent value="notes" className="mt-6">
                        <NotesSection opportunityId={opportunity.id} />
                      </TabsContent>

                      <TabsContent value="documents" className="mt-6">
                        <DocumentsSection opportunityId={opportunity.id} />
                      </TabsContent>

                      <TabsContent value="details" className="mt-6 space-y-6">
                        {/* Account Section */}
                        <div className="space-y-4">
                          <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                            <Building2 className="h-4 w-4" /> Account
                          </h3>
                          {isEditing ? (
                            <div className="grid grid-cols-2 gap-4">
                              <EditField label="Company Name" value={accountName} onChange={setAccountName} />
                              <EditField label="Website" value={website} onChange={setWebsite} />
                              <EditField label="Address" value={address1} onChange={setAddress1} />
                              <EditField label="Address 2" value={address2} onChange={setAddress2} />
                              <EditField label="City" value={city} onChange={setCity} />
                              <EditField label="State" value={state} onChange={setState} />
                              <EditField label="Zip" value={zip} onChange={setZip} />
                              <EditField label="Country" value={country} onChange={setCountry} />
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                              <InfoItem label="Company Name" value={account?.name} />
                              <InfoItem label="Website" value={account?.website} />
                              <InfoItem label="Address" value={account?.address1} />
                              <InfoItem label="City" value={account?.city} />
                              <InfoItem label="State" value={account?.state} />
                              <InfoItem label="Zip" value={account?.zip} />
                              <InfoItem label="Country" value={account?.country} />
                            </div>
                          )}
                        </div>

                        {/* Contact Section */}
                        <div className="space-y-4">
                          <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                            <User className="h-4 w-4" /> Contact
                          </h3>
                          {isEditing ? (
                            <div className="grid grid-cols-2 gap-4">
                              <EditField label="First Name" value={firstName} onChange={setFirstName} />
                              <EditField label="Last Name" value={lastName} onChange={setLastName} />
                              <EditField label="Email" value={email} onChange={setEmail} type="email" />
                              <EditField label="Phone" value={phone} onChange={setPhone} type="tel" />
                              <EditField label="Fax" value={fax} onChange={setFax} />
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                              <InfoItem label="First Name" value={contact?.first_name} />
                              <InfoItem label="Last Name" value={contact?.last_name} />
                              <InfoItem label="Email" value={contact?.email} />
                              <InfoItem label="Phone" value={contact?.phone} />
                              <InfoItem label="Fax" value={contact?.fax} />
                            </div>
                          )}
                        </div>

                        {/* Opportunity Section */}
                        <div className="space-y-4">
                          <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                            <Briefcase className="h-4 w-4" /> Opportunity
                          </h3>
                          {isEditing ? (
                            <div className="grid grid-cols-2 gap-4">
                              <InfoItem label="Stage" value={stageConfig.label} />
                              <EditField label="Username" value={username} onChange={setUsername} />
                              <EditField label="Referral Source" value={referralSource} onChange={setReferralSource} />
                              <EditField label="Timezone" value={timezone} onChange={setTimezone} />
                              <EditField label="Language" value={language} onChange={setLanguage} />
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                              <InfoItem label="Stage" value={stageConfig.label} />
                              <InfoItem label="Username" value={opportunity.username} />
                              <InfoItem label="Referral Source" value={opportunity.referral_source} />
                              <InfoItem label="Timezone" value={opportunity.timezone} />
                              <InfoItem label="Language" value={opportunity.language} />
                              <div className="space-y-1">
                                <p className="text-xs text-muted-foreground">Pricing Plan</p>
                                <PricingBadges
                                  pricingPlan={opportunity.pricing_plan}
                                  gatewayTier={opportunity.gateway_tier}
                                  size="sm"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </TabsContent>
                    </Tabs>
                  </CardContent>
                </Card>
              </div>

              {/* Right Column - Activity */}
              <Card className="lg:col-span-1">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Activity className="h-4 w-4" /> Activity Feed
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="max-h-[500px] overflow-y-auto pr-2">
                    <ActivitiesTab opportunityId={opportunity.id} />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      {/* Dialogs */}
      <AlertDialog open={!!reactivateConfirm} onOpenChange={(open) => !open && setReactivateConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <RotateCcw className="h-5 w-5 text-primary" />
              Reactivate Archived Opportunity?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Assigning will reactivate this opportunity and return it to the pipeline.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmReactivation}>
              Reactivate &amp; Assign to {reactivateConfirm?.assignee}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={showDeadDialog} onOpenChange={setShowDeadDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Skull className="h-5 w-5 text-[hsl(var(--toxic))]" />
              Mark as Dead?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will archive the opportunity and remove it from the active pipeline view.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleMarkAsDead} className="bg-[hsl(var(--toxic))] hover:bg-[hsl(120,100%,30%)]">
              Mark as Dead
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="h-5 w-5" />
              Permanently Delete?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the opportunity
              and all associated data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
              Delete Permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Pipeline Switch Confirmation */}
      <AlertDialog open={showPipelineSwitch} onOpenChange={setShowPipelineSwitch}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              {serviceType === 'processing' ? (
                <><Zap className="h-5 w-5 text-teal-500" /> Convert to Gateway?</>
              ) : (
                <><CreditCard className="h-5 w-5 text-indigo-500" /> Convert to Processing?</>
              )}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {serviceType === 'processing' ? (
                <>
                  Are you sure you'd like to convert <strong>{account?.name}</strong> from a <strong>Processing</strong> account to a <strong>Gateway Only</strong> account? 
                  {!GATEWAY_ONLY_PIPELINE_STAGES.includes(opportunity.stage) && (
                    <span className="block mt-2 text-amber-600 dark:text-amber-400 font-medium">
                      ⚠ The current stage is not available on the Gateway pipeline — this deal will be reset to Discovery.
                    </span>
                  )}
                </>
              ) : (
                <>Are you sure you'd like to convert <strong>{account?.name}</strong> from a <strong>Gateway Only</strong> account to a <strong>Processing</strong> account?</>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                const newType = serviceType === 'processing' ? 'gateway_only' : 'processing';
                const GATEWAY_BLOCKED: OpportunityStage[] = ['underwriting_review', 'processor_approval'];
                if (newType === 'gateway_only' && GATEWAY_BLOCKED.includes(opportunity.stage)) {
                  toast.error("Move out of Underwriting/Approved before switching to Gateway");
                  return;
                }
                const stageUpdate = newType === 'gateway_only' && !GATEWAY_ONLY_PIPELINE_STAGES.includes(opportunity.stage)
                  ? 'discovery' : undefined;
                const { error } = await supabase
                  .from('opportunities')
                  .update({ service_type: newType, ...(stageUpdate && { stage: stageUpdate }) })
                  .eq('id', opportunity.id);
                if (error) { toast.error("Failed to switch pipeline"); return; }
                await supabase.from('activities').insert({
                  opportunity_id: opportunity.id,
                  type: 'pipeline_change',
                  description: `Pipeline switched to ${newType === 'gateway_only' ? 'Gateway Only' : 'Processing'}${stageUpdate ? ' (stage reset to Discovery)' : ''}`,
                  user_id: user?.id,
                  user_email: user?.email,
                });
                setOpportunity(prev => prev ? { ...prev, service_type: newType, ...(stageUpdate && { stage: stageUpdate as OpportunityStage }) } : null);
                toast.success(`Switched to ${newType === 'gateway_only' ? 'Gateway' : 'Processing'}`);
                setShowPipelineSwitch(false);
              }}
              className={serviceType === 'processing' ? "bg-teal-600 hover:bg-teal-700" : "bg-indigo-600 hover:bg-indigo-700"}
            >
              Yes, Convert
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <GameSplash
        type="death"
        show={showDeathSplash}
        onComplete={() => setShowDeathSplash(false)}
      />
      {/* Portal Activation Dialog */}
      {opportunity?.portal_merchant_id && (
        <PortalActivationDialog
          open={showActivationDialog}
          onOpenChange={setShowActivationDialog}
          opportunityId={opportunity.id}
          portalMerchantId={opportunity.portal_merchant_id}
          accountName={account?.name}
          onSuccess={() => fetchOpportunity()}
        />
      )}
      {opportunity && (
        <KurvSubmitDialog
          open={showKurvDialog}
          onOpenChange={setShowKurvDialog}
          opportunityId={opportunity.id}
          accountName={account?.name}
        />
      )}
    </AppLayout>
  );
};

export default OpportunityDetail;
