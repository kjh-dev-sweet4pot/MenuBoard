import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface SelectionLine {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

const won = (n: number) => "₩" + Number(n || 0).toLocaleString("ko-KR");

const esc = (v: unknown) =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export async function POST(req: NextRequest) {
  const body = await req.json();
  const {
    brand,
    manager,
    email,
    phone,
    product,
    memo,
    budget,
    owmBudget,
    selection = [],
    totalSlots = 0,
    totalCost = 0,
    estReach = 0,
  } = body as {
    brand?: string;
    manager?: string;
    email?: string;
    phone?: string;
    product?: string;
    memo?: string;
    budget?: number;
    owmBudget?: string;
    selection?: SelectionLine[];
    totalSlots?: number;
    totalCost?: number;
    estReach?: number;
  };

  if (!brand || !manager || !email || !phone) {
    return NextResponse.json(
      { error: "브랜드명, 담당자명, 이메일, 연락처는 필수입니다." },
      { status: 400 }
    );
  }

  const demo =
    process.env.NEXT_PUBLIC_DEMO_MODE === "true" || !process.env.RESEND_API_KEY;
  if (demo) {
    return NextResponse.json({ ok: true });
  }

  const { Resend } = await import("resend");
  const resend = new Resend(process.env.RESEND_API_KEY);

  const rows = (selection ?? [])
    .map(
      (s) => `
      <tr style="border-bottom:1px solid #eee;">
        <td style="padding:11px 0;font-size:14px;">${esc(s.name)}</td>
        <td style="padding:11px 0;font-size:14px;text-align:center;">${esc(s.quantity)}슬롯</td>
        <td style="padding:11px 0;font-size:14px;text-align:right;font-weight:600;">${won(s.subtotal)}</td>
      </tr>`
    )
    .join("");

  const selectionBlock =
    (selection?.length ?? 0) > 0
      ? `
      <h3 style="font-size:13px;letter-spacing:.12em;color:#7a1c2b;margin:34px 0 12px;">선택한 슬롯 조합</h3>
      <table style="width:100%;border-collapse:collapse;">
        <thead>
          <tr style="border-bottom:1px solid #121212;">
            <th style="text-align:left;padding:8px 0;font-size:11px;color:#8b857e;font-weight:600;">유형</th>
            <th style="text-align:center;padding:8px 0;font-size:11px;color:#8b857e;font-weight:600;">수량</th>
            <th style="text-align:right;padding:8px 0;font-size:11px;color:#8b857e;font-weight:600;">금액</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
        <tfoot>
          <tr>
            <td style="padding:14px 0;font-size:13px;">합계 (VAT 별도)</td>
            <td style="padding:14px 0;font-size:13px;text-align:center;">${esc(totalSlots)}슬롯</td>
            <td style="padding:14px 0;font-size:18px;text-align:right;font-weight:700;">${won(totalCost)}</td>
          </tr>
          <tr>
            <td colspan="3" style="padding:0 0 6px;font-size:12px;color:#8b857e;">
              예상 누적 도달 ${Number(estReach || 0).toLocaleString("ko-KR")}
            </td>
          </tr>
        </tfoot>
      </table>`
      : `<p style="font-size:13px;color:#8b857e;margin-top:30px;">선택된 슬롯 없이 문의만 접수되었습니다.</p>`;

  const budgetText = budget ? won(budget) : owmBudget || "미입력";

  const { error } = await resend.emails.send({
    from: "SLAM PICK <onboarding@resend.dev>",
    to: "tjswo@slam-global.com",
    replyTo: email,
    subject: `[슬롯 신청] ${brand} · ${totalSlots}슬롯 · ${won(totalCost)}`,
    html: `
      <div style="font-family:-apple-system,'Malgun Gothic',sans-serif;max-width:560px;margin:0 auto;padding:40px 24px;color:#121212;">
        <p style="font-size:11px;letter-spacing:.2em;color:#7a1c2b;font-weight:700;margin:0 0 10px;">SLOT APPLICATION</p>
        <h2 style="font-size:22px;font-weight:600;margin:0 0 8px;">새로운 슬롯 신청이 접수되었습니다</h2>
        <p style="color:#8b857e;font-size:13px;margin:0 0 30px;">랜딩 페이지 예산 플래너를 통해 들어온 신청입니다.</p>

        <table style="width:100%;border-collapse:collapse;">
          <tr style="border-bottom:1px solid #eee;">
            <td style="padding:12px 0;font-size:12px;color:#8b857e;width:130px;">브랜드명</td>
            <td style="padding:12px 0;font-size:15px;font-weight:600;">${esc(brand)}</td>
          </tr>
          <tr style="border-bottom:1px solid #eee;">
            <td style="padding:12px 0;font-size:12px;color:#8b857e;">제품명</td>
            <td style="padding:12px 0;font-size:15px;">${esc(product) || "미입력"}</td>
          </tr>
          <tr style="border-bottom:1px solid #eee;">
            <td style="padding:12px 0;font-size:12px;color:#8b857e;">담당자명</td>
            <td style="padding:12px 0;font-size:15px;font-weight:600;">${esc(manager)}</td>
          </tr>
          <tr style="border-bottom:1px solid #eee;">
            <td style="padding:12px 0;font-size:12px;color:#8b857e;">이메일</td>
            <td style="padding:12px 0;font-size:15px;">${esc(email)}</td>
          </tr>
          <tr style="border-bottom:1px solid #eee;">
            <td style="padding:12px 0;font-size:12px;color:#8b857e;">연락처</td>
            <td style="padding:12px 0;font-size:15px;">${esc(phone)}</td>
          </tr>
          <tr style="border-bottom:1px solid #eee;">
            <td style="padding:12px 0;font-size:12px;color:#8b857e;">입력 예산</td>
            <td style="padding:12px 0;font-size:15px;font-weight:600;">${esc(budgetText)}</td>
          </tr>
          <tr>
            <td style="padding:12px 0;font-size:12px;color:#8b857e;vertical-align:top;">전달사항</td>
            <td style="padding:12px 0;font-size:14px;line-height:1.7;white-space:pre-wrap;">${esc(memo) || "—"}</td>
          </tr>
        </table>

        ${selectionBlock}

        <p style="margin-top:34px;font-size:11px;color:#c9c4bd;">
          신청 시각: ${new Date().toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })}
        </p>
      </div>
    `,
  });

  if (error) {
    return NextResponse.json({ error: "이메일 발송에 실패했습니다." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
