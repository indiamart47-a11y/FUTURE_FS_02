import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { Building2, Loader2, ArrowRight } from "lucide-react";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("admin@crm.com");
  const [password, setPassword] = useState("Admin@123");
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrMsg("");
    const res = await login(email, password);
    setLoading(false);
    if (res.ok) navigate("/admin/leads");
    else setErrMsg(res.error);
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2" data-testid="login-page">
      {/* Left: image panel */}
      <div className="relative hidden lg:flex bg-gray-900 overflow-hidden">
        <img
          src="https://static.prod-images.emergentagent.com/jobs/b2265f79-6f0f-4981-ba8c-fe19eb725341/images/e35048c12063f71a69b79df0cf8f9a37da341628e443718229d32b4d6141970e.png"
          alt="Office building"
          className="absolute inset-0 w-full h-full object-cover opacity-90"
        />
        <div className="absolute inset-0 bg-gradient-to-tr from-gray-900/70 via-gray-900/30 to-transparent" />
        <div className="relative z-10 flex flex-col justify-between p-12 text-white w-full">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-md bg-white flex items-center justify-center">
              <Building2 className="h-5 w-5 text-blue-600" />
            </div>
            <span className="font-semibold tracking-tight text-lg" style={{ fontFamily: "Outfit" }}>
              LeadHub CRM
            </span>
          </div>
          <div className="space-y-3 max-w-md">
            <p className="text-xs uppercase tracking-[0.25em] text-blue-200">Mini CRM Platform</p>
            <h1 className="text-4xl font-bold leading-tight" style={{ fontFamily: "Outfit" }}>
              Turn website visitors into qualified pipeline.
            </h1>
            <p className="text-sm text-gray-200 leading-relaxed">
              Capture, qualify, and convert leads from one clean dashboard built for agencies and service businesses.
            </p>
          </div>
        </div>
      </div>

      {/* Right: form */}
      <div className="flex items-center justify-center p-6 sm:p-12 bg-white">
        <div className="w-full max-w-sm crm-fade-up">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="h-8 w-8 rounded-md bg-blue-600 flex items-center justify-center">
              <Building2 className="h-5 w-5 text-white" />
            </div>
            <span className="font-semibold text-lg" style={{ fontFamily: "Outfit" }}>LeadHub CRM</span>
          </div>
          <div className="mb-8">
            <p className="text-xs uppercase tracking-[0.25em] text-gray-500 mb-2">Admin access</p>
            <h2 className="text-3xl font-bold tracking-tight" style={{ fontFamily: "Outfit" }}>
              Sign in to dashboard
            </h2>
            <p className="text-sm text-gray-500 mt-2">
              Use your admin credentials to manage incoming leads.
            </p>
          </div>

          <form onSubmit={submit} className="space-y-5" data-testid="login-form">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-xs uppercase tracking-[0.18em] font-medium text-gray-700">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@crm.com"
                required
                data-testid="login-email-input"
                className="h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-xs uppercase tracking-[0.18em] font-medium text-gray-700">
                Password
              </Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                data-testid="login-password-input"
                className="h-11"
              />
            </div>

            {errMsg && (
              <div
                className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2"
                data-testid="login-error"
              >
                {errMsg}
              </div>
            )}

            <Button
              type="submit"
              disabled={loading}
              data-testid="login-submit-button"
              className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white font-medium"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Signing in…
                </>
              ) : (
                <>
                  Sign in <ArrowRight className="h-4 w-4 ml-2" />
                </>
              )}
            </Button>
          </form>

          <div className="mt-8 pt-6 border-t border-gray-200 text-sm text-gray-500">
            Don't have leads yet?{" "}
            <Link
              to="/contact"
              className="text-blue-600 hover:text-blue-700 font-medium"
              data-testid="open-contact-form-link"
            >
              Preview public contact form →
            </Link>
          </div>

          <div className="mt-6 text-xs text-gray-400 bg-gray-50 border border-gray-200 rounded-md px-3 py-2">
            <span className="font-medium text-gray-600">Default admin:</span> admin@crm.com / Admin@123
          </div>
        </div>
      </div>
    </div>
  );
}
