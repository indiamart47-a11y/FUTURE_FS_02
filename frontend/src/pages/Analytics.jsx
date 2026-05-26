import { useEffect, useState } from "react";
import api from "@/lib/api";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell, Legend } from "recharts";
import { Loader2, TrendingUp } from "lucide-react";

const STATUS_COLORS = { New: "#2563EB", Contacted: "#D97706", Converted: "#059669" };
const SOURCE_COLORS = ["#2563EB", "#0EA5E9", "#8B5CF6", "#F59E0B", "#10B981", "#EF4444", "#64748B"];

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/analytics/summary")
      .then((r) => setData(r.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
      </div>
    );
  }

  const statusData = [
    { name: "New", value: data.new },
    { name: "Contacted", value: data.contacted },
    { name: "Converted", value: data.converted },
  ].filter((d) => d.value > 0);

  return (
    <div className="px-6 lg:px-10 py-8 crm-fade-up" data-testid="analytics-page">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-[0.25em] text-gray-500 mb-1">Insights</p>
        <h1 className="text-3xl font-bold tracking-tight" style={{ fontFamily: "Outfit" }}>Analytics</h1>
        <p className="text-sm text-gray-500 mt-1">Pipeline health, lead trends and source breakdown.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <KPI label="Total leads" value={data.total} />
        <KPI label="New" value={data.new} accent="text-blue-600" />
        <KPI label="Contacted" value={data.contacted} accent="text-amber-600" />
        <KPI label="Conversion rate" value={`${data.conversion_rate}%`} accent="text-emerald-600" icon={TrendingUp} />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="bg-white border border-gray-200 rounded-lg p-6 lg:col-span-2" data-testid="chart-timeseries">
          <h3 className="text-lg font-semibold mb-1" style={{ fontFamily: "Outfit" }}>Leads — last 7 days</h3>
          <p className="text-xs text-gray-500 mb-4">Daily inbound volume</p>
          <div className="h-64" style={{ minHeight: 256 }}>
            <ResponsiveContainer width="100%" height="100%" minHeight={240}>
              <BarChart data={data.timeseries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#6B7280" }} tickFormatter={(d) => d.slice(5)} />
                <YAxis tick={{ fontSize: 11, fill: "#6B7280" }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-6" data-testid="chart-status">
          <h3 className="text-lg font-semibold mb-1" style={{ fontFamily: "Outfit" }}>Status breakdown</h3>
          <p className="text-xs text-gray-500 mb-4">Pipeline stages</p>
          {statusData.length === 0 ? (
            <p className="text-sm text-gray-400 italic">No data yet.</p>
          ) : (
            <div className="h-64" style={{ minHeight: 256 }}>
              <ResponsiveContainer width="100%" height="100%" minHeight={240}>
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={2}>
                    {statusData.map((d) => <Cell key={d.name} fill={STATUS_COLORS[d.name]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-6 lg:col-span-3" data-testid="chart-sources">
          <h3 className="text-lg font-semibold mb-1" style={{ fontFamily: "Outfit" }}>Lead sources</h3>
          <p className="text-xs text-gray-500 mb-4">Where your leads are coming from</p>
          {data.sources.length === 0 ? (
            <p className="text-sm text-gray-400 italic">No data yet.</p>
          ) : (
            <div className="h-64" style={{ minHeight: 256 }}>
              <ResponsiveContainer width="100%" height="100%" minHeight={240}>
                <BarChart data={data.sources} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: "#6B7280" }} allowDecimals={false} />
                  <YAxis type="category" dataKey="source" tick={{ fontSize: 12, fill: "#374151" }} width={110} />
                  <Tooltip />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                    {data.sources.map((_, i) => <Cell key={i} fill={SOURCE_COLORS[i % SOURCE_COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function KPI({ label, value, accent = "text-gray-900", icon: Icon }) {
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-5">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs uppercase tracking-[0.18em] text-gray-500 font-medium">{label}</p>
        {Icon && <Icon className="h-4 w-4 text-gray-400" />}
      </div>
      <p className={`text-3xl font-bold tracking-tight ${accent}`} style={{ fontFamily: "Outfit" }}>{value}</p>
    </div>
  );
}
