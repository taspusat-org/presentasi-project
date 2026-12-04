"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Presentation,
  ShieldCheck,
} from "lucide-react";

interface AccessGateClientProps {
  nextPath: string;
  initialError?: string;
}

export function AccessGateClient({
  nextPath,
  initialError,
}: AccessGateClientProps) {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(
    initialError === "expired"
      ? "Token akses sudah kedaluwarsa (expired). Hubungi admin untuk token baru."
      : initialError === "invalid"
        ? "Token pada tautan tidak valid atau sudah dicabut."
        : ""
  );

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!token.trim() || loading) return;

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: token.trim() }),
      });

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Token akses tidak valid.");
        setLoading(false);
        return;
      }

      router.replace(nextPath);
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server. Silakan coba lagi.");
      setLoading(false);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-grid-pattern px-4 py-12">
      {/* Ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 -top-40 mx-auto h-[420px] max-w-3xl rounded-full bg-gradient-to-r from-indigo-500/20 via-teal-400/15 to-violet-500/20 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-md">
        {/* Brand Badge */}
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-teal-400 text-white shadow-xl shadow-indigo-500/25">
            <Presentation className="h-6 w-6" />
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3 py-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Akses Terbatas
          </div>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
            Presentasi Hub
          </h1>
          <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
            Masukkan token akses untuk membuka galeri dan dokumen presentasi.
          </p>
        </div>

        {/* Glass Card */}
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-zinc-200/90 bg-white/90 p-6 shadow-2xl shadow-indigo-500/10 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-900/80 sm:p-7"
        >
          <label
            htmlFor="access-token"
            className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
          >
            Token Akses
          </label>

          <div className="relative">
            <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              id="access-token"
              name="token"
              type={showToken ? "text" : "password"}
              value={token}
              onChange={(e) => {
                setToken(e.target.value);
                if (error) setError("");
              }}
              placeholder="Masukkan kode token..."
              autoComplete="current-password"
              autoFocus
              required
              className="w-full rounded-2xl border border-zinc-200 bg-zinc-50 py-3 pl-10 pr-11 font-mono text-sm text-zinc-900 placeholder:font-sans placeholder:text-zinc-400 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-indigo-400 dark:focus:bg-white/[0.07]"
            />
            <button
              type="button"
              onClick={() => setShowToken((prev) => !prev)}
              aria-label={showToken ? "Sembunyikan token" : "Tampilkan token"}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-zinc-400 transition hover:text-zinc-700 dark:hover:text-zinc-200"
            >
              {showToken ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-3.5 flex items-start gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !token.trim()}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-teal-500 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Memverifikasi...
              </>
            ) : (
              <>
                Masuk ke Presentasi
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>

          <p className="mt-4 text-center text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
            Sesi tersimpan aman selama 7 hari di browser ini. Hubungi admin jika
            Anda belum memiliki token akses.
          </p>
        </form>
      </div>
    </main>
  );
}
