"use client";

import { useEffect, useState } from "react";
import {
  Cart,
  SLOT_TYPES,
  formatKRW,
  formatReach,
  summarize,
} from "@/lib/menu";

interface Props {
  cart: Cart;
  budget: number;
  onClose: () => void;
  /** 신청 성공 후 장바구니를 비우기 위한 콜백 */
  onSuccess?: () => void;
}

export default function ApplyModal({ cart, budget, onClose, onSuccess }: Props) {
  const [brand, setBrand] = useState("");
  const [manager, setManager] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [product, setProduct] = useState("");
  const [memo, setMemo] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const summary = summarize(cart, budget);
  const lines = SLOT_TYPES.filter((t) => cart[t.id] > 0);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!brand.trim() || !manager.trim() || !email.trim() || !phone.trim()) {
      setError("브랜드명, 담당자명, 이메일, 연락처는 필수입니다.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("이메일 형식을 확인해 주세요.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brand: brand.trim(),
          manager: manager.trim(),
          email: email.trim(),
          phone: phone.trim(),
          product: product.trim(),
          memo: memo.trim(),
          budget,
          owmBudget: budget ? formatKRW(budget) : "",
          selection: lines.map((t) => ({
            id: t.id,
            name: t.name,
            quantity: cart[t.id],
            unitPrice: t.unitPrice,
            subtotal: cart[t.id] * t.unitPrice,
          })),
          totalSlots: summary.totalSlots,
          totalCost: summary.totalCost,
          estReach: summary.estReach,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error ?? "신청 처리에 실패했습니다. 잠시 후 다시 시도해 주세요.");
        return;
      }

      setDone(true);
      onSuccess?.();
    } catch {
      setError("네트워크 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="lp-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="슬롯 신청"
    >
      <div className="lp-modal" onClick={(e) => e.stopPropagation()}>
        <div className="lp-modal-head">
          <div>
            <div className="lp-kick lp-mono">SLOT APPLICATION</div>
            <h3 className="lp-serif">
              {done ? "신청이 접수되었습니다" : "선택하신 조합으로 신청합니다"}
            </h3>
          </div>
          <button className="lp-close" onClick={onClose} aria-label="닫기">
            ×
          </button>
        </div>

        <div className="lp-modal-body">
          {done ? (
            <div className="lp-done">
              <h4 className="lp-serif">영업일 1일 내로 회신드립니다.</h4>
              <p>
                담당자가 슬롯 홀딩 여부와 크리에이터 후보,
                <br />
                조정된 조합안을 함께 보내드립니다.
                <br />
                <br />
                접수 내역은 {email} 으로도 발송됩니다.
              </p>
              <button className="lp-btn" type="button" onClick={onClose}>
                닫기
              </button>
            </div>
          ) : (
            <>
              <div className="lp-cart">
                {lines.length === 0 ? (
                  <p className="lp-cart-empty">
                    선택된 슬롯이 없습니다. 예산 플래너에서 슬롯을 먼저 담아주세요.
                  </p>
                ) : (
                  <>
                    {lines.map((t) => (
                      <div className="lp-cart-row" key={t.id}>
                        <span>
                          {t.name} × {cart[t.id]}슬롯
                        </span>
                        <span className="lp-mono">
                          {formatKRW(cart[t.id] * t.unitPrice)}
                        </span>
                      </div>
                    ))}
                    <div className="lp-cart-row" style={{ opacity: 0.7 }}>
                      <span>예상 누적 도달</span>
                      <span className="lp-mono">{formatReach(summary.estReach)}</span>
                    </div>
                    <div className="lp-cart-total">
                      <span>합계 (VAT 별도)</span>
                      <b className="lp-mono">{formatKRW(summary.totalCost)}</b>
                    </div>
                  </>
                )}
              </div>

              <form className="lp-form" onSubmit={handleSubmit}>
                <div>
                  <label htmlFor="ap-brand">브랜드명 *</label>
                  <input
                    id="ap-brand"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="예: SLAM DERMA"
                  />
                </div>
                <div>
                  <label htmlFor="ap-product">제품명</label>
                  <input
                    id="ap-product"
                    value={product}
                    onChange={(e) => setProduct(e.target.value)}
                    placeholder="집행하려는 제품"
                  />
                </div>
                <div>
                  <label htmlFor="ap-manager">담당자명 *</label>
                  <input
                    id="ap-manager"
                    value={manager}
                    onChange={(e) => setManager(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="ap-email">이메일 *</label>
                  <input
                    id="ap-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="ap-phone">연락처 *</label>
                  <input
                    id="ap-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="010-0000-0000"
                  />
                </div>
                <div>
                  <label htmlFor="ap-memo">전달사항</label>
                  <textarea
                    id="ap-memo"
                    value={memo}
                    onChange={(e) => setMemo(e.target.value)}
                    placeholder="희망 일정, 타겟 국가, 필수 소구점 등"
                  />
                </div>

                {error && <div className="lp-form-err">{error}</div>}

                <button
                  className="lp-btn"
                  type="submit"
                  disabled={loading || lines.length === 0}
                >
                  {loading ? "신청 중..." : "신청서 보내기"}
                </button>

                <p className="lp-form-note">
                  신청 시점에 슬롯이 가배정되며, 담당자 확인 후 확정됩니다. 입력하신 정보는
                  캠페인 상담 목적으로만 사용됩니다.
                </p>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
