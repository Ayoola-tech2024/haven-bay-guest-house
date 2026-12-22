"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, ArrowLeft, AlertCircle } from "lucide-react";
import { authenticate, HOTEL_INFO } from "@/lib/store";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as {
        user?: { email: string; role: "owner" | "receptionist"; name: string };
        error?: string;
      };
      if (!res.ok || !data.user) {
        setError(data.error || "Invalid email or password.");
        setLoading(false);
        return;
      }

      window.localStorage.setItem("haven_bay_auth_v1", JSON.stringify(data.user));
      router.push(data.user.role === "owner" ? "/owner" : "/reception");
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col items-center justify-center px-4 py-12">
      <div className="w-full rounded-2xl border border-[#183a28] bg-[#0c1f15]/95 p-6 shadow-2xl sm:p-8 animate-fade-in">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="text-2xl font-extrabold text-white">
            Haven Bay <span className="text-emerald-400">Guest House</span>
          </h1>
          <p className="mt-1 text-sm text-emerald-100/65">Staff Portal</p>
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-emerald-100/80">
              Email
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-[#183a28] bg-[#050f0a] px-3.5 py-2.5 text-sm text-white placeholder-emerald-100/35 outline-none transition focus:border-emerald-400"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-emerald-100/80">
              Password
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-[#183a28] bg-[#050f0a] px-3.5 py-2.5 text-sm text-white placeholder-emerald-100/35 outline-none transition focus:border-emerald-400"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-lime-500 px-5 py-3 text-sm font-bold text-emerald-950 shadow-lg shadow-lime-500/20 transition hover:bg-lime-400 disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300/80 transition hover:text-emerald-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Guest Page
          </Link>
        </div>
      </div>
      <p className="mt-4 text-xs text-emerald-100/40">{HOTEL_INFO.name}</p>
    </main>
  );
}
