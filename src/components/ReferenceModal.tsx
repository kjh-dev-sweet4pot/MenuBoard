"use client";

import { useEffect } from "react";
import type { Reference, SlotType } from "@/lib/menu";

interface Props {
  slotType: SlotType;
  reference: Reference;
  onClose: () => void;
}

/**
 * 레퍼런스 영상 모달.
 * iframe은 모달이 열릴 때만 마운트되므로 랜딩 초기 로딩에 영향을 주지 않습니다.
 */
export default function ReferenceModal({ slotType, reference, onClose }: Props) {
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

  return (
    <div
      className="lp-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${slotType.name} 레퍼런스`}
    >
      <div className="lp-modal lp-video" onClick={(e) => e.stopPropagation()}>
        <div className="lp-modal-head">
          <div>
            <div className="lp-kick lp-mono">{slotType.nameEn}</div>
            <h3 className="lp-serif">{reference.title}</h3>
          </div>
          <button className="lp-close" onClick={onClose} aria-label="닫기">
            ×
          </button>
        </div>

        <iframe
          className="lp-video-frame"
          src={reference.embedUrl}
          title={reference.title}
          allow="autoplay; clipboard-write; encrypted-media; picture-in-picture"
          allowFullScreen
          loading="lazy"
        />

        <div className="lp-modal-body">
          <div className="lp-cart-row">
            <span>{reference.caption}</span>
            <b className="lp-mono">조회 {reference.metric}</b>
          </div>
          <p className="lp-form-note" style={{ marginTop: 12 }}>
            {slotType.name} · 슬롯 단가 {slotType.unitPrice.toLocaleString("ko-KR")}원 (VAT 별도)
          </p>
        </div>
      </div>
    </div>
  );
}
