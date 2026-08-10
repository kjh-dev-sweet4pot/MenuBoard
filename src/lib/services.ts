export interface TierVideo {
  url: string;
  challenge: string;
  outcome: string;
  metrics: { label: string; value: string }[];
}

export interface ServiceTier {
  level: string;
  badge: string;
  features: string[];
  effect: string;
  videos?: TierVideo[];
}

export interface ServiceData {
  id: string;
  tag: string;
  title: string;
  titleEn: string;
  summary: string;
  detail: {
    description: string;
    points: { label: string; value: string }[];
    effect: string;
    tiers?: ServiceTier[];
    videoUrls?: string[];
    subCategories?: {
      title: string;
      description: string;
      videoUrls?: string[];
    }[];
  };
}

export const SERVICES: ServiceData[] = [
  {
    id: "visit",
    tag: "01",
    title: "OWM 방문 콘텐츠",
    titleEn: "Location-Based Content",
    summary:
      "크리에이터가 OWM 약국에 방문해 매대에 진열된 브랜드 제품을 직접 집어 들고 소개합니다. 촬영 장소가 곧 판매처이기 때문에, 제품 인지부터 구매처 안내까지 한 콘텐츠로 해결됩니다.",
    detail: {
      description:
        "크리에이터가 OWM 약국에 방문해 매대에 진열된 브랜드 제품을 직접 집어 들고 소개합니다. 실제 판매 현장에서 촬영되기 때문에, 제품 인지부터 구매처 안내까지 한 콘텐츠로 해결됩니다.\n\n크리에이터가 OWM 약국을 방문해 매대에 진열된 브랜드 제품을 직접 고르고, 성분·사용법·추천 이유를 자기 언어로 소개합니다. 스튜디오에서 만든 광고가 아니라 실제 유통 현장에서 촬영되기 때문에, 소비자에게는 '검증을 통과해 매대에 올라온 제품'으로 읽힙니다.",
      points: [],
      effect:
        "대부분의 광고는 '갖고 싶다'까지 데려가고 멈춥니다. OWM 방문 콘텐츠는 그다음 한 걸음, '사러 가야겠다'까지를 설계합니다. 약국이라는 공간의 전문성이 제품에 신뢰를 더하고, 촬영된 장소가 곧 판매처이기 때문에 소비자는 제품을 기억하는 순간 살 곳까지 함께 기억합니다.\n\n제품 인지 · 구매처 각인 · 오프라인 전환을 한 번의 제작으로 확보할 수 있습니다.",
      videoUrls: [
        "https://www.instagram.com/reel/DZO32cqSIJW/embed/",
        "https://www.instagram.com/reel/DVIKGv5k3Ia/embed/",
        "https://www.tiktok.com/embed/v2/7640331701192871189",
      ],
    },
  },
  {
    id: "pharmacist",
    tag: "02",
    title: "약사 신뢰형 콘텐츠",
    titleEn: "Pharmacist Trust Content",
    summary:
      "현직 약사 크리에이터가 브랜드 제품의 성분과 효능을 직접 설명하고 추천합니다. 메시지가 아니라 화자를 바꿈으로써, 광고로 걸러지던 내용이 신뢰할 수 있는 정보가 됩니다.",
    detail: {
      description:
        "현직 약사 크리에이터가 브랜드 제품의 성분과 효능을 직접 설명하고 추천하는 콘텐츠입니다.\n소비자는 브랜드가 스스로 좋다고 말하는 순간, 그것을 광고로 걸러 듣습니다. 약사 신뢰형 콘텐츠는 메시지가 아니라 화자를 바꿉니다.\n\n성분이 곧 구매 이유가 되는 건강기능식품·더마 코스메틱 같은 분야에서 소비자가 가장 신뢰하는 화자는 약사입니다. 약사가 설명하는 순간 제품의 설득 구조가 바뀝니다. '좋다더라'가 아니라 '왜 좋은지'가 근거와 함께 전달되기 때문에 구매 전환의 질이 달라집니다.",
      points: [],
      effect:
        "약사가 직접 설명한 콘텐츠는 제품에 전문가 신뢰를 부여하고, 그 신뢰는 소비자의 구매까지 이어집니다. 그리고 그 영상은 캠페인이 끝난 뒤에도 브랜드의 광고 소재로 남습니다.\n\n제품 신뢰도 · 구매 전환 · 광고 소재를 한 번의 제작으로 확보할 수 있습니다.",
      videoUrls: [
        "https://www.instagram.com/reel/DYq3zKax3Z7/embed/",
        "https://www.instagram.com/reel/DUaXZRVE53V/embed/",
      ],
    },
  },
  {
    id: "derma",
    tag: "03",
    title: "피부과 연계 콘텐츠",
    titleEn: "Dermatology Partnership Content",
    summary:
      "인플루언서가 피부과에서 시술받는 장면부터 약국에서 브랜드 제품을 구매하는 순간까지 담습니다. 스킨케어 관심이 가장 높아지는 시점에 브랜드 제품을 정확히 도착시킵니다.",
    detail: {
      description:
        "인플루언서가 피부과에서 시술받는 장면부터 OWM 약국에서 브랜드 제품을 구매하는 순간까지를 담습니다. 이 콘텐츠는 관심이 가장 높은 순간에만 도착합니다.\n\n시술 직후는 소비자가 스스로 제품을 찾아 나서는 구간입니다. 그 타이밍에 브랜드 제품이 등장함으로써, 제품은 광고가 아니라 '시술 후 반드시 거쳐야 할 다음 단계'로 인식됩니다.",
      points: [
        { label: "시술 키워드", value: "시술 후 저자극 · 시술 후 케어 · 시술 후 유지" },
        { label: "연계 시술", value: "리쥬란 · 울쎄라 · 보톡스 · 레이저 등" },
        { label: "적합 카테고리", value: "스킨케어 · 더마 코스메틱 · 선케어" },
      ],
      effect:
        "시술과 제품이 하나의 흐름 안에 놓이면 '시술을 받았다면 이 제품이 필요하다'는 구매 당위성이 생깁니다. 그리고 한국 피부과·한국 시술을 검색하는 사람이 있는 한, 이 콘텐츠는 계속 재생되며 브랜드 제품을 노출시킵니다.\n\n시술 후 수요 선점 · 검색 유입 · 구매 전환을 한 번의 제작으로 확보할 수 있습니다.",
      videoUrls: [
        "https://www.tiktok.com/embed/v2/7444000169235926303",
        "https://www.tiktok.com/embed/v2/7660796892451769630",
      ],
    },
  },
  {
    id: "seeding",
    tag: "04",
    title: "시딩 콘텐츠",
    titleEn: "Tiered Influencer Seeding",
    summary:
      "OWM 매대 진열 사진·영상을 시딩 콘텐츠에 포함시켜 현지 크리에이터의 CTA를 OWM 구매로 연결합니다. 바이럴 도달과 오프라인 전환을 하나의 콘텐츠로 달성합니다.",
    detail: {
      description:
        "브랜드 시딩을 진행할 때 제품과 함께 OWM 매대 진열 사진과 매장 영상을 현지 크리에이터에게 제공합니다.\n크리에이터는 이를 콘텐츠에 자연스럽게 녹여내고, 마지막 CTA를 'OWM에서 구매하기'로 연결합니다.\n현지 시딩의 바이럴 도달 효과에 OWM이라는 명확한 구매 목적지를 결합해, '보고 끝'이 아니라 '보고 사러 간다'는 소비 행동 전환을 만들어내는 전략입니다.",
      points: [],
      effect:
        "현지 크리에이터의 콘텐츠가 단순 인지도 확산에 그치지 않고 OWM 오프라인 방문과 구매까지 연결됩니다. 특히 해외 시장에서 K-뷰티 프리미엄 채널로서 OWM을 각인시키는 데 효과적이며, 시딩 규모가 쌓일수록 OWM의 현지 브랜드 신뢰도도 함께 성장합니다.",
      tiers: [
        {
          level: "나노급",
          badge: "RISING NANO",
          features: [
            "초기 브랜드 콘텐츠 자산 및 인지도 구축",
            "신규 국가 진출 시 필수적인 기본 베이스 확보",
          ],
          effect:
            "수개월간 꾸준히 진행 시, 퀄리티 높고 신박한 바이럴 콘텐츠가 터지며 브랜드 효자 제품으로 견인",
          videos: [
            {
              url: "https://www.tiktok.com/embed/v2/7530013023667309879",
              challenge:
                "신규 브랜드 및 해외 론칭 브랜드의 후킹 디렉션을 통한 히어로 콘텐츠 생산 및 콘텐츠 자산 축적",
              outcome:
                "수개월간 꾸준히 진행 시, 퀄리티 높고 신박한 바이럴 콘텐츠가 터지며 브랜드 효자 제품으로 견인",
              metrics: [
                { label: "누적 조회수", value: "2M+" },
                { label: "채널 확장", value: "Amazon 매출 2,000%↑" },
              ],
            },
            {
              url: "https://www.instagram.com/reel/DZsStHcB-dj/embed/",
              challenge: "",
              outcome: "",
              metrics: [],
            },
          ],
        },
        {
          level: "미들급",
          badge: "MIDDLE",
          features: [
            "메가급보다 더 탄탄하고 밀도 높은 팬층 보유",
            "강한 팔로워십과 활발한 소통으로 높은 신뢰도 형성",
          ],
          effect: "브랜드의 2차 마케팅 활용 소재로 사용하기에 가장 적합한 고효율 그룹",
          videos: [
            {
              url: "https://www.tiktok.com/embed/v2/7645253106598546708",
              challenge:
                "현지 특성을 분석한 인플루언서 매칭 및 제품 소구점을 제대로 살리는 콘텐츠 제작",
              outcome: "큐텐 카테고리 1위 달성 및 오프라인 매출 증대",
              metrics: [
                { label: "큐텐 카테고리", value: "1위" },
                { label: "오프라인 매출", value: "500%↑" },
              ],
            },
            {
              url: "https://www.instagram.com/reel/DaXZG26NHSh/embed/",
              challenge: "",
              outcome: "",
              metrics: [],
            },
          ],
        },
        {
          level: "메가급",
          badge: "MEGA",
          features: [
            "압도적인 대중적 인지도와 강한 팔로워십 보유",
            "엄청난 도달률과 노출량으로 단기간 브랜드 각인 효과",
          ],
          effect: "메가 크리에이터가 가진 강력한 이미지를 브랜드 이미지로 융합시켜 가치 격상",
          videos: [
            {
              url: "https://www.tiktok.com/embed/v2/7471724419216346398",
              challenge:
                "브랜드 소구점과 중동 국가 타겟한 하이소사이어티·웰니스 인플루언서 매칭",
              outcome:
                "초도 물량 완판 및 중동 진출 성공, 공동 런칭 후 매출 0에서 월매출 20억 이상의 히트상품으로 성장",
              metrics: [
                { label: "중동 시장 진출", value: "성공" },
                { label: "초도 물량", value: "완판" },
                { label: "월매출", value: "0 → 20억" },
              ],
            },
            {
              url: "https://www.instagram.com/p/DZ99OkNqyi_/embed/",
              challenge: "",
              outcome: "",
              metrics: [],
            },
          ],
        },
      ],
    },
  },
];
