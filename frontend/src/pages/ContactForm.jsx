import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import api, { formatApiErrorDetail } from "@/lib/api";
import { CheckCircle2, Building2, Send, Loader2 } from "lucide-react";

export default function ContactForm() {
  const [form, setForm] = useState({
    name: "", email: "", phone: "", company: "", source: "Website", message: "",
  });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");

  const onChange = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErr("");
    try {
      await api.post("/public/leads", form);
      setDone(true);
      setForm({ name: "", email: "", phone: "", company: "", source: "Website", message: "" });
    } catch (e2) {
      setErr(formatApiErrorDetail(e2.response?.data?.detail) || e2.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB]" data-testid="contact-page">
      <header className="border-b border-gray-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-md bg-blue-600 flex items-center justify-center">
              <Building2 className="h-5 w-5 text-white" />
            </div>
            <span className="font-semibold text-lg" style={{ fontFamily: "Outfit" }}>LeadHub CRM</span>
          </div>
          <Link to="/login" className="text-sm text-gray-600 hover:text-gray-900" data-testid="contact-admin-link">
            Admin login →
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-16 crm-fade-up">
        <div className="mb-10">
          <p className="text-xs uppercase tracking-[0.25em] text-blue-600 mb-3">Get in touch</p>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-3" style={{ fontFamily: "Outfit" }}>
            Tell us about your project.
          </h1>
          <p className="text-base text-gray-600 max-w-xl leading-relaxed">
            Fill out the form below and our team will reach out within 24 hours. Submissions land directly in our CRM.
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-6 sm:p-10">
          {done ? (
            <div className="text-center py-10" data-testid="contact-success">
              <CheckCircle2 className="h-14 w-14 text-green-600 mx-auto mb-4" />
              <h3 className="text-2xl font-semibold mb-2" style={{ fontFamily: "Outfit" }}>Thanks — we got it.</h3>
              <p className="text-gray-600 mb-6">Your inquiry has been received and added to our pipeline.</p>
              <Button
                onClick={() => setDone(false)}
                variant="outline"
                data-testid="submit-another-button"
              >
                Submit another
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-5" data-testid="contact-form">
              <div className="grid sm:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <Label htmlFor="name">Full name *</Label>
                  <Input id="name" required value={form.name} onChange={(e) => onChange("name", e.target.value)}
                    data-testid="contact-name-input" className="h-11" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <Input id="email" type="email" required value={form.email} onChange={(e) => onChange("email", e.target.value)}
                    data-testid="contact-email-input" className="h-11" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input id="phone" value={form.phone} onChange={(e) => onChange("phone", e.target.value)}
                    data-testid="contact-phone-input" className="h-11" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="company">Company</Label>
                  <Input id="company" value={form.company} onChange={(e) => onChange("company", e.target.value)}
                    data-testid="contact-company-input" className="h-11" />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label>How did you hear about us?</Label>
                  <Select value={form.source} onValueChange={(v) => onChange("source", v)}>
                    <SelectTrigger data-testid="contact-source-select" className="h-11">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Website">Website</SelectItem>
                      <SelectItem value="Referral">Referral</SelectItem>
                      <SelectItem value="Google">Google Search</SelectItem>
                      <SelectItem value="LinkedIn">LinkedIn</SelectItem>
                      <SelectItem value="Social Media">Social Media</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="message">Message</Label>
                  <Textarea id="message" rows={5} value={form.message} onChange={(e) => onChange("message", e.target.value)}
                    placeholder="Tell us about your project, timeline and budget…"
                    data-testid="contact-message-input" />
                </div>
              </div>

              {err && (
                <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2" data-testid="contact-error">
                  {err}
                </div>
              )}

              <Button
                type="submit"
                disabled={loading}
                data-testid="contact-submit-button"
                className="w-full sm:w-auto h-11 bg-blue-600 hover:bg-blue-700 text-white"
              >
                {loading ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Sending…</> : <>Send inquiry <Send className="h-4 w-4 ml-2" /></>}
              </Button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
