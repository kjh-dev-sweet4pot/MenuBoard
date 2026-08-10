"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { isDemoMode } from "@/lib/demo";

interface Props {
  loggedInEmail: string | null;
  onClose: () => void;
  onSignedOut: () => void;
}

const ADMIN_EMAIL = "admin@slam-global.com";

/**
 * 기존 페이지의 "로고 클릭 → 로그인 폼" 동작을 모달로 옮긴 컴포넌트입니다.
 * 인증 로직은 기존과 동일하게 Supabase 브라우저 클라이언트를 사용합니다.
 */
export default function AuthModal({ loggedInEmail, onClose, onSignedOut }: Props) {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (isDemoMode()) {
      setLoading(false);
      router.push("/dashboard");
      return;
    }

    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);

    if (authError) {
      setError("이메일 또는 비밀번호를 확인해 주세요.");
      return;
    }

    const userEmail = data.user?.email ?? "";
    router.push(userEmail === ADMIN_EMAIL ? "/admin" : "/dashboard");
  };

  const handleSignOut = async () => {
    if (!isDemoMode()) await supabase.auth.signOut();
    onSignedOut();
    onClose();
  };

  return (
    <div
      className="lp-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="로그인"
    >
      <div
        className="lp-modal"
        style={{ maxWidth: 420 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="lp-modal-head">
          <div>
            <div className="lp-kick lp-mono">BRAND ACCOUNT</div>
            <h3 className="lp-serif">
              {loggedInEmail ? "로그인되어 있습니다" : "브랜드 계정으로 로그인"}
            </h3>
          </div>
          <button className="lp-close" onClick={onClose} aria-label="닫기">
            ×
          </button>
        </div>

        <div className="lp-modal-body">
          {loggedInEmail ? (
            <>
              <p className="lp-form-note" style={{ marginBottom: 18 }}>
                {loggedInEmail}
              </p>
              <button
                className="lp-btn"
                type="button"
                onClick={() =>
                  router.push(loggedInEmail === ADMIN_EMAIL ? "/admin" : "/dashboard")
                }
              >
                대시보드로 이동
              </button>
              <button className="lp-btn-ghost" type="button" onClick={handleSignOut}>
                로그아웃
              </button>
            </>
          ) : (
            <form className="lp-form" onSubmit={handleLogin}>
              <div>
                <label htmlFor="au-email">이메일</label>
                <input
                  id="au-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div>
                <label htmlFor="au-pw">비밀번호</label>
                <input
                  id="au-pw"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              {error && <div className="lp-form-err">{error}</div>}

              <button className="lp-btn" type="submit" disabled={loading}>
                {loading ? "로그인 중..." : "로그인"}
              </button>

              <div className="lp-auth-links">
                <button type="button" onClick={() => router.push("/signup")}>
                  계정 만들기
                </button>
                <span style={{ color: "#c9c4bd" }}>
                  캠페인 신청은 로그인 없이 가능합니다
                </span>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
