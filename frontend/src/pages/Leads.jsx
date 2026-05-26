import { useCallback, useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Download, ArrowUpDown, Inbox, Loader2 } from "lucide-react";
import { StatusBadge, formatRelative } from "@/lib/lead-utils";
import LeadDetailSheet from "@/components/LeadDetailSheet";
import AddLeadDialog from "@/components/AddLeadDialog";
import { toast } from "sonner";
import { API } from "@/lib/api";

export default function LeadsPage() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [sort, setSort] = useState("newest");
  const [selectedId, setSelectedId] = useState(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (status && status !== "All") params.status = status;
      if (sort) params.sort = sort;
      const { data } = await api.get("/leads", { params });
      setLeads(data);
    } catch {
      toast.error("Failed to load leads");
    } finally {
      setLoading(false);
    }
  }, [search, status, sort]);

  useEffect(() => {
    const t = setTimeout(fetchLeads, 200);
    return () => clearTimeout(t);
  }, [fetchLeads]);

  const stats = useMemo(() => ({
    total: leads.length,
    new: leads.filter((l) => l.status === "New").length,
    contacted: leads.filter((l) => l.status === "Contacted").length,
    converted: leads.filter((l) => l.status === "Converted").length,
  }), [leads]);

  const openLead = (id) => {
    setSelectedId(id);
    setSheetOpen(true);
  };

  const exportCsv = async () => {
    try {
      const token = localStorage.getItem("crm_token");
      const res = await fetch(`${API}/leads/export/csv`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "leads.csv";
      a.click();
      URL.revokeObjectURL(url);
      toast.success("CSV exported");
    } catch {
      toast.error("CSV export failed");
    }
  };

  return (
    <div className="px-6 lg:px-10 py-8 crm-fade-up" data-testid="leads-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-gray-500 mb-1">CRM</p>
          <h1 className="text-3xl font-bold tracking-tight" style={{ fontFamily: "Outfit" }}>
            Leads
          </h1>
          <p className="text-sm text-gray-500 mt-1">Manage incoming inquiries and move them through your pipeline.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportCsv} data-testid="export-csv-button">
            <Download className="h-4 w-4 mr-2" /> Export CSV
          </Button>
          <AddLeadDialog onCreated={fetchLeads} />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total leads" value={stats.total} testid="stat-total" />
        <StatCard label="New" value={stats.new} accent="text-blue-600" testid="stat-new" />
        <StatCard label="Contacted" value={stats.contacted} accent="text-amber-600" testid="stat-contacted" />
        <StatCard label="Converted" value={stats.converted} accent="text-emerald-600" testid="stat-converted" />
      </div>

      {/* Filters */}
      <div className="bg-white border border-gray-200 rounded-lg">
        <div className="flex flex-col sm:flex-row gap-3 p-4 border-b border-gray-200">
          <div className="relative flex-1">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder="Search name, email, company, phone…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              data-testid="leads-search-input"
              className="pl-9 h-10"
            />
          </div>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-full sm:w-40 h-10" data-testid="leads-status-filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["All", "New", "Contacted", "Converted"].map((s) => (
                <SelectItem key={s} value={s} data-testid={`filter-status-${s}`}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="w-full sm:w-40 h-10" data-testid="leads-sort-select">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest first</SelectItem>
              <SelectItem value="oldest">Oldest first</SelectItem>
              <SelectItem value="status">By status</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
            </div>
          ) : leads.length === 0 ? (
            <div className="text-center py-16 px-6" data-testid="leads-empty-state">
              <Inbox className="h-10 w-10 text-gray-300 mx-auto mb-3" />
              <p className="text-sm text-gray-600 font-medium">No leads match your filters</p>
              <p className="text-xs text-gray-400 mt-1">Try clearing the search or filters to see all leads.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="text-xs uppercase tracking-[0.12em] font-medium text-gray-500 py-3">Name</TableHead>
                  <TableHead className="text-xs uppercase tracking-[0.12em] font-medium text-gray-500">Contact</TableHead>
                  <TableHead className="text-xs uppercase tracking-[0.12em] font-medium text-gray-500">Company</TableHead>
                  <TableHead className="text-xs uppercase tracking-[0.12em] font-medium text-gray-500">Source</TableHead>
                  <TableHead className="text-xs uppercase tracking-[0.12em] font-medium text-gray-500">Status</TableHead>
                  <TableHead className="text-xs uppercase tracking-[0.12em] font-medium text-gray-500">
                    <span className="inline-flex items-center"><ArrowUpDown className="h-3 w-3 mr-1" />Created</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {leads.map((l) => (
                  <TableRow
                    key={l.id}
                    onClick={() => openLead(l.id)}
                    className="cursor-pointer crm-row hover:bg-gray-50 border-b border-gray-100"
                    data-testid={`lead-row-${l.id}`}
                  >
                    <TableCell className="py-4 font-medium text-gray-900">{l.name}</TableCell>
                    <TableCell className="text-sm text-gray-700">
                      <div>{l.email}</div>
                      {l.phone && <div className="text-xs text-gray-500">{l.phone}</div>}
                    </TableCell>
                    <TableCell className="text-sm text-gray-700">{l.company || "—"}</TableCell>
                    <TableCell className="text-sm text-gray-700">{l.source || "—"}</TableCell>
                    <TableCell><StatusBadge status={l.status} /></TableCell>
                    <TableCell className="text-sm text-gray-500">{formatRelative(l.created_at)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </div>

      <LeadDetailSheet
        leadId={selectedId}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        onChanged={fetchLeads}
      />
    </div>
  );
}

function StatCard({ label, value, accent = "text-gray-900", testid }) {
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-5" data-testid={testid}>
      <p className="text-xs uppercase tracking-[0.18em] text-gray-500 font-medium mb-2">{label}</p>
      <p className={`text-3xl font-bold tracking-tight ${accent}`} style={{ fontFamily: "Outfit" }}>
        {value}
      </p>
    </div>
  );
}
