"use client";

import type { Reference, SlotType } from "@/lib/menu";
import { formatKRW } from "@/lib/menu";

interface Props {
  slotType: SlotType;
  quantity: number;
  onAdd: () => void;
  onOpenReference: (ref: Reference) => void;
}

export default function CaseBlock({
  slotType: t,
  quantity,
  onAdd,
  onOpenReference,
}: Props) {
  const soldOut = t.remainingSlots === 0;
  const maxed = quantity >= t.remainingSlots;

  return (
    <article className="lp-case">
      <div className="lp-cno lp-mono">{t.no}</div>

      <div>
        <h3 className="lp-serif">
          {t.headline.map((line, i) => (
            <span key={i}>
              {line}
              {i < t.headline.length - 1 && <br />}
            </span>
          ))}
        </h3>
        <div className="lp-cen lp-mono">
          {t.name} — {t.nameEn}
        </div>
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
          <button type="button" onClick={onAdd} disabled={soldOut || maxed}>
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

      <div className="lp-plate">
        <div className="lp-shots">
          {t.references.map((ref, i) => (
            <button
              key={i}
              type="button"
              className="lp-frame"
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
    </article>
  );
}
