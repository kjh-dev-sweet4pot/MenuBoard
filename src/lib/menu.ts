/**
 * SLAM PICK — 광고 유형(슬롯 상품) 데이터
 *
 * ⚠️ 운영 전 반드시 교체할 것
 *  - unitPrice / remainingSlots / totalSlots  → 실제 판매 단가와 재고
 *  - stats / result / references[].metric     → 실제 집행 성과
 *  현재 값은 레이아웃 확인용 예시입니다. 성과 수치는 노출되는 순간
 *  브랜드 신뢰와 직결되므로, 근거 있는 값만 올리는 것을 권장합니다.
 *
 * 추후 Supabase로 옮길 경우 이 파일의 타입을 그대로 테이블 스키마로 쓰면 됩니다.
 */

export type SlotTypeId = "visit" | "pharmacist" | "derma" | "seeding";
export type GoalId = "shelf" | "awareness" | "global" | "trust" | "asset";

export interface Goal {
  id: GoalId;
  label: string;
}

export interface Reference {
  /** 레퍼런스 제목 (브랜드명은 계약상 노출 가능한 경우에만) */
  title: string;
  /** 카드 하단 캡션 */
  caption: string;
  /** 대표 지표 — 카드에 굵게 표기 */
  metric: string;
  /** 인스타그램 /embed/ 또는 틱톡 /embed/v2/ URL */
  embedUrl: string;
}

export interface SlotType {
  id: SlotTypeId;
  /** 케이스북 넘버링 */
  no: string;
  /** 명조 대형 헤드라인 — 줄바꿈 지점을 배열로 관리 */
  headline: string[];
  name: string;
  nameEn: string;
  body: string;
  /** 1슬롯 단가 (KRW, VAT 별도) */
  unitPrice: number;
  /** 최소 주문 슬롯 수 */
  minOrder: number;
  /** 제작 기간 (일) */
  leadTimeDays: number;
  totalSlots: number;
  remainingSlots: number;
  /** 슬롯당 예상 도달 — 예산 플래너 계산에 사용 */
  estReachPerSlot: number;
  /** 목표별 적합도 가중치 (0~3). 예산 자동 배분의 우선순위를 결정합니다. */
  goalWeight: Record<GoalId, number>;
  /** 케이스 우측 검정 바에 들어가는 단일 핵심 성과 */
  result: { label: string; value: string; unit?: string };
  /** 하단 메타 정보 */
  deliverable: string;
  references: Reference[];
  /** 레퍼런스 묶음 캡션 */
  refCaption: string;
}

export const GOALS: Goal[] = [
  { id: "shelf", label: "매대 판매" },
  { id: "awareness", label: "신제품 인지" },
  { id: "global", label: "해외 확산" },
  { id: "trust", label: "전문가 신뢰" },
  { id: "asset", label: "광고 소재 확보" },
];

export const SLOT_TYPES: SlotType[] = [
  {
    id: "visit",
    no: "01",
    headline: ["촬영 장소가", "곧 판매처입니다."],
    name: "OWM 방문 콘텐츠",
    nameEn: "LOCATION-BASED CONTENT",
    body:
      "크리에이터가 OWM 약국에 방문해 매대에 진열된 제품을 직접 집어 들고 소개합니다. " +
      "스튜디오에서 만든 광고가 아니라 실제 유통 현장에서 촬영되기 때문에, 소비자에게는 " +
      "검증을 통과해 매대에 올라온 제품으로 읽히고, 제품을 기억하는 순간 살 곳까지 함께 기억됩니다.",
    unitPrice: 1_800_000,
    minOrder: 1,
    leadTimeDays: 10,
    totalSlots: 12,
    remainingSlots: 4,
    estReachPerSlot: 82_000,
    goalWeight: { shelf: 3, awareness: 2, global: 1, trust: 2, asset: 2 },
    result: { label: "매대 판매 변화", value: "+37", unit: "%" },
    deliverable: "릴스 1편 + 스틸 3컷 · 2차 활용 6개월",
    refCaption: "더마 선크림 브랜드 · 3슬롯 집행 · 저장 합계 8,660",
    references: [
      {
        title: "매대 픽업 소개",
        caption: "더마 선크림",
        metric: "112K",
        embedUrl: "https://www.instagram.com/reel/DZO32cqSIJW/embed/",
      },
      {
        title: "약국 라운드",
        caption: "이너뷰티",
        metric: "68K",
        embedUrl: "https://www.instagram.com/reel/DVIKGv5k3Ia/embed/",
      },
      {
        title: "진열대 소개",
        caption: "두피 앰플",
        metric: "54K",
        embedUrl: "https://www.tiktok.com/embed/v2/7640331701192871189",
      },
    ],
  },
  {
    id: "pharmacist",
    no: "02",
    headline: ["메시지가 아니라", "화자를 바꿉니다."],
    name: "약사 신뢰형 콘텐츠",
    nameEn: "PHARMACIST TRUST CONTENT",
    body:
      "성분이 곧 구매 이유가 되는 건강기능식품·더마 코스메틱에서\n" +
      "소비자가 가장 신뢰하는 화자는 약사입니다.\n" +
      "현직 약사 크리에이터가 성분과 효능을 직접 설명하면\n" +
      "'좋다더라'가 아니라 '왜 좋은지'가 근거와 함께 전달되고,\n" +
      "그 영상은 캠페인이 끝난 뒤에도 브랜드의 광고 소재로 남습니다.",
    unitPrice: 2_400_000,
    minOrder: 1,
    leadTimeDays: 14,
    totalSlots: 8,
    remainingSlots: 2,
    estReachPerSlot: 62_000,
    goalWeight: { shelf: 2, awareness: 1, global: 1, trust: 3, asset: 3 },
    result: { label: "구매 전환", value: "+52", unit: "%" },
    deliverable: "릴스 1편 + 상세컷 · 광고 소재 전환 가능",
    refCaption: "유산균 브랜드 · 2슬롯 집행 · 문의 댓글 비율 2.8%",
    references: [
      {
        title: "성분 브리핑",
        caption: "유산균",
        metric: "94K",
        embedUrl: "https://www.instagram.com/reel/DYq3zKax3Z7/embed/",
      },
      {
        title: "복용법 안내",
        caption: "비타민",
        metric: "47K",
        embedUrl: "https://www.instagram.com/reel/DUaXZRVE53V/embed/",
      },
    ],
  },
  {
    id: "derma",
    no: "03",
    headline: ["관심이 가장 높은", "순간에만 도착합니다."],
    name: "피부과 연계 콘텐츠",
    nameEn: "DERMATOLOGY PARTNERSHIP",
    body:
    
      "인플루언서가 피부과에서 시술받는 장면부터 약국에서 제품을 구매하는 순간까지 담습니다. " +
      "시술 직후는 소비자가 스스로 제품을 찾아 나서는 구간이고, 그 타이밍에 제품이 등장하면 " +
      "광고가 아니라 시술 후 반드시 거쳐야 할 다음 단계로 인식됩니다.",
    unitPrice: 3_200_000,
    minOrder: 1,
    leadTimeDays: 18,
    totalSlots: 6,
    remainingSlots: 1,
    estReachPerSlot: 148_000,
    goalWeight: { shelf: 2, awareness: 2, global: 3, trust: 2, asset: 2 },
    result: { label: "검색 유입 지속", value: "9", unit: "개월" },
    deliverable: "릴스 1편 + 시술 로그 · 리쥬란 / 울쎄라 / 레이저 연계",
    refCaption: "진정 앰플 브랜드 · 3슬롯 집행 · 해외 유입 63%",
    references: [
      {
        title: "시술 후 케어 루틴",
        caption: "리쥬란",
        metric: "310K",
        embedUrl: "https://www.tiktok.com/embed/v2/7444000169235926303",
      },
      {
        title: "레이저 후 진정",
        caption: "진정 앰플",
        metric: "127K",
        embedUrl: "https://www.tiktok.com/embed/v2/7660796892451769630",
      },
    ],
  },
  {
    id: "seeding",
    no: "04",
    headline: ["보고 끝이 아니라,", "보고 사러 갑니다."],
    name: "시딩 콘텐츠",
    nameEn: "TIERED INFLUENCER SEEDING",
    body:
      "현지 크리에이터에게 제품과 함께 OWM \n 매대 진열 사진·매장 영상을 제공하고,\n" +
      "마지막 CTA를 'OWM에서 구매하기'로 연결합니다. \n 현지 시딩의 바이럴 도달에 명확한 구매 목적지를 결합해 \n" +
      "'보고 끝'이 아니라 '보고 사러 간다'는 행동 전환을 만듭니다.",
    unitPrice: 450_000,
    minOrder: 10,
    leadTimeDays: 21,
    totalSlots: 60,
    remainingSlots: 26,
    estReachPerSlot: 18_300,
    goalWeight: { shelf: 1, awareness: 3, global: 3, trust: 0, asset: 1 },
    result: { label: "OWM 링크 클릭률", value: "3.6", unit: "%" },
    deliverable: "나노 / 마이크로 / 매크로 3티어 · 최소 10슬롯",
    refCaption: "방콕 · 호치민 · 자카르타 3개국 · 23슬롯 집행 · 누적 도달 807K",
    references: [
      {
        title: "나노 12인 패키지",
        caption: "방콕",
        metric: "221K",
        embedUrl: "https://www.tiktok.com/embed/v2/7640331701192871189",
      },
      {
        title: "마이크로 8인",
        caption: "호치민",
        metric: "184K",
        embedUrl: "https://www.instagram.com/reel/DVIKGv5k3Ia/embed/",
      },
      {
        title: "매크로 3인",
        caption: "자카르타",
        metric: "402K",
        embedUrl: "https://www.tiktok.com/embed/v2/7444000169235926303",
      },
    ],
  },
];

/** 히어로 상단 지표 — 실제 누적 실적으로 교체 */
export const HEADLINE_STATS = [
  { value: "340", unit: "", label: "누적 집행 슬롯" },
  { value: "+41", unit: "%", label: "평균 매대 판매 변화" },
  { value: "29", unit: "", label: "집행 브랜드" },
];

export const TOTAL_REMAINING = SLOT_TYPES.reduce((s, t) => s + t.remainingSlots, 0);

/* ────────────────────────────────────────────────────────────
   포맷 유틸
   ──────────────────────────────────────────────────────────── */

export function formatKRW(n: number): string {
  return "₩" + n.toLocaleString("ko-KR");
}

/** 9,000,000 → "900만" / 120,000,000 → "1억 2,000만" */
export function formatKorean(n: number): string {
  if (n <= 0) return "0";
  const eok = Math.floor(n / 100_000_000);
  const man = Math.floor((n % 100_000_000) / 10_000);
  const parts: string[] = [];
  if (eok > 0) parts.push(`${eok.toLocaleString("ko-KR")}억`);
  if (man > 0) parts.push(`${man.toLocaleString("ko-KR")}만`);
  if (parts.length === 0) return n.toLocaleString("ko-KR");
  return parts.join(" ");
}

export function formatReach(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1_000) return Math.round(n / 1_000).toLocaleString("ko-KR") + "K";
  return n.toLocaleString("ko-KR");
}

/* ────────────────────────────────────────────────────────────
   예산 → 슬롯 배분
   ──────────────────────────────────────────────────────────── */

export type Cart = Record<SlotTypeId, number>;

export const EMPTY_CART: Cart = { visit: 0, pharmacist: 0, derma: 0, seeding: 0 };

export interface PlanSummary {
  cart: Cart;
  totalSlots: number;
  totalCost: number;
  remainingBudget: number;
  estReach: number;
  /** 1,000회 도달당 비용 */
  cpm: number;
}

export function summarize(cart: Cart, budget: number): PlanSummary {
  let totalSlots = 0;
  let totalCost = 0;
  let estReach = 0;

  for (const type of SLOT_TYPES) {
    const qty = cart[type.id] ?? 0;
    totalSlots += qty;
    totalCost += qty * type.unitPrice;
    estReach += qty * type.estReachPerSlot;
  }

  return {
    cart,
    totalSlots,
    totalCost,
    remainingBudget: budget - totalCost,
    estReach,
    cpm: estReach > 0 ? Math.round(totalCost / (estReach / 1000)) : 0,
  };
}

/**
 * 예산과 목표를 받아 슬롯 조합을 제안합니다.
 *
 * 규칙
 *  1. 선택한 목표의 가중치 합이 높은 유형을 먼저 채웁니다.
 *  2. 최소 주문 수량(시딩 10슬롯)을 만족하지 못하면 그 유형은 건너뜁니다.
 *  3. 잔여 재고를 초과할 수 없습니다.
 *  4. 한 유형이 예산의 60%를 넘게 가져가지 않도록 분산합니다.
 */
export function planBudget(budget: number, goals: GoalId[]): PlanSummary {
  const cart: Cart = { ...EMPTY_CART };
  if (budget <= 0) return summarize(cart, budget);

  const score = (t: SlotType) =>
    goals.length === 0
      ? 1
      : goals.reduce((sum, g) => sum + (t.goalWeight[g] ?? 0), 0);

  // 목표 적합도 우선, 동점이면 도달 효율(원당 도달) 우선
  const ranked = [...SLOT_TYPES]
    .filter((t) => t.remainingSlots > 0)
    .sort((a, b) => {
      const diff = score(b) - score(a);
      if (diff !== 0) return diff;
      return b.estReachPerSlot / b.unitPrice - a.estReachPerSlot / a.unitPrice;
    })
    .filter((t) => score(t) > 0);

  const capPerType = budget * 0.6;
  let spent = 0;

  // 1차 — 각 유형의 최소 주문 수량을 우선순위 순으로 확보
  for (const type of ranked) {
    const firstCost = type.unitPrice * type.minOrder;
    if (spent + firstCost > budget) continue;
    if (firstCost > capPerType && ranked.length > 1) continue;
    if (type.minOrder > type.remainingSlots) continue;

    cart[type.id] = type.minOrder;
    spent += firstCost;
  }

  // 2차 — 남은 예산을 우선순위 순으로 1슬롯씩 추가
  let added = true;
  while (added) {
    added = false;
    for (const type of ranked) {
      const current = cart[type.id];
      if (current === 0) continue; // 1차에서 진입 못 한 유형은 추가하지 않음
      if (current >= type.remainingSlots) continue;
      if (spent + type.unitPrice > budget) continue;
      if ((current + 1) * type.unitPrice > capPerType && ranked.length > 1) continue;

      cart[type.id] = current + 1;
      spent += type.unitPrice;
      added = true;
    }
  }

  return summarize(cart, budget);
}
