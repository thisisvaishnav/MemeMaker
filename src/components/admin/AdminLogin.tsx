import React, { useState, useEffect, useRef } from "react";
import {
  adminSignIn,
  getAdminSession,
  syncAdminSessionCookie,
} from "../../lib/adminAuth";

const MAX_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 60;

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(true);
  const [attempts, setAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [countdown, setCountdown] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const denied =
      new URLSearchParams(window.location.search).get("denied") === "1";

    getAdminSession().then(async (session) => {
      if (session && !denied) {
        // Refresh the guard cookie before handing over to the server-rendered route.
        // If the cookie cannot be written, stay here instead of redirect-looping.
        if (await syncAdminSessionCookie()) {
          window.location.href = "/admin/templates";
          return;
        }
      }

      if (session && denied) {
        setError(
          "This account does not have admin privileges. Sign in with an admin account."
        );
      }

      setIsChecking(false);
    });
  }, []);

  // Countdown timer tick when locked out
  useEffect(() => {
    if (lockedUntil === null) return;

    const tick = () => {
      const remaining = Math.ceil((lockedUntil - Date.now()) / 1000);
      if (remaining <= 0) {
        setLockedUntil(null);
        setAttempts(0);
        setCountdown(0);
        setError(null);
        if (intervalRef.current) clearInterval(intervalRef.current);
      } else {
        setCountdown(remaining);
      }
    };

    tick();
    intervalRef.current = setInterval(tick, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [lockedUntil]);

  const isLocked = lockedUntil !== null && Date.now() < lockedUntil;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLocked) return;

    setError(null);
    setLoading(true);

    try {
      const res = await adminSignIn(email, password);

      if (!res.success) {
        const newAttempts = attempts + 1;
        setAttempts(newAttempts);

        if (newAttempts >= MAX_ATTEMPTS) {
          const until = Date.now() + LOCKOUT_SECONDS * 1000;
          setLockedUntil(until);
          setError(
            `Too many failed attempts. Please wait ${LOCKOUT_SECONDS} seconds before trying again.`
          );
        } else {
          const remaining = MAX_ATTEMPTS - newAttempts;
          setError(
            `${res.error || "Login failed."} ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
          );
        }
        setLoading(false);
        return;
      }

      window.location.href = "/admin/templates";
    } catch (err: any) {
      setError(err?.message || "An unexpected error occurred.");
      setLoading(false);
    }
  };

  if (isChecking) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#19bde7] border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#202020] p-8 shadow-2xl">
        <div className="text-center mb-8">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#19bde7] text-black font-black text-xl">
            M
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Admin Portal
          </h1>
          <p className="mt-1 text-xs text-gray-400">
            Sign in with your admin credentials to manage meme templates
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-red-500/30 bg-red-500/10 p-3.5 text-xs text-red-400">
            {error}
            {isLocked && countdown > 0 && (
              <span className="ml-1 font-semibold">({countdown}s)</span>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
              Admin Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLocked}
              placeholder="admin@mememaker.com"
              className="w-full rounded-lg border border-white/15 bg-[#151515] px-3.5 py-2.5 text-sm text-white placeholder-gray-600 outline-none focus:border-[#19bde7] transition-colors disabled:opacity-40"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLocked}
              placeholder="••••••••••••"
              className="w-full rounded-lg border border-white/15 bg-[#151515] px-3.5 py-2.5 text-sm text-white placeholder-gray-600 outline-none focus:border-[#19bde7] transition-colors disabled:opacity-40"
            />
          </div>

          <button
            type="submit"
            disabled={loading || isLocked}
            className="w-full mt-2 rounded-lg bg-[#19bde7] px-4 py-2.5 text-sm font-semibold text-black transition-all hover:bg-[#15a8cf] disabled:opacity-50"
          >
            {loading
              ? "Verifying..."
              : isLocked
                ? `Locked — wait ${countdown}s`
                : "Sign In to Admin Panel"}
          </button>
        </form>

        <div className="mt-6 border-t border-white/10 pt-4 text-center">
          <a
            href="/edit"
            className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
          >
            ← Back to Public Editor
          </a>
        </div>
      </div>
    </div>
  );
}
