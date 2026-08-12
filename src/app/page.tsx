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
import CasesSection from "@/components/CasesSection";
import ReferenceModal from "@/components/ReferenceModal";
import ApplyModal from "@/components/ApplyModal";
import AuthModal from "@/components/AuthModal";
import "./landing.css";

const NAV_H = 66;
/** 네비 바로 아래 — 제목이 상단에 붙도록 */
const CASES_SCROLL_GAP = 0;
const HERO_SNAP_MS = 980;
/** 애니 끝난 뒤 트랙패드 관성 무시 */
const HERO_SNAP_COOLDOWN_MS = 280;

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** 「광고 유형과 기록」제목이 네비 바로 아래에 오도록 */
function getCasesScrollTop() {
  const cases = document.getElementById("cases");
  if (!cases) return 0;

  // 리빌 transform 영향을 피하기 위해 섹션 기준 + 패딩으로 계산
  const casesTop = cases.getBoundingClientRect().top + window.scrollY;
  const casesPad = parseFloat(getComputedStyle(cases).paddingTop) || 0;
  const shead = cases.querySelector<HTMLElement>(".lp-shead");
  const sheadPad = shead
    ? parseFloat(getComputedStyle(shead).paddingTop) || 0
    : 0;

  return Math.max(0, casesTop + casesPad + sheadPad - NAV_H - CASES_SCROLL_GAP);
}

/** 가속 → 긴 감속. 후반부가 더 부드럽게 착지 */
function easeInOutSoftLand(t: number) {
  if (t < 0.38) {
    const x = t / 0.38;
    return 0.32 * x * x * x;
  }
  const x = (t - 0.38) / 0.62;
  return 0.32 + 0.68 * (1 - Math.pow(1 - x, 4));
}

function setScrollLock(locked: boolean) {
  const html = document.documentElement;
  if (locked) {
    html.style.scrollBehavior = "auto";
    html.style.overscrollBehavior = "none";
  } else {
    html.style.scrollBehavior = "";
    html.style.overscrollBehavior = "";
  }
}

function animateScrollTo(
  targetY: number,
  durationMs: number,
  onDone?: () => void
) {
  if (prefersReducedMotion() || durationMs <= 0) {
    window.scrollTo({ top: targetY, left: 0, behavior: "auto" });
    onDone?.();
    return () => {};
  }

  const startY = window.scrollY;
  const delta = targetY - startY;
  if (Math.abs(delta) < 1) {
    onDone?.();
    return () => {};
  }

  let raf = 0;
  let cancelled = false;
  const start = performance.now();

  const tick = (now: number) => {
    if (cancelled) return;
    const t = Math.min(1, (now - start) / durationMs);
    const eased = easeInOutSoftLand(t);
    window.scrollTo({
      top: startY + delta * eased,
      left: 0,
      behavior: "auto",
    });
    if (t < 1) {
      raf = window.requestAnimationFrame(tick);
    } else {
      window.scrollTo({ top: targetY, left: 0, behavior: "auto" });
      onDone?.();
    }
  };

  raf = window.requestAnimationFrame(tick);
  return () => {
    cancelled = true;
    window.cancelAnimationFrame(raf);
  };
}

function useReveal<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (prefersReducedMotion()) {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -4% 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, inView };
}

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
  const [heroReady, setHeroReady] = useState(false);

  const casesReveal = useReveal<HTMLElement>();
  const plannerReveal = useReveal<HTMLElement>();
  const quoteReveal = useReveal<HTMLElement>();
  const ctaReveal = useReveal<HTMLDivElement>();

  const snapLockRef = useRef(false);
  const snapTargetRef = useRef(0);
  const snapUnlockTimerRef = useRef<number | null>(null);
  const cancelScrollRef = useRef<(() => void) | null>(null);
  const touchStartYRef = useRef(0);

  const summary = useMemo(() => summarize(cart, budget), [cart, budget]);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setHeroReady(true);
      return;
    }
    const id = window.requestAnimationFrame(() => setHeroReady(true));
    return () => window.cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    supabase.auth.getUser().then(({ data }: any) => {
      setLoggedInEmail(data.user?.email ?? null);
    });
  }, [supabase]);

  useEffect(() => {
    setBarVisible(summary.totalSlots > 0);
  }, [summary.totalSlots]);

  const endSnapLock = useCallback(() => {
    if (snapUnlockTimerRef.current !== null) {
      window.clearTimeout(snapUnlockTimerRef.current);
      snapUnlockTimerRef.current = null;
    }
    snapLockRef.current = false;
    setScrollLock(false);
  }, []);

  useEffect(() => {
    return () => {
      cancelScrollRef.current?.();
      endSnapLock();
    };
  }, [endSnapLock]);

  const scrollToCases = useCallback(
    (smooth = true) => {
      // 애니·쿨다운 중이면 끊지 않고 무시
      if (snapLockRef.current) return;

      const top = getCasesScrollTop();
      snapTargetRef.current = top;

      snapLockRef.current = true;
      setScrollLock(true);
      if (snapUnlockTimerRef.current !== null) {
        window.clearTimeout(snapUnlockTimerRef.current);
        snapUnlockTimerRef.current = null;
      }

      const release = () => {
        cancelScrollRef.current = null;
        window.scrollTo({ top: snapTargetRef.current, left: 0, behavior: "auto" });
        // 애니 직후 관성 스크롤까지 잠시 더 잠금
        snapUnlockTimerRef.current = window.setTimeout(() => {
          snapLockRef.current = false;
          snapUnlockTimerRef.current = null;
          setScrollLock(false);
        }, HERO_SNAP_COOLDOWN_MS);
      };

      if (!smooth || prefersReducedMotion()) {
        window.scrollTo({ top, left: 0, behavior: "auto" });
        release();
        return;
      }

      cancelScrollRef.current = animateScrollTo(top, HERO_SNAP_MS, release);
    },
    []
  );

  const snapFromHero = useCallback(() => {
    if (snapLockRef.current) return;
    scrollToCases(true);
  }, [scrollToCases]);

  /** 히어로: 아주 작은 스크롤에도 스냅 / 애니 중 입력은 전부 무시 */
  useEffect(() => {
    if (prefersReducedMotion()) return;

    const inHeroZone = () => window.scrollY < window.innerHeight * 0.55;

    const blockIfLocked = (e: Event) => {
      if (!snapLockRef.current) return false;
      e.preventDefault();
      return true;
    };

    const onWheel = (e: WheelEvent) => {
      if (blockIfLocked(e)) return;
      if (!inHeroZone()) return;
      // 아래로 아주 조금만 움직여도 즉시 스냅
      if (e.deltaY <= 0) return;
      e.preventDefault();
      snapFromHero();
    };

    const onTouchStart = (e: TouchEvent) => {
      touchStartYRef.current = e.touches[0]?.clientY ?? 0;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (blockIfLocked(e)) return;
      if (!inHeroZone()) return;
      const y = e.touches[0]?.clientY ?? 0;
      const dy = touchStartYRef.current - y;
      if (dy <= 1) return;
      e.preventDefault();
      snapFromHero();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const scrollKeys = ["PageDown", "PageUp", " ", "ArrowDown", "ArrowUp", "Home", "End"];
      if (snapLockRef.current) {
        if (scrollKeys.includes(e.key)) e.preventDefault();
        return;
      }
      if (!inHeroZone()) return;
      if (!["PageDown", " ", "ArrowDown"].includes(e.key)) return;
      if (
        e.key === " " &&
        (e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement)
      ) {
        return;
      }
      e.preventDefault();
      snapFromHero();
    };

    // 잠금 중 네이티브 스크롤이 새면 목표 쪽으로 보정하지 않고 입력만 차단
    // (매 프레임 애니매이션이 scrollTo 로 위치를 소유)
    const onScroll = () => {
      if (!snapLockRef.current || cancelScrollRef.current) return;
      // 쿨다운 구간: 최종 위치에 고정
      window.scrollTo({ top: snapTargetRef.current, left: 0, behavior: "auto" });
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll);
    };
  }, [snapFromHero]);

  const scrollTo = useCallback(
    (id: string) => {
      if (id === "cases") {
        if (snapLockRef.current) return;
        scrollToCases(true);
        return;
      }
      if (id === "planner") {
        window.dispatchEvent(new Event("lp:open-planner"));
      }
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    [scrollToCases]
  );

  const addSlot = useCallback(
    (t: SlotType) => {
      setCart((prev) => {
        const current = prev[t.id];
        const next =
          current === 0
            ? Math.min(t.minOrder, t.remainingSlots)
            : Math.min(current + 1, t.remainingSlots);
        return { ...prev, [t.id]: next };
      });
      setTimeout(() => scrollTo("planner"), 120);
    },
    [scrollTo]
  );

  return (
    <div className={`lp${heroReady ? " lp-ready" : ""}`}>
      <nav className="lp-nav">
        <div className="lp-wrap">
          <button
            className="lp-logo"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          >
            SLAM PICK
          </button>
          <div className="lp-navlinks">
            <button
              className="lp-hide-sm"
              style={{ ["--d" as string]: 0 }}
              onClick={() => scrollTo("cases")}
            >
              유형
            </button>
            <button
              className="lp-hide-sm"
              style={{ ["--d" as string]: 1 }}
              onClick={() => scrollTo("cases")}
            >
              케이스
            </button>
            <button
              style={{ ["--d" as string]: 2 }}
              onClick={() => setAuthOpen(true)}
            >
              {loggedInEmail ? "내 캠페인" : "로그인"}
            </button>
            <button
              className="lp-navcta"
              style={{ ["--d" as string]: 3 }}
              onClick={() => scrollTo("planner")}
            >
              예산으로 시작하기
            </button>
          </div>
        </div>
      </nav>

      <header className="lp-hero">
        <div className="lp-wrap">
          <div className="lp-hero-stage">
            <div
              className="lp-issue lp-mono lp-hero-anim"
              style={{ ["--d" as string]: 0 }}
            >
              SLOT CASEBOOK — 2026
            </div>

            <h1
              className="lp-h1 lp-serif lp-hero-anim"
              style={{ ["--d" as string]: 1 }}
            >
              기억되는 컨텐츠,
              <br />
              <span className="lp-h1-line">사러 가게 만드는 광고.</span>
            </h1>

            <div className="lp-deck lp-hero-anim lp-hero-late">
              <div className="lp-pitch">
                <p className="lp-pitch-lead">
                  대부분의 인플루언서 캠페인은 &lsquo;갖고 싶다&rsquo;에서 멈춥니다.
                  <br />
                  BRAND SLAM은 캠페인 안에 이 세 가지를 녹여냅니다.
                </p>
                <ol className="lp-pitch-list">
                  <li>
                    <span className="lp-pitch-no lp-mono">01</span>
                    <span className="lp-pitch-item">제품이 실제로 팔리는 판매처</span>
                  </li>
                  <li>
                    <span className="lp-pitch-no lp-mono">02</span>
                    <span className="lp-pitch-item">신뢰성 있는 화자</span>
                  </li>
                  <li>
                    <span className="lp-pitch-no lp-mono">03</span>
                    <span className="lp-pitch-item">사게 만드는 소비자의 심리</span>
                  </li>
                </ol>
              </div>

              <div className="lp-stats">
                <div className="lp-statrow">
                  {HEADLINE_STATS.map((s) => (
                    <div key={s.label}>
                      <div className="lp-stat-v lp-mono">
                        {s.value}
                        {s.unit && <span className="lp-stat-unit">{s.unit}</span>}
                        <sup className="lp-stat-mark" aria-hidden>
                          *
                        </sup>
                      </div>
                      <div className="lp-stat-k">{s.label}</div>
                    </div>
                  ))}
                </div>
                <p className="lp-stat-note">
                  *성과 수치는 최근 집행 실적 기준이며 보장 수치가 아닙니다
                </p>
              </div>

              <p className="lp-pitch-close lp-serif">
                <span className="lp-pitch-close-lead">
                  우리는 더 높은 목표를 향해 설계합니다.
                </span>
                <span className="lp-pitch-close-line">
                  아래는 실제로 그 한 걸음이 일어난 기록입니다.
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            className="lp-scrollcue"
            onClick={() => scrollTo("cases")}
            aria-label="광고 유형과 기록으로 스크롤"
          >
            <span className="lp-scrollcue-label lp-mono">SCROLL</span>
            <span className="lp-scrollcue-line" aria-hidden />
          </button>
        </div>
      </header>

      <main
        className={`lp-sec lp-reveal${casesReveal.inView ? " lp-sec-in lp-reveal-in" : ""}`}
        id="cases"
        ref={casesReveal.ref}
      >
        <div className="lp-wrap">
          <div className="lp-shead">
            <h2>광고 유형과 기록</h2>
            <span>
              <strong>{SLOT_TYPES.length}개 유형 · 슬롯 단위 판매 · VAT 별도 · 이번 분기 잔여{" "}
              {TOTAL_REMAINING}슬롯</strong>
            </span>
          </div>

          <CasesSection
            cart={cart}
            onAdd={addSlot}
            inView={casesReveal.inView}
            onOpenReference={(slotType, reference) =>
              setActiveRef({ slotType, reference })
            }
          />
        </div>
      </main>

      <section
        ref={plannerReveal.ref}
        className={`lp-planner-sec lp-reveal${plannerReveal.inView ? " lp-reveal-in" : ""}`}
        id="planner-sec"
      >
        <div className="lp-wrap">
          <BudgetPlanner
            budget={budget}
            setBudget={setBudget}
            cart={cart}
            setCart={setCart}
            onApply={() => setApplyOpen(true)}
            defaultOpen={false}
          />
        </div>
      </section>

      <section
        ref={quoteReveal.ref}
        className={`lp-quote lp-reveal${quoteReveal.inView ? " lp-reveal-in" : ""}`}
      >
        <div className="lp-wrap">
          <p className="lp-serif">
            영상이 끝난 자리에
            <br />
            소비자가 남아 있어야 합니다.
          </p>
          <div className="lp-who">더 높은 목표를 향해 함께 나아갑니다.</div>
        </div>
      </section>

      <div
        ref={ctaReveal.ref}
        className={`lp-wrap lp-reveal${ctaReveal.inView ? " lp-reveal-in" : ""}`}
      >
        <section className="lp-cta">
          <div>
            <h2 className="lp-serif">
              이번 분기 슬롯,
              <br />
              아직 {TOTAL_REMAINING}개 남았습니다.
            </h2>
            <p className="lp-cta-note">
              예산을 남겨주시면 00일
              <sup className="lp-cta-asterisk" aria-hidden>
                *
              </sup>
              내에 <br/> 캠페인 조합안과 크리에이터 후보를 보내드립니다.
              <br />
              <span className="lp-cta-note-foot">* 영업일 기준</span>
            </p>
          </div>
          <button className="lp-cta-btn" onClick={() => scrollTo("planner")}>
            예산 넣고 시작하기 →
          </button>
        </section>

        <footer className="lp-foot">
          <span>© {new Date().getFullYear()} BRAND SLAM</span>
          <span className="lp-foot-meta">
            단가와 성과 수치는 최근 집행 실적 기준이며 보장 수치가 아닙니다
            <a className="lp-foot-mail" href="mailto:BETA@slam-global.com">
              BETA@slam-global.com
            </a>
          </span>
        </footer>
      </div>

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
