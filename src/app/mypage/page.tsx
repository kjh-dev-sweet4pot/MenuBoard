"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Edit2, Check, X, Building2, User, Mail, Phone, FileText, Tag, Calendar, FileDown, CheckCircle, Clock, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase";
import { campaigns as demoCampaigns, myApplications as demoApplications } from "@/lib/data";
import { DEMO_BRAND_PROFILE, isDemoMode } from "@/lib/demo";
import Image from "next/image";
import { Campaign, ApplicationStatus, MyApplication } from "@/lib/types";
import InvoiceModal from "@/components/InvoiceModal";

type AppFilter = "all" | ApplicationStatus | "payment_progress";

const STATUS_META: Record<ApplicationStatus, { label: string; bg: string; border: string; color: string }> = {
  pending:             { label: "신청 중",      bg: "#f7faf0", border: "#e8e0a8",  color: "#b45309" },
  approved:            { label: "결제 대기",    bg: "#e8f2f0", border: "#b8d4ce",  color: "#1f524b" },
  payment_pending:     { label: "결제 대기",    bg: "#e8f2f0", border: "#b8d4ce",  color: "#1f524b" },
  payment_confirming:  { label: "입금 확인 중", bg: "#eef2f1", border: "#d5e0dd",  color: "#5a6b68" },
  active:              { label: "진행 중",      bg: "#f3f9e8", border: "#c5e88a",  color: "#3d6b28" },
  completed:           { label: "완료",         bg: "#eef2f1", border: "#d5e0dd",  color: "#5a6b68" },
  rejected:            { label: "반려",         bg: "#fdf4f2", border: "#f0c4b8",  color: "#e85a3c" },
};

const PLATFORM_LABEL: Record<string, string> = {
  youtube: "YouTube", instagram: "Instagram", tiktok: "TikTok", xiaohongshu: "Xiaohongshu",
};

const FILTER_TABS: { key: AppFilter; label: string }[] = [
  { key: "all",              label: "전체" },
  { key: "pending",          label: "신청 중" },
  { key: "payment_progress", label: "결제 대기" },
  { key: "active",           label: "진행 중" },
  { key: "completed",        label: "완료" },
];

function formatPhone(raw: string): string {
  const d = raw.replace(/\D/g, "").slice(0, 11);
  if (d.startsWith("02")) {
    if (d.length <= 2) return d;
    if (d.length <= 6) return `${d.slice(0, 2)}-${d.slice(2)}`;
    if (d.length <= 9) return `${d.slice(0, 2)}-${d.slice(2, 5)}-${d.slice(5)}`;
    return `${d.slice(0, 2)}-${d.slice(2, 6)}-${d.slice(6)}`;
  }
  if (d.length <= 3) return d;
  if (d.length <= 7) return `${d.slice(0, 3)}-${d.slice(3)}`;
  return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
}

export default function MyPage() {
  const router = useRouter();
  const demo = isDemoMode();
  const supabase = createClient();

  const handleLogout = async () => {
    if (!demo) await supabase.auth.signOut();
    router.push("/");
  };

  const [filter, setFilter] = useState<AppFilter>("all");
  const [isEditing, setIsEditing] = useState(false);
  const [apps, setApps] = useState<MyApplication[]>([]);
  const [campaignMap, setCampaignMap] = useState<Record<string, Campaign>>({});
  const [dbLoading, setDbLoading] = useState(true);
  const [invoiceTarget, setInvoiceTarget] = useState<MyApplication | null>(null);
  const [paymentDates, setPaymentDates] = useState<Record<string, string>>({});

  const [profile, setProfile] = useState({
    companyName: "", brandName: "", contactName: "",
    email: "", phone: "", businessNumber: "",
  });
  const [draft, setDraft] = useState({ ...profile });

  // 유저 프로필 + 신청 내역 + 캠페인 정보 로드
  useEffect(() => {
    const load = async () => {
      if (demo) {
        setProfile(DEMO_BRAND_PROFILE);
        setDraft(DEMO_BRAND_PROFILE);
        setApps(demoApplications);
        const map: Record<string, Campaign> = {};
        demoCampaigns.forEach((c) => { map[c.id] = c; });
        setCampaignMap(map);
        setDbLoading(false);
        return;
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // 프로필
      const { data: userRow } = await supabase
        .from("users")
        .select("*")
        .eq("id", user.id)
        .single();

      if (userRow) {
        const p = {
          companyName: userRow.company_name || "",
          brandName: userRow.brand_name || "",
          contactName: userRow.contact_name || "",
          email: userRow.email || "",
          phone: userRow.phone || "",
          businessNumber: userRow.business_number || "",
        };
        setProfile(p);
        setDraft(p);
      }

      // 신청 내역
      const { data: appRows } = await supabase
        .from("applications")
        .select("*, invoices(*), slots(slot_number)")
        .eq("user_id", user.id)
        .order("applied_at", { ascending: false });

      if (appRows) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const mapped: MyApplication[] = appRows.map((r: any) => ({
          id: r.id,
          campaignId: r.campaign_id,
          slotId: r.slots?.slot_number ?? 0,
          status: r.status as ApplicationStatus,
          appliedAt: r.applied_at?.slice(0, 10) ?? "",
          companyName: r.company_name,
          brandName: r.brand_name,
          productName: r.product_name,
          invoiceNumber: r.invoices?.invoice_number,
          invoiceIssuedAt: r.invoices?.issued_at?.slice(0, 10),
          paymentDueDate: r.invoices?.payment_due_date,
          expectedPaymentDate: r.invoices?.expected_payment_date,
        }));
        setApps(mapped);

        // 연관 캠페인 로드
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const ids = [...new Set(appRows.map((r: any) => r.campaign_id))];
        if (ids.length > 0) {
          const { data: campRows } = await supabase
            .from("campaigns")
            .select("*, influencer:influencers(*), slots(*)")
            .in("id", ids);

          if (campRows) {
            const map: Record<string, Campaign> = {};
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            campRows.forEach((row: any) => {
              map[row.id] = {
                id: row.id,
                influencer: {
                  name: row.influencer.name,
                  handle: row.influencer.handle,
                  platform: row.influencer.platform,
                  followers: row.influencer.followers,
                  category: row.influencer.category,
                  thumbnailUrl: row.thumbnail_url || row.influencer.thumbnail_url,
                  profileUrl: row.influencer.profile_url,
                },
                contentTitle: row.content_title,
                contentType: row.content_type,
                recruitDeadline: row.recruit_deadline,
                shootingDate: row.shooting_date,
                publishDate: row.publish_date,
                totalSlots: row.total_slots,
                slots: row.slots
                  .sort((a: { slot_number: number }, b: { slot_number: number }) => a.slot_number - b.slot_number)
                  .map((s: { slot_number: number; status: string; brand_name?: string }) => ({
                    id: s.slot_number,
                    status: s.status as "available" | "reserved" | "filled",
                    brandName: s.brand_name ?? undefined,
                  })),
                totalCost: row.total_cost,
                perSlotCost: row.per_slot_cost,
                contentGuide: row.content_guide,
                restrictions: row.restrictions,
                status: row.status,
                country: row.country,
              };
            });
            setCampaignMap(map);
          }
        }
      }

      setDbLoading(false);
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const STATUS_ORDER: Record<string, number> = {
    approved: 0, payment_pending: 0,
    active: 1,
    pending: 2,
    payment_confirming: 3,
    completed: 4,
  };

  const filtered = useMemo(() => {
    let list: typeof apps;
    if (filter === "all") list = apps;
    else if (filter === "payment_progress") list = apps.filter((a) => a.status === "approved" || a.status === "payment_pending");
    else list = apps.filter((a) => a.status === filter);
    return [...list].sort((a, b) => (STATUS_ORDER[a.status] ?? 99) - (STATUS_ORDER[b.status] ?? 99));
  }, [filter, apps]);

  const paymentProgressCount = apps.filter((a) => a.status === "approved" || a.status === "payment_pending").length;

  const counts: Record<AppFilter, number> = {
    all:               apps.length,
    pending:           apps.filter((a) => a.status === "pending").length,
    payment_progress:  paymentProgressCount,
    approved:          apps.filter((a) => a.status === "approved").length,
    payment_pending:   apps.filter((a) => a.status === "payment_pending").length,
    payment_confirming:apps.filter((a) => a.status === "payment_confirming").length,
    active:            apps.filter((a) => a.status === "active").length,
    completed:         apps.filter((a) => a.status === "completed").length,
    rejected:          apps.filter((a) => a.status === "rejected").length,
  };

  const handleSave = async () => {
    if (!demo) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { error } = await supabase.from("users").upsert({
          id: user.id,
          email: user.email ?? "",
          company_name: draft.companyName,
          brand_name: draft.brandName,
          contact_name: draft.contactName,
          phone: draft.phone,
          business_number: draft.businessNumber,
        }, { onConflict: "id" });
        if (error) {
          alert("저장 실패: " + error.message);
          return;
        }
      }
    }
    setProfile({ ...draft });
    setIsEditing(false);
  };
  const handleCancel = () => { setDraft({ ...profile }); setIsEditing(false); };

  const updateApp = (id: string, patch: Partial<MyApplication>) => {
    setApps((prev) => prev.map((a) => a.id === id ? { ...a, ...patch } : a));
  };

  const handlePaymentDone = async (app: MyApplication) => {
    const date = paymentDates[app.id] || app.expectedPaymentDate;
    if (!date) return;

    if (demo) {
      updateApp(app.id, { status: "payment_confirming", expectedPaymentDate: date });
      return;
    }

    const { error: invErr } = await supabase
      .from("invoices")
      .update({ expected_payment_date: date, status: "payment_confirming" })
      .eq("application_id", app.id);

    if (invErr) {
      alert("처리 중 오류가 발생했습니다: " + invErr.message);
      return;
    }

    const { error: appErr } = await supabase
      .from("applications")
      .update({ status: "payment_confirming" })
      .eq("id", app.id);

    if (appErr) {
      alert("처리 중 오류가 발생했습니다: " + appErr.message);
      return;
    }

    updateApp(app.id, { status: "payment_confirming", expectedPaymentDate: date });
  };

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#eef2f1", color: "#0c2b28" }}>
      {/* Nav */}
      <nav style={{ position: "sticky", top: 0, backgroundColor: "#fff", borderBottom: "1px solid #d5e0dd", zIndex: 100, padding: "0 28px", display: "flex", alignItems: "center", height: "60px", gap: "24px" }}>
        <h1 style={{ fontSize: "20px", fontWeight: "900", color: "#0c2b28", letterSpacing: "-0.04em", cursor: "pointer", fontFamily: "var(--font-display)" }} onClick={() => router.push("/dashboard")}>
          SLAM PICK
        </h1>
        <div style={{ flex: 1 }} />
        <button
          onClick={() => router.push("/dashboard")}
          style={{ padding: "7px 24px", backgroundColor: "#d4f54a", border: "1px solid #d4f54a", borderRadius: "6px", color: "#0c2b28", fontSize: "13px", fontWeight: "700", cursor: "pointer", transition: "all 0.15s", marginRight: "16px" }}
          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "#b8db2e"; e.currentTarget.style.borderColor = "#b8db2e"; }}
          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "#d4f54a"; e.currentTarget.style.borderColor = "#d4f54a"; }}
        >
          ← 캠페인 목록
        </button>
        <button
          onClick={handleLogout}
          style={{ background: "none", border: "none", color: "#8a9b97", cursor: "pointer", display: "flex", alignItems: "center", gap: "5px", fontSize: "13px" }}
        >
          <LogOut size={14} /><span>Log Out</span>
        </button>
      </nav>

      <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "32px 28px" }}>
        {dbLoading && (
          <div style={{ textAlign: "center", padding: "80px 0", color: "#8a9b97", fontSize: "14px" }}>
            불러오는 중...
          </div>
        )}
        {!dbLoading && (<>
        {/* Title */}
        <div style={{ marginBottom: "32px", textAlign: "center" }}>
          <h2 style={{ fontSize: "clamp(28px, 4vw, 42px)", fontWeight: "900", color: "#0c2b28", letterSpacing: "-0.04em", lineHeight: 1.1, marginBottom: "10px", fontFamily: "var(--font-display)" }}>
            MY DASHBOARD
          </h2>
          <p style={{ fontSize: "14px", color: "#8a9b97" }}>신청 현황 및 브랜드 정보를 관리하세요</p>
        </div>

        {/* Two-column layout */}
        <div style={{ display: "flex", gap: "24px", alignItems: "flex-start" }}>

          {/* ── Left: Profile ── */}
          <div style={{ width: "288px", flexShrink: 0 }}>
            <div style={{ backgroundColor: "#f7faf9", border: "1px solid #d5e0dd", borderRadius: "8px", overflow: "hidden" }}>
              <div style={{ padding: "18px 20px 14px", borderBottom: "1px solid #eef2f1", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "13px", fontWeight: "700", color: "#0c2b28" }}>브랜드 정보</span>
                {!isEditing ? (
                  <button onClick={() => setIsEditing(true)} style={{ display: "flex", alignItems: "center", gap: "4px", background: "none", border: "1px solid #d5e0dd", borderRadius: "6px", padding: "4px 10px", fontSize: "12px", color: "#5a6b68", cursor: "pointer", transition: "all 0.15s" }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#8a9b97"; e.currentTarget.style.color = "#143d38"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#d5e0dd"; e.currentTarget.style.color = "#5a6b68"; }}>
                    <Edit2 size={11} /> 수정
                  </button>
                ) : (
                  <div style={{ display: "flex", gap: "6px" }}>
                    <button onClick={handleSave} style={{ display: "flex", alignItems: "center", gap: "4px", backgroundColor: "#d4f54a", border: "none", borderRadius: "6px", padding: "4px 10px", fontSize: "12px", color: "#0c2b28", cursor: "pointer", fontWeight: "600" }}>
                      <Check size={11} /> 저장
                    </button>
                    <button onClick={handleCancel} style={{ background: "none", border: "1px solid #d5e0dd", borderRadius: "6px", padding: "4px 8px", fontSize: "12px", color: "#8a9b97", cursor: "pointer" }}>
                      <X size={11} />
                    </button>
                  </div>
                )}
              </div>
              <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: "12px" }}>
                <ProfileField icon={<Building2 size={13} />} label="회사명"    value={isEditing ? draft.companyName    : profile.companyName}    editing={isEditing} onChange={(v) => setDraft({ ...draft, companyName: v })} />
                <ProfileField icon={<Tag size={13} />}       label="브랜드명"  value={isEditing ? draft.brandName      : profile.brandName}      editing={isEditing} onChange={(v) => setDraft({ ...draft, brandName: v })} />
                <ProfileField icon={<User size={13} />}      label="담당자명"  value={isEditing ? draft.contactName    : profile.contactName}    editing={isEditing} onChange={(v) => setDraft({ ...draft, contactName: v })} />
                <ProfileField icon={<Mail size={13} />}      label="이메일"    value={isEditing ? draft.email          : profile.email}          editing={isEditing} onChange={(v) => setDraft({ ...draft, email: v })} />
                <ProfileField icon={<Phone size={13} />}     label="전화번호"  value={isEditing ? draft.phone          : profile.phone}          editing={isEditing} onChange={(v) => setDraft({ ...draft, phone: formatPhone(v) })} />
                <ProfileField icon={<FileText size={13} />}  label="사업자번호" value={isEditing ? draft.businessNumber : profile.businessNumber} editing={isEditing} onChange={(v) => setDraft({ ...draft, businessNumber: v })} />
              </div>
            </div>
          </div>

          {/* ── Right: Applications ── */}
          <div style={{ flex: 1, minWidth: 0 }}>
            {/* Filter tabs */}
            <div style={{ backgroundColor: "#f7faf9", border: "1px solid #d5e0dd", borderRadius: "8px", padding: "12px 16px", marginBottom: "16px", display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
              {FILTER_TABS.map(({ key, label }) => {
                const count = counts[key];
                const isActive = filter === key;
                const needsAction = key === "payment_progress" && paymentProgressCount > 0;
                return (
                  <button
                    key={key}
                    onClick={() => setFilter(key)}
                    style={{
                      padding: "5px 12px", borderRadius: "6px",
                      border: `1px solid ${isActive ? "#d4f54a" : "#d5e0dd"}`,
                      backgroundColor: isActive ? "#d4f54a" : "transparent",
                      color: isActive ? "#0c2b28" : "#5a6b68",
                      fontSize: "12px", fontWeight: isActive ? "700" : "400",
                      cursor: "pointer", display: "flex", alignItems: "center", gap: "5px",
                      transition: "all 0.15s",
                    }}
                    onMouseEnter={(e) => { if (!isActive) { e.currentTarget.style.borderColor = "#8a9b97"; e.currentTarget.style.color = "#143d38"; } }}
                    onMouseLeave={(e) => { if (!isActive) { e.currentTarget.style.borderColor = "#d5e0dd"; e.currentTarget.style.color = "#5a6b68"; } }}
                  >
                    {label}
                    {count > 0 && (
                      <span style={{ backgroundColor: isActive ? "rgba(12,43,40,0.12)" : needsAction ? "#1f524b" : "#eef2f1", color: isActive ? "#0c2b28" : needsAction ? "#fff" : "#8a9b97", borderRadius: "10px", padding: "1px 6px", fontSize: "11px", fontWeight: "700" }}>
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
              <span style={{ marginLeft: "auto", fontSize: "12px", color: "#8a9b97" }}>{filtered.length}건</span>
            </div>

            {/* Application cards */}
            {filtered.length === 0 ? (
              <div style={{ padding: "60px", textAlign: "center", color: "#8a9b97", border: "1px dashed #d5e0dd", borderRadius: "8px", backgroundColor: "#f7faf9" }}>
                <p style={{ fontSize: "14px" }}>신청 내역이 없습니다</p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {filtered.map((app) => {
                  const campaign = campaignMap[app.campaignId];
                  if (!campaign) return null;
                  const meta = STATUS_META[app.status];
                  const currentDate = paymentDates[app.id] || app.expectedPaymentDate || "";
                  const canSubmitPayment = !!currentDate;
                  return (
                    <div
                      key={app.id}
                      style={{ backgroundColor: "#fff", border: "1px solid #d5e0dd", borderRadius: "8px", overflow: "hidden" }}
                    >
                      {/* Main row */}
                      <div style={{ padding: "16px 20px", display: "flex", alignItems: "center", gap: "16px" }}>
                        <div style={{ width: "64px", height: "64px", borderRadius: "10px", overflow: "hidden", flexShrink: 0, backgroundColor: "#eef2f1", position: "relative" }}>
                          <Image src={campaign.influencer.thumbnailUrl} alt={campaign.influencer.name} fill style={{ objectFit: "cover" }} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                            <span style={{ fontSize: "11px", fontWeight: "600", padding: "2px 8px", backgroundColor: meta.bg, border: `1px solid ${meta.border}`, borderRadius: "6px", color: meta.color }}>
                              {meta.label}
                            </span>
                            <span style={{ fontSize: "11px", color: "#8a9b97" }}>슬롯 #{app.slotId}</span>
                          </div>
                          <p style={{ fontSize: "14px", fontWeight: "700", color: "#0c2b28", marginBottom: "4px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {campaign.contentTitle}
                          </p>
                          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                            <span style={{ fontSize: "12px", color: "#5a6b68" }}>{campaign.influencer.name} · {PLATFORM_LABEL[campaign.influencer.platform]}</span>
                            <span style={{ width: "1px", height: "10px", backgroundColor: "#d5e0dd" }} />
                            <span style={{ fontSize: "12px", color: "#8a9b97", display: "flex", alignItems: "center", gap: "3px" }}>
                              <Calendar size={11} /> 신청일 {app.appliedAt}
                            </span>
                          </div>
                          <p style={{ fontSize: "12px", color: "#8a9b97", marginTop: "3px" }}>제품: {app.productName}</p>
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "4px", flexShrink: 0 }}>
                          <span style={{ fontSize: "16px", fontWeight: "800", color: "#0c2b28" }}>
                            {(campaign.perSlotCost / 10000).toLocaleString("ko-KR")}만원
                          </span>
                          <span style={{ fontSize: "11px", color: "#8a9b97" }}>슬롯 비용</span>
                        </div>
                      </div>

                      {/* ── 결제 대기 (approved + payment_pending) ── */}
                      {(app.status === "approved" || app.status === "payment_pending") && (
                        <div style={{ borderTop: "1px solid #b8d4ce", backgroundColor: "#e8f2f0", padding: "16px 20px", display: "flex", flexDirection: "column", gap: "14px" }}>
                          {/* Header */}
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <AlertCircle size={14} color="#1f524b" />
                            <span style={{ fontSize: "13px", fontWeight: "700", color: "#1f524b" }}>
                              승인되었습니다 — 인보이스를 확인하고 입금을 완료해 주세요.
                            </span>
                          </div>

                          {app.invoiceNumber ? (
                            <>
                              {/* Invoice button — prominent */}
                              <button
                                onClick={() => setInvoiceTarget(app)}
                                style={{
                                  width: "100%",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  gap: "8px",
                                  padding: "13px 20px",
                                  backgroundColor: "#fff",
                                  border: "1.5px solid #b8d4ce",
                                  borderRadius: "8px",
                                  color: "#0c2b28",
                                  fontSize: "14px",
                                  fontWeight: "700",
                                  cursor: "pointer",
                                  transition: "all 0.15s",
                                  letterSpacing: "-0.01em",
                                }}
                                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "#f3f9e8"; e.currentTarget.style.borderColor = "#d4f54a"; }}
                                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "#fff"; e.currentTarget.style.borderColor = "#b8d4ce"; }}
                              >
                                <FileDown size={16} />
                                인보이스 확인하기 ({app.invoiceNumber})
                              </button>

                              {/* Payment date + submit */}
                              <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                                <span style={{ fontSize: "13px", fontWeight: "600", color: "#143d38", flexShrink: 0 }}>입금날짜:</span>
                                <input
                                  type="date"
                                  value={paymentDates[app.id] ?? (app.expectedPaymentDate || "")}
                                  onChange={(e) => setPaymentDates({ ...paymentDates, [app.id]: e.target.value })}
                                  min={new Date().toISOString().split("T")[0]}
                                  style={{ flex: 1, minWidth: "140px", padding: "8px 12px", border: "1px solid #d5e0dd", borderRadius: "8px", fontSize: "13px", color: "#143d38", outline: "none", fontFamily: "inherit", backgroundColor: "#fff" }}
                                />
                                <button
                                  onClick={() => handlePaymentDone(app)}
                                  disabled={!canSubmitPayment}
                                  style={{
                                    padding: "8px 20px",
                                    backgroundColor: canSubmitPayment ? "#d4f54a" : "#d5e0dd",
                                    border: "none",
                                    borderRadius: "6px",
                                    color: canSubmitPayment ? "#0c2b28" : "#8a9b97",
                                    fontSize: "13px",
                                    fontWeight: "700",
                                    cursor: canSubmitPayment ? "pointer" : "default",
                                    transition: "background-color 0.15s",
                                    flexShrink: 0,
                                  }}
                                  onMouseEnter={(e) => { if (canSubmitPayment) e.currentTarget.style.backgroundColor = "#b8db2e"; }}
                                  onMouseLeave={(e) => { if (canSubmitPayment) e.currentTarget.style.backgroundColor = "#d4f54a"; }}
                                >
                                  입금 완료
                                </button>
                              </div>
                              {app.paymentDueDate && (
                                <p style={{ fontSize: "11px", color: "#5a6b68" }}>납부 기한: <strong style={{ color: "#e85a3c" }}>{app.paymentDueDate}</strong></p>
                              )}
                            </>
                          ) : (
                            <div style={{ padding: "12px 16px", backgroundColor: "#fff", border: "1px dashed #b8d4ce", borderRadius: "8px", display: "flex", alignItems: "center", gap: "8px" }}>
                              <Clock size={13} color="#8a9b97" />
                              <span style={{ fontSize: "13px", color: "#5a6b68" }}>인보이스 발행 준비 중입니다. 잠시 후 다시 확인해 주세요.</span>
                            </div>
                          )}
                        </div>
                      )}

                      {app.status === "payment_confirming" && (
                        <div style={{ borderTop: "1px solid #eef2f1", backgroundColor: "#f7faf9", padding: "12px 20px", display: "flex", alignItems: "center", gap: "8px" }}>
                          <Clock size={13} color="#8a9b97" />
                          <span style={{ fontSize: "13px", color: "#5a6b68" }}>
                            입금 확인 중입니다. 확인 완료 후 진행 중으로 변경됩니다.
                          </span>
                          {app.expectedPaymentDate && (
                            <span style={{ marginLeft: "auto", fontSize: "11px", color: "#8a9b97" }}>입금일: {app.expectedPaymentDate}</span>
                          )}
                        </div>
                      )}

                      {app.status === "active" && (
                        <div style={{ borderTop: "1px solid #c5e88a", backgroundColor: "#f3f9e8", padding: "12px 20px", display: "flex", alignItems: "center", gap: "8px" }}>
                          <CheckCircle size={13} color="#3d6b28" />
                          <span style={{ fontSize: "13px", color: "#3d6b28", fontWeight: "600" }}>캠페인 진행 중</span>
                          <span style={{ fontSize: "12px", color: "#8a9b97", marginLeft: "8px" }}>
                            촬영일 {campaign.shootingDate} · 게시일 {campaign.publishDate}
                          </span>
                        </div>
                      )}

                      {app.status === "completed" && (
                        <div style={{ borderTop: "1px solid #eef2f1", backgroundColor: "#f7faf9", padding: "12px 20px", display: "flex", alignItems: "center", gap: "8px" }}>
                          <CheckCircle size={13} color="#8a9b97" />
                          <span style={{ fontSize: "13px", color: "#8a9b97" }}>캠페인이 완료되었습니다.</span>
                          <button
                            onClick={() => setInvoiceTarget(app)}
                            style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: "4px", background: "none", border: "none", color: "#8a9b97", fontSize: "12px", cursor: "pointer", textDecoration: "underline" }}
                          >
                            <FileDown size={11} /> 인보이스
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
        </>)}
      </div>

      {/* Invoice Modal */}
      {invoiceTarget && (() => {
        const campaign = campaignMap[invoiceTarget.campaignId];
        if (!campaign) return null;
        return <InvoiceModal application={invoiceTarget} campaign={campaign} onClose={() => setInvoiceTarget(null)} />;
      })()}
    </div>
  );
}

function ProfileField({ icon, label, value, editing, onChange }: { icon: React.ReactNode; label: string; value: string; editing: boolean; onChange: (v: string) => void }) {
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: "5px", marginBottom: "4px" }}>
        <span style={{ color: "#8a9b97" }}>{icon}</span>
        <span style={{ fontSize: "11px", color: "#8a9b97", fontWeight: "600" }}>{label}</span>
      </div>
      {editing ? (
        <input value={value} onChange={(e) => onChange(e.target.value)}
          placeholder={label + " 입력"}
          style={{ width: "100%", backgroundColor: "#f7faf9", border: "1px solid #d5e0dd", borderRadius: "6px", color: "#0c2b28", padding: "7px 10px", fontSize: "13px", outline: "none", fontFamily: "inherit", transition: "border-color 0.15s" }}
          onFocus={(e) => (e.currentTarget.style.borderColor = "#8a9b97")}
          onBlur={(e) => (e.currentTarget.style.borderColor = "#d5e0dd")}
        />
      ) : (
        <p style={{ fontSize: "13px", color: value ? "#143d38" : "#d5e0dd", fontWeight: "500", paddingLeft: "2px" }}>{value || "미입력"}</p>
      )}
    </div>
  );
}
