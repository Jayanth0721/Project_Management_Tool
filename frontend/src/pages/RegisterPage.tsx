import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Spinner } from "@/components/ui/Spinner";
import api from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { useSessionStore } from "@/stores/sessionStore";
import { UserPlus, Mail, Lock, User, Eye, EyeOff, Check, ArrowRight } from "lucide-react";

const passwordChecks = [
  { label: "At least 6 characters", test: (p: string) => p.length >= 6 },
  { label: "At least one letter", test: (p: string) => /[a-zA-Z]/.test(p) },
  { label: "At least one number", test: (p: string) => /\d/.test(p) },
];

export function RegisterPage() {
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const { setTokens, setUser } = useAuthStore();
  const recordLogin = useSessionStore((s) => s.recordLogin);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const resp = await api.post("/api/v1/auth/register", {
        email,
        full_name: fullName,
        password,
      });
      setTokens(resp.data.access_token, resp.data.refresh_token);
      setUser(resp.data.user_id, resp.data.email, resp.data.full_name);
      recordLogin();
      navigate({ to: "/onboarding" });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } }).response?.data?.detail;
      setError(msg || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const isStrong = passwordChecks.every((c) => c.test(password));

  return (
    <div className="flex min-h-screen w-full overflow-hidden bg-[#0a0a1a]">
      {/* ────────── LEFT: Realistic tea pantry photo ────────── */}
      <div className="relative hidden flex-1 overflow-hidden lg:block">

        {/* ── Full-bleed tea pantry photo (cool teal tones) ── */}
        <img
          src="/assets/tea_pantry.jpg"
          alt="Japanese tea room with kettle and matcha bowls"
          className="absolute inset-0 h-full w-full object-cover object-center"
          style={{ filter: "brightness(0.72) saturate(1.05)" }}
        />

        {/* ── Gradient overlays ── */}
        <div
          className="absolute inset-x-0 top-0 pointer-events-none"
          style={{ height: "50%", background: "linear-gradient(180deg, rgba(4,12,16,0.75) 0%, rgba(4,12,16,0.25) 70%, transparent 100%)" }}
        />
        <div
          className="absolute inset-x-0 bottom-0 pointer-events-none"
          style={{ height: "22%", background: "linear-gradient(0deg, rgba(4,12,16,0.60) 0%, transparent 100%)" }}
        />
        <div
          className="absolute inset-y-0 left-0 pointer-events-none"
          style={{ width: "28%", background: "linear-gradient(90deg, rgba(4,12,16,0.50) 0%, transparent 100%)" }}
        />
        {/* Right edge blends into the dark form panel */}
        <div
          className="absolute inset-y-0 right-0 pointer-events-none"
          style={{ width: "18%", background: "linear-gradient(270deg, rgba(10,10,26,0.92) 0%, transparent 100%)" }}
        />


        {/* ── Bottom tagline ── */}
        <div className="absolute bottom-6 left-0 right-0 z-10 flex justify-center pointer-events-none">
          <p
            className="text-[11px] font-medium tracking-widest uppercase"
            style={{ color: "rgba(148,210,196,0.55)", textShadow: "0 1px 4px rgba(0,0,0,0.9)" }}
          >
            🍵 Your calm, focused workspace
          </p>
        </div>
      </div>

      {/* ────────── RIGHT: Form Panel ────────── */}
      <div className="relative flex w-full items-center justify-center bg-[#040c10] p-6 lg:w-[480px] lg:p-12">
        {/* Cool teal accent edge */}
        <div className="absolute left-0 top-0 h-1/2 w-px bg-gradient-to-b from-transparent via-teal-500/40 to-transparent" />
        <div className="absolute left-0 bottom-0 h-1/2 w-px bg-gradient-to-t from-transparent via-cyan-500/35 to-transparent" />

        <div className="w-full max-w-sm animate-fade-in">
          {/* Header */}
          <div className="mb-8">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-cyan-600 shadow-lg shadow-teal-600/30">
                <span className="text-lg font-bold text-white">T</span>
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Bloomcraft</h2>
                <p className="text-xs text-gray-400">Create your account</p>
              </div>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-white">
              Let's get <span className="bg-gradient-to-r from-teal-300 to-cyan-400 bg-clip-text text-transparent">you started</span>
            </h1>
            <p className="mt-2 text-sm text-gray-400">Join thousands of teams using Bloomcraft today.</p>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              <span className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-red-400" />
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
            <div className="group">
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-gray-400 transition-colors group-focus-within:text-fuchsia-400">
                <User className="h-3 w-3" /> Full name
              </label>
              <Input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Jane Smith"
                required
                className="h-12 rounded-xl border-white/10 bg-white/[0.03] text-white placeholder:text-gray-600 transition-all focus:border-fuchsia-500/60 focus:ring-2 focus:ring-fuchsia-500/20"
              />
            </div>

            <div className="group">
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-gray-400 transition-colors group-focus-within:text-fuchsia-400">
                <Mail className="h-3 w-3" /> Email
              </label>
              <Input
                type="email"
                autoComplete="new-email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="h-12 rounded-xl border-white/10 bg-white/[0.03] text-white placeholder:text-gray-600 transition-all focus:border-fuchsia-500/60 focus:ring-2 focus:ring-fuchsia-500/20"
              />
            </div>

            <div className="group">
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-gray-400 transition-colors group-focus-within:text-fuchsia-400">
                <Lock className="h-3 w-3" /> Password
              </label>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a secure password"
                  required
                  className="h-12 rounded-xl border-white/10 bg-white/[0.03] text-white placeholder:text-gray-600 transition-all focus:border-teal-500/60 focus:ring-2 focus:ring-teal-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 transition-colors hover:text-white"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {/* Password strength */}
              {password.length > 0 && (
                <>
                  <div className="mt-2 flex gap-1">
                    {passwordChecks.map(({ test }, i) => (
                      <div
                        key={i}
                        className={`h-1 flex-1 rounded-full transition-colors ${
                          test(password) ? (isStrong ? "bg-green-500" : "bg-yellow-500") : "bg-white/10"
                        }`}
                      />
                    ))}
                  </div>
                  <div className="mt-2 grid gap-1.5">
                    {passwordChecks.map(({ label, test }) => {
                      const passed = test(password);
                      return (
                        <div key={label} className="flex items-center gap-2 text-xs">
                          <span
                            className={`flex h-4 w-4 items-center justify-center rounded-full transition-colors ${
                              passed ? "bg-green-500/20 text-green-400" : "bg-white/5 text-gray-600"
                            }`}
                          >
                            <Check className="h-2.5 w-2.5" />
                          </span>
                          <span className={passed ? "text-green-400" : "text-gray-500"}>{label}</span>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            <Button
              type="submit"
              className="group h-12 w-full rounded-xl bg-gradient-to-r from-teal-500 to-cyan-600 text-white shadow-lg shadow-teal-600/30 transition-all hover:shadow-teal-600/50 hover:shadow-xl"
              disabled={loading}
            >
              {loading ? <Spinner /> : (
                <>
                  <UserPlus className="h-4 w-4" /> Create account
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </>
              )}
            </Button>
          </form>

          <p className="mt-7 text-center text-sm text-gray-400">
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => navigate({ to: "/login" })}
              className="font-semibold text-teal-400 transition-colors hover:text-teal-300"
            >
              Sign in →
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
