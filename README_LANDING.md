# SLAM PICK — 랜딩 페이지 개편 (케이스북 방향)

기존 `tjswo-dev/SlamPick` 저장소에 그대로 얹는 코드입니다.
Next 16 App Router / Supabase / Resend 구성을 유지했고, `npx next build` 통과를 확인했습니다.

---

## 1. 파일 목록

| 경로 | 상태 | 설명 |
|---|---|---|
| `src/lib/menu.ts` | **신규** | 광고 유형·단가·잔여 슬롯·레퍼런스·성과 데이터 + 예산 배분 로직 |
| `src/app/landing.css` | **신규** | 랜딩 전용 스타일. 모든 선택자가 `.lp-` 네임스페이스 |
| `src/components/BudgetPlanner.tsx` | **신규** | 목표 선택 → 예산 입력 → 슬롯 조합 제안·조정 |
| `src/components/CaseBlock.tsx` | **신규** | 광고 유형 1개를 케이스 기록 형식으로 렌더 |
| `src/components/ReferenceModal.tsx` | **신규** | 레퍼런스 영상 모달 (열릴 때만 iframe 마운트) |
| `src/components/ApplyModal.tsx` | **신규** | 조합 요약 + 신청 폼 |
| `src/components/AuthModal.tsx` | **신규** | 기존 로그인 흐름을 모달로 이전 |
| `src/app/page.tsx` | **교체** | 랜딩 본문 |
| `src/app/layout.tsx` | **교체** | 폰트 로드 + OG 메타데이터 |
| `src/app/globals.css` | **교체** | 기본 테마를 라이트로 전환 |
| `src/app/api/apply/route.ts` | **교체** | 예산·슬롯 조합까지 메일에 포함 |

기존 `src/components/` 하위 파일(SlotModal, CampaignFormModal, InvoiceModal,
TimelineView, InfluencerCard)과 `dashboard` / `admin` / `mypage` / `signup`은
**건드리지 않았습니다.**

## 2. 적용 방법

```bash
# 저장소 루트에서
git checkout -b feat/casebook-landing
# 압축 해제한 src/ 를 덮어쓰기
npm install
npm run dev
```

`globals.css`의 기본 배경을 검정 → 흰색으로 바꿨습니다.
`dashboard` / `admin` / `mypage`는 각자 배경을 직접 지정하고 있고 `signup`은
자체적으로 검정을 쓰고 있어 영향을 받지 않는 것을 확인했습니다.

## 3. 반드시 교체해야 할 값

`src/lib/menu.ts` 한 파일에 모두 모여 있습니다.

- `unitPrice` — 유형별 슬롯 단가
- `totalSlots` / `remainingSlots` — **잔여 슬롯은 희소성 장치라 신뢰가 생명입니다.**
  하드코딩 상태로 오래 두면 역효과가 납니다. 4번 항목 참고
- `estReachPerSlot` — 슬롯당 예상 도달. 예산 플래너 계산의 기준값
- `result` / `references[].metric` / `refCaption` / `HEADLINE_STATS` — 성과 수치

현재 값은 전부 레이아웃 확인용 예시입니다.

## 4. 다음 단계 제안

**잔여 슬롯 실시간화.** `menu.ts`의 타입을 그대로 Supabase 테이블로 옮기고
`slot_types` 테이블을 만든 뒤, 페이지를 서버 컴포넌트로 감싸 초기 데이터를 주입하면
됩니다. 인터랙션 부분은 이미 클라이언트 컴포넌트로 분리해 두어서 구조 변경 없이 붙습니다.

**신청 내역 DB 저장.** 지금은 Resend 메일 발송만 합니다. 기존 `BrandApplication`
타입이 이미 있으니 `/api/apply`에서 Supabase insert를 함께 호출하면 대시보드와
연결됩니다.

**레퍼런스 썸네일.** 현재 프레임은 회색 플레이스홀더이고 클릭 시 실제 임베드가
열립니다. 인스타그램/틱톡 임베드는 무거워서 카드에 직접 깔지 않았습니다.
정지 이미지를 `public/refs/`에 넣고 `Reference`에 `thumbnail` 필드를 추가하는 것을
권합니다.

**예산 배분 규칙.** `planBudget()`의 규칙은 코드 주석에 적어두었습니다.
한 유형이 예산의 60%를 넘지 않도록 분산하고, 시딩은 최소 10슬롯 제약을 지킵니다.
영업 정책에 맞게 가중치(`goalWeight`)만 조정하면 결과가 바뀝니다.

## 5. 확인한 사항

- `npx tsc --noEmit` 통과
- `npx next build` 통과 (7개 라우트 정상 생성)
- 데스크탑 1440px / 모바일 390px 렌더 확인
- 예산 입력 → 조합 제안 → 하단 요약 바 → 신청 모달까지 흐름 동작 확인
- 키보드 포커스 링, `prefers-reduced-motion`, ESC로 모달 닫기 반영
- 한글 줄바꿈은 `word-break: keep-all`로 어절 단위 처리

## 6. 알려진 제한

- 신청 시 슬롯이 실제로 차감되지 않습니다 (메일 발송까지만). 4번 참고
- 예상 도달·CPM은 추정치이며, 화면에도 보장 수치가 아니라고 명시해 두었습니다
- 폰트는 CDN(Pretendard, 구글 폰트)에서 불러옵니다. 사내망 제약이 있으면
  `next/font/local`로 self-host 전환을 권합니다
