import { useEffect, useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import api from "@/lib/api";
import { STATUS_OPTIONS, StatusBadge, formatDate, formatRelative } from "@/lib/lead-utils";
import { toast } from "sonner";
import { Mail, Phone, Building, Globe, MessageCircle, Send, Trash2, Loader2 } from "lucide-react";

export default function LeadDetailSheet({ leadId, open, onOpenChange, onChanged }) {
  const [lead, setLead] = useState(null);
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState("");
  const [posting, setPosting] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    if (!open || !leadId) return;
    setLoading(true);
    api.get(`/leads/${leadId}`)
      .then((r) => setLead(r.data))
      .catch(() => toast.error("Failed to load lead"))
      .finally(() => setLoading(false));
  }, [leadId, open]);

  const updateStatus = async (newStatus) => {
    if (!lead || newStatus === lead.status) return;
    setUpdatingStatus(true);
    try {
      const { data } = await api.patch(`/leads/${lead.id}/status`, { status: newStatus });
      setLead(data);
      toast.success(`Status updated to ${newStatus}`);
      onChanged?.();
    } catch {
      toast.error("Failed to update status");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const addNote = async () => {
    const content = note.trim();
    if (!content || !lead) return;
    setPosting(true);
    try {
      const { data } = await api.post(`/leads/${lead.id}/notes`, { content });
      setLead({ ...lead, notes: [...(lead.notes || []), data] });
      setNote("");
      toast.success("Note added");
      onChanged?.();
    } catch {
      toast.error("Failed to add note");
    } finally {
      setPosting(false);
    }
  };

  const deleteLead = async () => {
    if (!lead) return;
    if (!window.confirm(`Delete lead "${lead.name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/leads/${lead.id}`);
      toast.success("Lead deleted");
      onOpenChange(false);
      onChanged?.();
    } catch {
      toast.error("Failed to delete lead");
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto p-0" data-testid="lead-detail-sheet">
        {loading || !lead ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
          </div>
        ) : (
          <>
            <SheetHeader className="px-6 py-5 border-b border-gray-200">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-[0.2em] text-gray-500 mb-1">Lead detail</p>
                  <SheetTitle className="text-2xl font-bold tracking-tight truncate" style={{ fontFamily: "Outfit" }}>
                    {lead.name}
                  </SheetTitle>
                  <SheetDescription className="text-sm text-gray-500 mt-1">
                    Created {formatDate(lead.created_at)}
                  </SheetDescription>
                </div>
                <StatusBadge status={lead.status} />
              </div>
            </SheetHeader>

            <div className="px-6 py-5 space-y-6">
              {/* Contact info */}
              <section>
                <p className="text-xs uppercase tracking-[0.2em] text-gray-500 mb-3 font-medium">Contact</p>
                <div className="space-y-2.5 text-sm">
                  <Row icon={Mail} label={lead.email} testid="detail-email" />
                  {lead.phone && <Row icon={Phone} label={lead.phone} testid="detail-phone" />}
                  {lead.company && <Row icon={Building} label={lead.company} testid="detail-company" />}
                  <Row icon={Globe} label={`Source: ${lead.source || "—"}`} testid="detail-source" />
                </div>
                {lead.message && (
                  <div className="mt-4 p-4 bg-gray-50 border border-gray-200 rounded-md text-sm text-gray-700 leading-relaxed" data-testid="detail-message">
                    {lead.message}
                  </div>
                )}
              </section>

              <Separator />

              {/* Status update */}
              <section>
                <p className="text-xs uppercase tracking-[0.2em] text-gray-500 mb-3 font-medium">Update status</p>
                <Select value={lead.status} onValueChange={updateStatus} disabled={updatingStatus}>
                  <SelectTrigger data-testid="detail-status-select" className="h-11">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((s) => (
                      <SelectItem key={s} value={s} data-testid={`status-option-${s}`}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </section>

              <Separator />

              {/* Notes */}
              <section>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs uppercase tracking-[0.2em] text-gray-500 font-medium">
                    Notes & follow-ups
                  </p>
                  <span className="text-xs text-gray-400">{lead.notes?.length || 0} notes</span>
                </div>

                <div className="space-y-2 mb-4">
                  <Textarea
                    rows={3}
                    placeholder="Add a follow-up note…"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    data-testid="note-input"
                  />
                  <div className="flex justify-end">
                    <Button
                      onClick={addNote}
                      disabled={posting || !note.trim()}
                      data-testid="add-note-button"
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                      size="sm"
                    >
                      {posting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
                      Add note
                    </Button>
                  </div>
                </div>

                <div className="space-y-3" data-testid="notes-list">
                  {(lead.notes || []).slice().reverse().map((n) => (
                    <div key={n.id} className="border border-gray-200 rounded-md p-3 bg-white" data-testid={`note-item-${n.id}`}>
                      <div className="flex items-center gap-2 mb-1.5">
                        <MessageCircle className="h-3.5 w-3.5 text-gray-400" />
                        <span className="text-xs font-medium text-gray-700">{n.author}</span>
                        <span className="text-xs text-gray-400">· {formatRelative(n.created_at)}</span>
                      </div>
                      <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">{n.content}</p>
                    </div>
                  ))}
                  {(!lead.notes || lead.notes.length === 0) && (
                    <p className="text-sm text-gray-400 italic">No notes yet. Start the conversation.</p>
                  )}
                </div>
              </section>

              <Separator />

              <section className="pb-6">
                <Button
                  variant="outline"
                  onClick={deleteLead}
                  data-testid="delete-lead-button"
                  className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4 mr-2" /> Delete lead
                </Button>
              </section>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function Row({ icon: Icon, label, testid }) {
  return (
    <div className="flex items-center gap-2.5 text-gray-700" data-testid={testid}>
      <Icon className="h-4 w-4 text-gray-400 shrink-0" />
      <span className="truncate">{label}</span>
    </div>
  );
}
