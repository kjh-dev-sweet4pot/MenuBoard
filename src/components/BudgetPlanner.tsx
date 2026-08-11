"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import {
  Cart,
  GOALS,
  GoalId,
  SLOT_TYPES,
  SlotTypeId,
  EMPTY_CART,
  formatKorean,
  formatKRW,
  formatReach,
  planBudget,
  summarize,
} from "@/lib/menu";

const PRESETS = [3_000_000, 5_000_000, 9_000_000, 15_000_000, 30_000_000];

interface Props {
  budget: number;
  setBudget: (n: number) => void;
  cart: Cart;
  setCart: (c: Cart) => void;
  onApply: () => void;
  defaultOpen?: boolean;
}

export default function BudgetPlanner({
  budget,
  setBudget,
  cart,
  setCart,
  onApply,
  defaultOpen = true,
}: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const [goals, setGoals] = useState<GoalId[]>(["shelf"]);
  const [raw, setRaw] = useState<string>(budget ? String(budget) : "");
  const [animKey, setAnimKey] = useState(0);
  const panelId = useId();

  const summary = useMemo(() => summarize(cart, budget), [cart, budget]);
  const over = summary.totalCost > budget && budget > 0;

  const openPanel = useCallback(() => {
    setOpen(true);
    setAnimKey((k) => k + 1);
  }, []);

  const toggle = () => {
    if (open) setOpen(false);
    else openPanel();
  };

  useEffect(() => {
    const onOpen = () => openPanel();
    window.addEventListener("lp:open-planner", onOpen);
    if (window.location.hash === "#planner") onOpen();
    const onHash = () => {
      if (window.location.hash === "#planner") onOpen();
    };
    window.addEventListener("hashchange", onHash);
    return () => {
      window.removeEventListener("lp:open-planner", onOpen);
      window.removeEventListener("hashchange", onHash);
    };
  }, [openPanel]);

  const toggleGoal = (id: GoalId) => {
    setGoals((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]
    );
  };

  const handleBudgetInput = (v: string) => {
    const digits = v.replace(/[^\d]/g, "").slice(0, 12);
    setRaw(digits);
    setBudget(digits ? parseInt(digits, 10) : 0);
  };

  const suggest = () => {
    if (budget <= 0) return;
    setCart(planBudget(budget, goals).cart);
  };

  const step = (id: SlotTypeId, delta: number) => {
    const type = SLOT_TYPES.find((t) => t.id === id)!;
    const current = cart[id];
    let next = current + delta;

    if (delta > 0 && current === 0) next = type.minOrder;
    if (delta < 0 && current <= type.minOrder) next = 0;

    next = Math.max(0, Math.min(next, type.remainingSlots));
    setCart({ ...cart, [id]: next });
  };

  return (
    <section
      className={`lp-planner${open ? " lp-planner-open" : " lp-planner-closed"}`}
      id="planner"
    >
      <button
        type="button"
        className="lp-planner-toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={toggle}
      >
        <div className="lp-planner-toggle-copy">
          <div className="lp-planner-kicker lp-mono">START HERE</div>
          <h2 className="lp-serif">예산을 적으면, 케이스가 바뀝니다.</h2>
          <p className="lp-planner-lede">
            목표를 고르고 예산을 넣으면 잔여 슬롯 안에서 집행 가능한 조합을 제안합니다. <br/>
            슬롯 수는 직접 조정할 수 있고, 조정한 그대로 신청됩니다.
          </p>
          <div
            className={`lp-planner-peek lp-mono${
              !open && summary.totalSlots > 0 ? " lp-planner-peek-on" : ""
            }`}
          >
            {!open && summary.totalSlots > 0
              ? `선택 ${summary.totalSlots}슬롯 · ${formatKRW(summary.totalCost)}`
              : "\u00a0"}
          </div>
        </div>
        <span className="lp-planner-chevron-wrap" aria-hidden>
          <span className="lp-planner-chevron">+</span>
        </span>
      </button>

      <div
        id={panelId}
        className="lp-planner-panel"
        aria-hidden={!open}
        inert={!open || undefined}
      >
        <div className="lp-planner-panel-inner">
          <div className="lp-planner-grid" key={animKey}>
            <div className="lp-planner-col lp-planner-col-main">
              <div className="lp-goals">
                <div className="lp-goals-label lp-mono">STEP 1 — 목표 (복수 선택)</div>
                <div className="lp-goal-list">
                  {GOALS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      className="lp-goal"
                      aria-pressed={goals.includes(g.id)}
                      onClick={() => toggleGoal(g.id)}
                      tabIndex={open ? 0 : -1}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="lp-alloc">
                <div
                  className="lp-goals-label lp-mono"
                  style={{ padding: "18px 0 4px" }}
                >
                  STEP 3 — 슬롯 조정
                </div>
                {SLOT_TYPES.map((t) => {
                  const qty = cart[t.id];
                  const soldOut = t.remainingSlots === 0;
                  return (
                    <div className="lp-alloc-row" key={t.id}>
                      <div className="lp-alloc-name">
                        {t.name}
                        <span>
                          {formatKRW(t.unitPrice)} / 슬롯 · 잔여 {t.remainingSlots}
                          {t.minOrder > 1 && ` · 최소 ${t.minOrder}슬롯`}
                        </span>
                      </div>
                      <div className="lp-stepper">
                        <button
                          type="button"
                          onClick={() => step(t.id, -1)}
                          disabled={qty === 0}
                          tabIndex={open ? 0 : -1}
                          aria-label={`${t.name} 슬롯 줄이기`}
                        >
                          −
                        </button>
                        <span className="lp-qty lp-mono">{qty}</span>
                        <button
                          type="button"
                          onClick={() => step(t.id, 1)}
                          disabled={soldOut || qty >= t.remainingSlots}
                          tabIndex={open ? 0 : -1}
                          aria-label={`${t.name} 슬롯 늘리기`}
                        >
                          +
                        </button>
                      </div>
                      <div
                        className={`lp-alloc-cost lp-mono${qty === 0 ? " lp-zero" : ""}`}
                      >
                        {qty === 0 ? "—" : formatKRW(qty * t.unitPrice)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lp-field lp-planner-col lp-planner-col-side">
              <div className="lp-field-label lp-mono">STEP 2 — CAMPAIGN BUDGET</div>
              <div className="lp-input-row">
                <input
                  inputMode="numeric"
                  value={raw ? parseInt(raw, 10).toLocaleString("ko-KR") : ""}
                  onChange={(e) => handleBudgetInput(e.target.value)}
                  placeholder="9,000,000"
                  aria-label="캠페인 예산"
                  tabIndex={open ? 0 : -1}
                />
                <span className="lp-unit">KRW</span>
              </div>

              <div className="lp-presets">
                {PRESETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={budget === p}
                    tabIndex={open ? 0 : -1}
                    onClick={() => {
                      setRaw(String(p));
                      setBudget(p);
                    }}
                  >
                    {formatKorean(p)}
                  </button>
                ))}
              </div>

              <button
                className="lp-btn"
                type="button"
                onClick={suggest}
                disabled={budget <= 0}
                tabIndex={open ? 0 : -1}
              >
                이 예산으로 조합 제안받기
              </button>

              <div className="lp-out">
                <div className="lp-out-row">
                  <span>선택 슬롯</span>
                  <b className="lp-mono">{summary.totalSlots}슬롯</b>
                </div>
                <div className={`lp-out-row${over ? " lp-over" : ""}`}>
                  <span>합계 (VAT 별도)</span>
                  <b className="lp-mono">{formatKRW(summary.totalCost)}</b>
                </div>
                <div className="lp-out-row">
                  <span>{over ? "초과 금액" : "남은 예산"}</span>
                  <b className="lp-mono">
                    {formatKRW(Math.abs(summary.remainingBudget))}
                  </b>
                </div>
                <div className="lp-out-row">
                  <span>예상 누적 도달</span>
                  <b className="lp-mono">{formatReach(summary.estReach)}</b>
                </div>
                <div className="lp-out-row">
                  <span>예상 CPM</span>
                  <b className="lp-mono">
                    {summary.cpm > 0 ? formatKRW(summary.cpm) : "—"}
                  </b>
                </div>
              </div>

              {over && (
                <p className="lp-warn">
                  예산을 {formatKRW(summary.totalCost - budget)} 초과했습니다. 슬롯을
                  줄이거나 예산을 조정해 주세요. 초과 상태로도 신청은 가능하며, 담당자가
                  조정안을 함께 회신드립니다.
                </p>
              )}

              <button
                className="lp-btn"
                type="button"
                onClick={onApply}
                disabled={summary.totalSlots === 0}
                tabIndex={open ? 0 : -1}
                style={{ marginTop: 14 }}
              >
                {summary.totalSlots === 0
                  ? "슬롯을 먼저 선택해 주세요"
                  : `${summary.totalSlots}슬롯 신청하기 →`}
              </button>

              {summary.totalSlots > 0 && (
                <button
                  className="lp-btn-ghost"
                  type="button"
                  tabIndex={open ? 0 : -1}
                  onClick={() => setCart({ ...EMPTY_CART })}
                >
                  선택 초기화
                </button>
              )}

              <p className="lp-form-note" style={{ marginTop: 14 }}>
                예상 도달·CPM은  <br/> 최근 집행 실적 평균에 기반한 추정치이며 <strong> 보장 수치가 아닙니다.</strong>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
