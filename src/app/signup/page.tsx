"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { isDemoMode } from "@/lib/demo";

export default function SignupPage() {
  const router = useRouter();
  const demo = isDemoMode();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (demo) {
      router.push("/dashboard");
      return;
    }

    if (password !== confirm) {
      setError("비밀번호가 일치하지 않습니다.");
      return;
    }
    if (password.length < 6) {
      setError("비밀번호는 6자 이상이어야 합니다.");
      return;
    }

    setLoading(true);

    const { data, error } = await supabase.auth.signUp({ email, password });

    if (error) {
      setError("회원가입에 실패했습니다. 다시 시도해주세요.");
      setLoading(false);
      return;
    }

    if (data.user) {
      await supabase.from("users").upsert(
        {
          id: data.user.id,
          email: data.user.email ?? email,
        },
        { onConflict: "id" }
      );
    }

    router.push("/dashboard");
  };

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden hero-atmosphere px-6 py-16 text-white">
      <div className="pointer-events-none absolute inset-0 hero-grid" />
      <div
        className="pointer-events-none absolute right-10 top-20 h-56 w-56 rounded-full bg-[var(--lime)]/20 blur-3xl"
        style={{ animation: "float-soft 8s ease-in-out infinite" }}
      />

      <div className="relative z-10 mb-12 text-center">
        <button
          type="button"
          onClick={() => router.push("/")}
          className="font-display text-[clamp(2.8rem,10vw,5rem)] font-extrabold leading-none tracking-[-0.05em] transition hover:opacity-85"
        >
          SLAM <span className="text-[var(--lime)]">PICK</span>
        </button>
        <div className="mx-auto mt-5 h-px w-48 bg-gradient-to-r from-transparent via-[var(--lime)] to-transparent" />
        <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.22em] text-white/45">
          Influencer Slot Matching Platform
        </p>
      </div>

      <form onSubmit={handleSignup} className="relative z-10 flex w-full max-w-sm flex-col gap-3">
        <input
          type="email"
          placeholder="이메일"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="auth-input"
        />
        <input
          type="password"
          placeholder="비밀번호 (6자 이상)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="auth-input"
        />
        <input
          type="password"
          placeholder="비밀번호 확인"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
          className="auth-input"
        />

        {error && <p className="text-center text-sm text-[#ff8a7a]">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="mt-1 bg-[var(--lime)] px-5 py-3.5 text-sm font-bold uppercase tracking-[0.15em] text-[var(--ink)] transition hover:bg-[var(--lime-deep)] disabled:opacity-50"
        >
          {loading ? "처리 중..." : "Sign Up"}
        </button>

        <button
          type="button"
          onClick={() => router.push("/")}
          className="bg-transparent py-2 text-sm text-white/45 transition hover:text-white/80"
        >
          이미 계정이 있으신가요? 로그인
        </button>
      </form>
    </main>
  );
}
