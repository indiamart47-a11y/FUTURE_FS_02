import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import api, { formatApiErrorDetail } from "@/lib/api";
import { toast } from "sonner";
import { Loader2, Plus } from "lucide-react";

const empty = { name: "", email: "", phone: "", company: "", source: "Manual", message: "" };

export default function AddLeadDialog({ onCreated }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post("/leads", form);
      toast.success("Lead created");
      setOpen(false);
      setForm(empty);
      onCreated?.(data);
    } catch (e2) {
      toast.error(formatApiErrorDetail(e2.response?.data?.detail) || "Failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button
        onClick={() => setOpen(true)}
        data-testid="open-add-lead-dialog-button"
        className="bg-blue-600 hover:bg-blue-700 text-white"
      >
        <Plus className="h-4 w-4 mr-2" /> Add lead
      </Button>
      <DialogContent className="sm:max-w-lg" data-testid="add-lead-dialog">
        <DialogHeader>
          <DialogTitle className="text-xl" style={{ fontFamily: "Outfit" }}>Add new lead</DialogTitle>
          <DialogDescription>Manually create a lead from outside the contact form.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field id="name" label="Name *" required value={form.name} onChange={(v) => setForm({ ...form, name: v })} testid="add-lead-name" />
            <Field id="email" type="email" label="Email *" required value={form.email} onChange={(v) => setForm({ ...form, email: v })} testid="add-lead-email" />
            <Field id="phone" label="Phone" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} testid="add-lead-phone" />
            <Field id="company" label="Company" value={form.company} onChange={(v) => setForm({ ...form, company: v })} testid="add-lead-company" />
            <div className="space-y-2 sm:col-span-2">
              <Label>Source</Label>
              <Select value={form.source} onValueChange={(v) => setForm({ ...form, source: v })}>
                <SelectTrigger data-testid="add-lead-source"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["Manual", "Website", "Referral", "LinkedIn", "Google", "Social Media", "Other"].map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="message">Message / Notes</Label>
              <Textarea id="message" rows={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} data-testid="add-lead-message" />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} data-testid="add-lead-cancel">Cancel</Button>
            <Button type="submit" disabled={loading} data-testid="add-lead-submit" className="bg-blue-600 hover:bg-blue-700 text-white">
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Create lead
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({ id, label, value, onChange, type = "text", required, testid }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type={type} required={required} value={value} onChange={(e) => onChange(e.target.value)} data-testid={testid} className="h-10" />
    </div>
  );
}
