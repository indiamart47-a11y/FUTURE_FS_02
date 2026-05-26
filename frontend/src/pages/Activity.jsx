import { useEffect, useState } from "react";
import api from "@/lib/api";
import { Loader2, PlusCircle, RefreshCw, MessageCircle, Trash2, Download, LogOut, Activity } from "lucide-react";
import { formatDate } from "@/lib/lead-utils";

const ACTION_META = {
  create: { icon: PlusCircle, color: "text-blue-600 bg-blue-50 border-blue-100" },
  status_change: { icon: RefreshCw, color: "text-amber-600 bg-amber-50 border-amber-100" },
  note: { icon: MessageCircle, color: "text-gray-700 bg-gray-50 border-gray-200" },
  delete: { icon: Trash2, color: "text-red-600 bg-red-50 border-red-100" },
  export: { icon: Download, color: "text-emerald-600 bg-emerald-50 border-emerald-100" },
  logout: { icon: LogOut, color: "text-gray-600 bg-gray-50 border-gray-200" },
};

export default function ActivityPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/activity")
      .then((r) => setItems(r.data))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="px-6 lg:px-10 py-8 crm-fade-up" data-testid="activity-page">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-[0.25em] text-gray-500 mb-1">Audit trail</p>
        <h1 className="text-3xl font-bold tracking-tight" style={{ fontFamily: "Outfit" }}>Activity log</h1>
        <p className="text-sm text-gray-500 mt-1">Every important action across your CRM, in chronological order.</p>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-20" data-testid="activity-empty">
            <Activity className="h-10 w-10 text-gray-300 mx-auto mb-3" />
            <p className="text-sm text-gray-600 font-medium">No activity yet</p>
            <p className="text-xs text-gray-400 mt-1">Actions on leads will show up here.</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {items.map((it) => {
              const meta = ACTION_META[it.action] || { icon: Activity, color: "text-gray-600 bg-gray-50 border-gray-200" };
              const Icon = meta.icon;
              return (
                <li key={it.id} className="flex items-start gap-4 px-6 py-4 hover:bg-gray-50 transition-colors" data-testid={`activity-item-${it.id}`}>
                  <div className={`h-9 w-9 rounded-full border flex items-center justify-center shrink-0 ${meta.color}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-900">{it.details}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      <span className="font-medium text-gray-700">{it.actor}</span> · {formatDate(it.created_at)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
