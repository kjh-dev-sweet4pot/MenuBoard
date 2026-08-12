"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { Cart, Reference, SlotType, SlotTypeId } from "@/lib/menu";
import { SLOT_TYPES, formatKRW } from "@/lib/menu";

/** 리스트 ↔ 상세 레이아웃 슬라이드 길이 (CSS와 맞출 것) */
const LAYOUT_MS = 720;
/** 목록 간 전환: 페이드 아웃 후 교체 (CSS .lp-pane-out 과 맞출 것) */
const SWITCH_OUT_MS = 420;

interface Props {
  cart: Cart;
  onAdd: (t: SlotType) => void;
  onOpenReference: (slotType: SlotType, reference: Reference) => void;
  /** 처음 펼쳐둘 유형 id. null이면 전부 접힘 */
  defaultOpenId?: SlotTypeId | null;
  /** 부모가 섹션 진입을 알려주면 01–04 스태거 시작 */
  inView?: boolean;
  /** 섹션 진입 애니메이션 완료 시 부모에 알림 (옵션) */
  onRevealChange?: (revealed: boolean) => void;
}

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export default function CasesSection({
  cart,
  onAdd,
  onOpenReference,
  defaultOpenId = null,
  inView = false,
  onRevealChange,
}: Props) {
  const [openId, setOpenId] = useState<SlotTypeId | null>(defaultOpenId);
  const [displayId, setDisplayId] = useState<SlotTypeId | null>(defaultOpenId);
  const [paneOut, setPaneOut] = useState(false);
  const [splitOn, setSplitOn] = useState(defaultOpenId !== null);
  const [closing, setClosing] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const openRafRef = useRef<number | null>(null);
  const switchTimerRef = useRef<number | null>(null);
  const pendingSwitchRef = useRef<SlotTypeId | null>(null);
  const detailId = useId();

  const active = SLOT_TYPES.find((t) => t.id === displayId) ?? null;

  /** 섹션 진입 시 lp-cases-in → CSS에서 01–04 순차 등장 */
  useEffect(() => {
    if (revealed) return;

    if (prefersReducedMotion() || inView) {
      setRevealed(true);
      onRevealChange?.(true);
      return;
    }

    const el = rootRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setRevealed(true);
          onRevealChange?.(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [inView, revealed, onRevealChange]);

  useEffect(() => {
    return () => {
      if (openRafRef.current !== null) {
        window.cancelAnimationFrame(openRafRef.current);
      }
      if (switchTimerRef.current !== null) {
        window.clearTimeout(switchTimerRef.current);
      }
    };
  }, []);

  const beginClose = useCallback(() => {
    if (!openId || closing) return;
    if (switchTimerRef.current !== null) {
      window.clearTimeout(switchTimerRef.current);
      switchTimerRef.current = null;
    }
    pendingSwitchRef.current = null;
    setPaneOut(false);
    if (prefersReducedMotion()) {
      setSplitOn(false);
      setOpenId(null);
      setDisplayId(null);
      setClosing(false);
      return;
    }
    setClosing(true);
    setSplitOn(false);
  }, [openId, closing]);

  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(() => {
      setOpenId(null);
      setDisplayId(null);
      setClosing(false);
    }, LAYOUT_MS);
    return () => window.clearTimeout(timer);
  }, [closing]);

  const openCase = (id: SlotTypeId) => {
    if (closing) return;

    if (
      splitOn &&
      displayId &&
      displayId !== id &&
      !prefersReducedMotion()
    ) {
      pendingSwitchRef.current = id;
      setOpenId(id);
      if (paneOut) return;
      setPaneOut(true);
      switchTimerRef.current = window.setTimeout(() => {
        const next = pendingSwitchRef.current ?? id;
        setDisplayId(next);
        setPaneOut(false);
        pendingSwitchRef.current = null;
        switchTimerRef.current = null;
      }, SWITCH_OUT_MS);
      return;
    }

    setOpenId(id);
    setDisplayId(id);
    if (splitOn || prefersReducedMotion()) {
      setSplitOn(true);
      return;
    }
    if (openRafRef.current !== null) {
      window.cancelAnimationFrame(openRafRef.current);
    }
    openRafRef.current = window.requestAnimationFrame(() => {
      openRafRef.current = window.requestAnimationFrame(() => {
        setSplitOn(true);
        openRafRef.current = null;
      });
    });
  };

  const toggle = (id: SlotTypeId) => {
    if (closing) return;
    if (openId === id && splitOn) {
      beginClose();
      return;
    }
    openCase(id);
  };

  return (
    <div
      ref={rootRef}
      className={`lp-cases${revealed ? " lp-cases-in" : ""}${splitOn ? " lp-cases-split-on" : ""}${closing ? " lp-cases-closing" : ""}`}
    >
      <div className="lp-cases-stage">
        <div className="lp-cases-list" aria-label="광고 유형 목록">
          {SLOT_TYPES.map((t, i) => (
            <CaseListItem
              key={t.id}
              slotType={t}
              quantity={cart[t.id]}
              index={i}
              active={t.id === openId && (splitOn || closing)}
              expanded={(splitOn || closing) && openId === t.id}
              disabled={closing}
              controlsId={detailId}
              onSelect={() => toggle(t.id)}
            />
          ))}
        </div>

        {(active || closing) && active && (
          <div id={detailId} className="lp-cases-pane">
            <CaseDetail
              key={active.id}
              slotType={active}
              quantity={cart[active.id]}
              closing={closing}
              switchIn={splitOn}
              fadingOut={paneOut}
              onAdd={() => onAdd(active)}
              onOpenReference={(ref) => onOpenReference(active, ref)}
              onClose={beginClose}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function CaseListItem({
  slotType: t,
  quantity,
  index,
  active,
  expanded,
  disabled,
  controlsId,
  onSelect,
}: {
  slotType: SlotType;
  quantity: number;
  index: number;
  active: boolean;
  expanded: boolean;
  disabled: boolean;
  controlsId: string;
  onSelect: () => void;
}) {
  const soldOut = t.remainingSlots === 0;

  return (
    <article
      className={`lp-case lp-case-collapsed${active ? " lp-case-on" : ""}`}
      style={{ ["--i" as string]: index }}
    >
      <button
        type="button"
        className="lp-case-row"
        aria-expanded={expanded}
        aria-controls={controlsId}
        disabled={disabled}
        onClick={onSelect}
      >
        <span className="lp-cno lp-mono">{t.no}</span>
        <span className="lp-case-row-main">
          <h3 className="lp-serif">
            {t.headline.map((line, i) => (
              <span key={i}>
                {line}
                {i < t.headline.length - 1 && <br />}
              </span>
            ))}
          </h3>
          <span className="lp-cen lp-mono">
            {t.name} — {t.nameEn}
          </span>
          <span className="lp-case-peek">
            <span className="lp-mono">
              {formatKRW(t.unitPrice)}
              {t.minOrder > 1 ? "~" : ""} / 슬롯
            </span>
            <span className={soldOut ? "lp-soldout" : "lp-ox"}>
              {soldOut ? "마감" : `잔여 ${t.remainingSlots}`}
            </span>
            {quantity > 0 && (
              <span className="lp-incart">선택 {quantity}슬롯</span>
            )}
          </span>
        </span>
        <span className="lp-case-chevron" aria-hidden>
          {expanded ? "−" : "+"}
        </span>
      </button>
    </article>
  );
}

function CaseDetail({
  slotType: t,
  quantity,
  closing,
  switchIn,
  fadingOut,
  onAdd,
  onOpenReference,
  onClose,
}: {
  slotType: SlotType;
  quantity: number;
  closing: boolean;
  switchIn?: boolean;
  fadingOut?: boolean;
  onAdd: () => void;
  onOpenReference: (ref: Reference) => void;
  onClose: () => void;
}) {
  const [recordsOpen, setRecordsOpen] = useState(true);
  const [fromSwitch] = useState(!!switchIn);
  const recordsId = useId();
  const soldOut = t.remainingSlots === 0;
  const maxed = quantity >= t.remainingSlots;

  return (
    <div
      className={`lp-case-detail-inner${closing ? " lp-detail-out" : ""}${fromSwitch ? " lp-pane-switch" : ""}${fadingOut ? " lp-pane-out" : ""}`}
    >
      <div className="lp-pane-head lp-anim-child" style={{ ["--j" as string]: 0 }}>
        <div>
          <div className="lp-cno lp-mono">{t.no}</div>
          <h3 className="lp-serif lp-pane-title">{t.name}</h3>
          <div className="lp-cen lp-mono">{t.nameEn}</div>
        </div>
        <button
          type="button"
          className="lp-pane-close"
          onClick={onClose}
          disabled={closing}
        >
          목록으로
        </button>
      </div>

      <div className="lp-case-body lp-anim-child" style={{ ["--j" as string]: 1 }}>
        <p className="lp-ctext">{t.body}</p>

        <div className="lp-cmeta">
          <div>
            <div className="lp-cm-k lp-mono">슬롯 단가</div>
            <div className="lp-cm-v lp-mono">
              {formatKRW(t.unitPrice)}
              {t.minOrder > 1 && "~"}
            </div>
          </div>
          <div>
            <div className="lp-cm-k lp-mono">제작 기간</div>
            <div className="lp-cm-v">{t.leadTimeDays}일</div>
          </div>
          <div>
            <div className="lp-cm-k lp-mono">
              {t.minOrder > 1 ? "최소 집행" : "구성"}
            </div>
            <div className="lp-cm-v">
              {t.minOrder > 1 ? `${t.minOrder}슬롯` : "1슬롯부터"}
            </div>
          </div>
          <div>
            <div className="lp-cm-k lp-mono">잔여 슬롯</div>
            <div className={`lp-cm-v lp-mono ${soldOut ? "lp-soldout" : "lp-ox"}`}>
              {soldOut ? "마감" : t.remainingSlots}
            </div>
          </div>
        </div>

        <p className="lp-form-note" style={{ marginTop: 14 }}>
          {t.deliverable}
        </p>

        <div className="lp-cadd">
          <button
            type="button"
            onClick={onAdd}
            disabled={soldOut || maxed || closing}
          >
            {soldOut
              ? "이번 분기 마감"
              : maxed
                ? "잔여 슬롯 모두 선택함"
                : quantity > 0
                  ? "슬롯 추가"
                  : t.minOrder > 1
                    ? `${t.minOrder}슬롯 담기`
                    : "이 유형 담기"}
          </button>
          {quantity > 0 && (
            <span className="lp-incart">
              선택 {quantity}슬롯 · {formatKRW(quantity * t.unitPrice)}
            </span>
          )}
        </div>
      </div>

      <div
        className={`lp-plate lp-anim-child${recordsOpen ? " lp-plate-open" : ""}`}
        style={{ ["--j" as string]: 2 }}
      >
        <button
          type="button"
          className="lp-plate-toggle"
          aria-expanded={recordsOpen}
          aria-controls={recordsId}
          disabled={closing}
          onClick={() => setRecordsOpen((v) => !v)}
        >
          <span className="lp-mono">기록 · 레퍼런스</span>
          <span className="lp-case-chevron" aria-hidden>
            {recordsOpen ? "−" : "+"}
          </span>
        </button>

        <div
          id={recordsId}
          className="lp-plate-body"
          hidden={!recordsOpen}
          aria-hidden={!recordsOpen}
        >
          <div className="lp-shots">
            {t.references.map((ref, i) => (
              <button
                key={i}
                type="button"
                className="lp-frame"
                style={{ ["--k" as string]: i }}
                disabled={closing}
                onClick={() => onOpenReference(ref)}
                aria-label={`${ref.title} 레퍼런스 영상 보기`}
              >
                <span className="lp-frame-cap">{ref.caption}</span>
                <span className="lp-frame-play" />
                <span className="lp-frame-metric lp-mono">{ref.metric}</span>
              </button>
            ))}
          </div>
          <div className="lp-plate-cap">{t.refCaption}</div>
          <div className="lp-result">
            <span className="lp-result-k lp-mono">{t.result.label}</span>
            <span className="lp-result-v lp-mono">
              {t.result.value}
              {t.result.unit && <span>{t.result.unit}</span>}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
