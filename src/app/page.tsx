"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase";
import {
  Cart,
  EMPTY_CART,
  HEADLINE_STATS,
  Reference,
  SLOT_TYPES,
  SlotType,
  TOTAL_REMAINING,
  formatKRW,
  formatReach,
  summarize,
} from "@/lib/menu";
import BudgetPlanner from "@/components/BudgetPlanner";
import CaseBlock from "@/components/CaseBlock";
import ReferenceModal from "@/components/ReferenceModal";
import ApplyModal from "@/components/ApplyModal";
import AuthModal from "@/components/AuthModal";
import "./landing.css";

export default function Home() {
  const supabase = useMemo(() => createClient(), []);

  const [budget, setBudget] = useState(0);
  const [cart, setCart] = useState<Cart>({ ...EMPTY_CART });

  const [applyOpen, setApplyOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [activeRef, setActiveRef] = useState<{
    slotType: SlotType;
    reference: Reference;
  } | null>(null);

  const [loggedInEmail, setLoggedInEmail] = useState<string | null>(null);
  const [barVisible, setBarVisible] = useState(false);

  const casesRef = useRef<HTMLDivElement>(null);

  const summary = useMemo(() => summarize(cart, budget), [cart, budget]);

  /* 로그인 상태 확인 — 기존 동작 유지 */
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    supabase.auth.getUser().then(({ data }: any) => {
      setLoggedInEmail(data.user?.email ?? null);
    });
  }, [supabase]);

  /* 슬롯을 하나라도 담으면 하단 요약 바 노출 */
  useEffect(() => {
    setBarVisible(summary.totalSlots > 0);
  }, [summary.totalSlots]);

  const scrollTo = useCallback((id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const addSlot = useCallback((t: SlotType) => {
    setCart((prev) => {
      const current = prev[t.id];
      const next =
        current === 0
          ? Math.min(t.minOrder, t.remainingSlots)
          : Math.min(current + 1, t.remainingSlots);
      return { ...prev, [t.id]: next };
    });
    // 담은 직후 플래너로 이동시켜 예산과의 관계를 바로 보여줍니다
    setTimeout(() => scrollTo("planner"), 120);
  }, [scrollTo]);

  return (
    <div className="lp">
      {/* ── 네비게이션 ── */}
      <nav className="lp-nav">
        <div className="lp-wrap">
          <button
            className="lp-logo"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          >
            SLAM PICK
          </button>
          <div className="lp-navlinks">
            <button className="lp-hide-sm" onClick={() => scrollTo("cases")}>
              유형
            </button>
            <button className="lp-hide-sm" onClick={() => scrollTo("cases")}>
              케이스
            </button>
            <button onClick={() => setAuthOpen(true)}>
              {loggedInEmail ? "내 캠페인" : "로그인"}
            </button>
            <button className="lp-navcta" onClick={() => scrollTo("planner")}>
              예산으로 시작하기
            </button>
          </div>
        </div>
      </nav>

      {/* ── 히어로 ── */}
      <header className="lp-hero">
        <div className="lp-wrap">
          <div className="lp-issue lp-mono">SLOT CASEBOOK — 2026</div>

          <h1 className="lp-h1 lp-serif">
            기억되는 광고 말고,
            <br />
            <u>사러 가게 만드는</u> 광고.
          </h1>

          <div className="lp-deck">
            <p>
              대부분의 인플루언서 캠페인은 &lsquo;갖고 싶다&rsquo;에서 멈춥니다. SLAM PICK은
              촬영 장소를 판매처로, 화자를 약사로, 노출 시점을 시술 직후로 옮겨 그다음 한
              걸음을 설계합니다. 아래는 실제로 그 한 걸음이 일어난 기록입니다.
            </p>
            <div className="lp-statrow">
              {HEADLINE_STATS.map((s) => (
                <div key={s.label}>
                  <div className="lp-stat-v lp-mono">
                    {s.value}
                    {s.unit && <sup>{s.unit}</sup>}
                  </div>
                  <div className="lp-stat-k">{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* ── 예산 플래너 ── */}
          <BudgetPlanner
            budget={budget}
            setBudget={setBudget}
            cart={cart}
            setCart={setCart}
            onApply={() => setApplyOpen(true)}
          />
        </div>
      </header>

      {/* ── 케이스 ── */}
      <main className="lp-sec" id="cases" ref={casesRef}>
        <div className="lp-wrap">
          <div className="lp-shead">
            <h2>광고 유형과 기록</h2>
            <span>
              {SLOT_TYPES.length}개 유형 · 슬롯 단위 판매 · VAT 별도 · 이번 분기 잔여{" "}
              {TOTAL_REMAINING}슬롯
            </span>
          </div>

          {SLOT_TYPES.map((t) => (
            <CaseBlock
              key={t.id}
              slotType={t}
              quantity={cart[t.id]}
              onAdd={() => addSlot(t)}
              onOpenReference={(reference) => setActiveRef({ slotType: t, reference })}
            />
          ))}
        </div>
      </main>

      {/* ── 인용 ── */}
      <section className="lp-quote">
        <div className="lp-wrap">
          <p className="lp-serif">
            영상이 끝난 자리에
            <br />
            살 곳이 남아 있어야 합니다.
          </p>
          <div className="lp-who lp-mono">SLAM PICK — SLOT MATCHING PLATFORM</div>
        </div>
      </section>

      {/* ── CTA ── */}
      <div className="lp-wrap">
        <section className="lp-cta">
          <div>
            <h2 className="lp-serif">
              이번 분기 슬롯,
              <br />
              아직 {TOTAL_REMAINING}개 남았습니다.
            </h2>
            <p>
              예산을 남기고 가시면 영업일 1일 내 조합안과 크리에이터 후보를 보내드립니다.
            </p>
          </div>
          <button className="lp-cta-btn" onClick={() => scrollTo("planner")}>
            예산 넣고 시작하기 →
          </button>
        </section>

        <footer className="lp-foot">
          <span>© {new Date().getFullYear()} SLAM PICK · 슬롯 분할형 인플루언서 공동 마케팅 플랫폼</span>
          <span>
            단가와 성과 수치는 최근 집행 실적 기준이며 보장 수치가 아닙니다 ·{" "}
            <a href="mailto:tjswo@slam-global.com">tjswo@slam-global.com</a>
          </span>
        </footer>
      </div>

      {/* ── 하단 고정 요약 바 ── */}
      <div className={`lp-bar${barVisible ? " lp-bar-on" : ""}`} aria-hidden={!barVisible}>
        <div className="lp-wrap">
          <div className="lp-bar-stats">
            <div className="lp-bar-item">
              <span className="k lp-mono">SLOTS</span>
              <span className="v lp-mono">{summary.totalSlots}</span>
            </div>
            <div className="lp-bar-item">
              <span className="k lp-mono">합계</span>
              <span className="v lp-mono">{formatKRW(summary.totalCost)}</span>
            </div>
            <div className="lp-bar-item">
              <span className="k lp-mono">예상 도달</span>
              <span className="v lp-mono">{formatReach(summary.estReach)}</span>
            </div>
          </div>
          <button
            className="lp-bar-btn"
            onClick={() => setApplyOpen(true)}
            tabIndex={barVisible ? 0 : -1}
          >
            신청하기 →
          </button>
        </div>
      </div>

      {/* ── 모달 ── */}
      {activeRef && (
        <ReferenceModal
          slotType={activeRef.slotType}
          reference={activeRef.reference}
          onClose={() => setActiveRef(null)}
        />
      )}

      {applyOpen && (
        <ApplyModal
          cart={cart}
          budget={budget}
          onClose={() => setApplyOpen(false)}
          onSuccess={() => setCart({ ...EMPTY_CART })}
        />
      )}

      {authOpen && (
        <AuthModal
          loggedInEmail={loggedInEmail}
          onClose={() => setAuthOpen(false)}
          onSignedOut={() => setLoggedInEmail(null)}
        />
      )}
    </div>
  );
}
