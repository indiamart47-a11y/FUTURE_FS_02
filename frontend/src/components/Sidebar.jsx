import { NavLink, useLocation } from "react-router-dom";
import { LayoutDashboard, Users, Activity, BarChart3, LogOut, Building2, ExternalLink } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";

const items = [
  { to: "/admin/leads", label: "Leads", icon: Users, testid: "nav-leads" },
  { to: "/admin/analytics", label: "Analytics", icon: BarChart3, testid: "nav-analytics" },
  { to: "/admin/activity", label: "Activity Log", icon: Activity, testid: "nav-activity" },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const location = useLocation();

  return (
    <aside className="hidden lg:flex w-64 flex-col border-r border-gray-200 bg-white" data-testid="sidebar">
      <div className="h-16 flex items-center px-6 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-md bg-blue-600 flex items-center justify-center">
            <Building2 className="h-5 w-5 text-white" />
          </div>
          <span className="font-semibold tracking-tight text-lg" style={{ fontFamily: "Outfit" }}>
            LeadHub
          </span>
        </div>
      </div>

      <nav className="flex-1 px-3 py-6 space-y-1">
        <p className="px-3 mb-2 text-xs uppercase tracking-[0.2em] text-gray-400 font-medium">Workspace</p>
        {items.map((it) => {
          const Icon = it.icon;
          const active = location.pathname.startsWith(it.to);
          return (
            <NavLink
              key={it.to}
              to={it.to}
              data-testid={it.testid}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                active
                  ? "bg-blue-50 text-blue-700 border border-blue-100"
                  : "text-gray-700 hover:bg-gray-50 border border-transparent"
              }`}
            >
              <Icon className="h-4 w-4" />
              {it.label}
            </NavLink>
          );
        })}

        <div className="pt-6">
          <p className="px-3 mb-2 text-xs uppercase tracking-[0.2em] text-gray-400 font-medium">Public</p>
          <a
            href="/contact"
            target="_blank"
            rel="noreferrer"
            data-testid="nav-public-form"
            className="flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 border border-transparent"
          >
            <ExternalLink className="h-4 w-4" />
            Contact Form
          </a>
        </div>
      </nav>

      <div className="border-t border-gray-200 p-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="h-9 w-9 rounded-full bg-gray-900 text-white flex items-center justify-center text-sm font-semibold">
            {(user?.name || user?.email || "A").charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{user?.name || "Admin"}</p>
            <p className="text-xs text-gray-500 truncate" data-testid="sidebar-user-email">{user?.email}</p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={logout}
          data-testid="logout-button"
          className="w-full justify-start"
        >
          <LogOut className="h-4 w-4 mr-2" /> Sign out
        </Button>
      </div>
    </aside>
  );
}
