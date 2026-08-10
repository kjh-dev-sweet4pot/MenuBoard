"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { LogOut, CheckCircle, XCircle, Clock, BarChart2, Users, Layers, Plus, Pencil, Trash2, ChevronDown, ChevronUp, ExternalLink, Copy, Check, FileDown } from "lucide-react";
import { createClient } from "@/lib/supabase";
import { campaigns as demoCampaigns, myApplications as demoApplications } from "@/lib/data";
import { isDemoMode } from "@/lib/demo";
import { ApplicationStatus } from "@/lib/types";
import CampaignFormModal, { type CampaignEditData } from "@/components/CampaignFormModal";
import InvoiceModal from "@/components/InvoiceModal";

const ADMIN_EMAILS = ["admin@slam-global.com"];

interface AdminApp {
  id: string;
  slotDbId: string;
  slotNumber: number;
  campaignId: string;
  campaignTitle: string;
  perSlotCost: number;
  influencerName: string;
  influencerPlatform: string;
  influencerThumbnail: string;
  companyName: string;
  brandName: string;
  productName: string;
  productUrl?: string;
  productDescription?: string;
  exposurePoint?: string;
  referenceVideoUrl?: string;
  precautions?: string;
  contactName: string;
  contactEmail: string;
  contactPhone?: string;
  status: ApplicationStatus;
  appliedAt: string;
  invoiceNumber?: string;
  invoiceIssuedAt?: string;
  paymentDueDate?: string;
  expectedPaymentDate?: string;
}

interface AdminCampaign {
  id: string;
  influencerId: string;
  contentTitle: string;
  contentType: string;
  recruitDeadline: string;
  shootingDate: string;
  publishDate: string;
  status: "open" | "closing";
  perSlotCost: number;
  totalSlots: number;
  country: "us" | "jp" | "cn";
  thumbnailUrl: string;
  contentGuide: string[];
  restrictions: string[];
  influencerName: string;
  influencerPlatform: string;
  influencerThumbnail: string;
  slots: { number: number; status: string; brandName?: string }[];
}

const STATUS_META: Record<ApplicationStatus, { label: string; color: string; bg: string; border: string }> = {
  pending:            { label: "신청 중",      color: "#b45309", bg: "#f7faf0", border: "#e8e0a8" },
  approved:           { label: "승인됨",       color: "#1f524b", bg: "#e8f2f0", border: "#b8d4ce" },
  payment_pending:    { label: "입금 대기",    color: "#1f524b", bg: "#e8f2f0", border: "#b8d4ce" },
  payment_confirming: { label: "입금 확인 중", color: "#5a6b68", bg: "#eef2f1", border: "#d5e0dd" },
  active:             { label: "진행 중",      color: "#3d6b28", bg: "#f3f9e8", border: "#c5e88a" },
  completed:          { label: "완료",         color: "#5a6b68", bg: "#eef2f1", border: "#d5e0dd" },
  rejected:           { label: "반려",         color: "#e85a3c", bg: "#fdf4f2", border: "#f0c4b8" },
};

type AppFilter = "all" | "pending" | "payment_waiting" | "payment_confirming" | "active" | "completed" | "rejected";
const FILTER_TABS: { key: AppFilter; label: string }[] = [
  { key: "all",               label: "전체" },
  { key: "pending",           label: "신청 중" },
  { key: "payment_waiting",   label: "결제 대기" },
  { key: "payment_confirming",label: "입금 확인 중" },
  { key: "active",            label: "진행 중" },
  { key: "completed",         label: "완료" },
  { key: "rejected",          label: "반려" },
];

const PLATFORM_LABEL: Record<string, string> = {
  youtube: "YouTube", instagram: "Instagram", tiktok: "TikTok", xiaohongshu: "Xiaohongshu",
};

export default function AdminPage() {
  const router = useRouter();
  const demo = isDemoMode();
  const supabase = createClient();

  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [activeTab, setActiveTab] = useState<"applications" | "campaigns">("applications");
  const [appFilter, setAppFilter] = useState<AppFilter>("all");
  const [apps, setApps] = useState<AdminApp[]>([]);
  const [campaigns, setCampaigns] = useState<AdminCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [campaignModal, setCampaignModal] = useState<{ open: boolean; mode: "create" | "edit"; target?: CampaignEditData }>({ open: false, mode: "create" });
  const [expandedAppId, setExpandedAppId] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);
  const [invoiceTarget, setInvoiceTarget] = useState<AdminApp | null>(null);
  const [slotEditTarget, setSlotEditTarget] = useState<{
    campaignId: string;
    campaignTitle: string;
    slot: { number: number; status: string; brandName?: string };
  } | null>(null);

  const handleCopyEmail = (email: string) => {
    navigator.clipboard.writeText(email);
    setCopiedEmail(email);
    setTimeout(() => setCopiedEmail(null), 2000);
  };

  const handleLogout = async () => {
    if (!demo) await supabase.auth.signOut();
    router.push("/");
  };

  const loadDemoData = () => {
    const campById = Object.fromEntries(demoCampaigns.map((c) => [c.id, c]));
    setApps(
      demoApplications.map((app) => {
        const camp = campById[app.campaignId];
        return {
          id: app.id,
          slotDbId: `demo-slot-${app.id}`,
          slotNumber: app.slotId,
          campaignId: app.campaignId,
          campaignTitle: camp?.contentTitle ?? "",
          perSlotCost: camp?.perSlotCost ?? 0,
          influencerName: camp?.influencer.name ?? "",
          influencerPlatform: camp?.influencer.platform ?? "",
          influencerThumbnail: camp?.influencer.thumbnailUrl ?? "",
          companyName: app.companyName,
          brandName: app.brandName,
          productName: app.productName,
          contactName: "김담당",
          contactEmail: "demo@brandkorea.com",
          contactPhone: "010-1234-5678",
          status: app.status,
          appliedAt: app.appliedAt,
          invoiceNumber: app.invoiceNumber,
          invoiceIssuedAt: app.invoiceIssuedAt,
          paymentDueDate: app.paymentDueDate,
          expectedPaymentDate: app.expectedPaymentDate,
        };
      })
    );
    setCampaigns(
      demoCampaigns.map((c) => ({
        id: c.id,
        influencerId: `demo-inf-${c.id}`,
        contentTitle: c.contentTitle,
        contentType: c.contentType,
        recruitDeadline: c.recruitDeadline,
        shootingDate: c.shootingDate,
        publishDate: c.publishDate,
        status: c.status,
        perSlotCost: c.perSlotCost,
        totalSlots: c.totalSlots,
        country: c.country,
        thumbnailUrl: c.influencer.thumbnailUrl,
        contentGuide: c.contentGuide,
        restrictions: c.restrictions,
        influencerName: c.influencer.name,
        influencerPlatform: c.influencer.platform,
        influencerThumbnail: c.influencer.thumbnailUrl,
        slots: c.slots.map((s) => ({
          number: s.id,
          status: s.status,
          brandName: s.brandName,
        })),
      }))
    );
    setLoading(false);
  };

  const loadData = async () => {
    setLoading(true);

    if (demo) {
      loadDemoData();
      return;
    }

    const { data: appRows } = await supabase
      .from("applications")
      .select(`
        id, campaign_id, slot_id,
        company_name, brand_name, product_name, product_url, product_description,
        exposure_point, reference_video_url, precautions,
        contact_name, contact_email, contact_phone,
        status, applied_at,
        slots(id, slot_number),
        campaigns(id, content_title, per_slot_cost, influencer:influencers!campaigns_influencer_id_fkey(name, platform, thumbnail_url)),
        invoices(invoice_number, issued_at, payment_due_date, expected_payment_date)
      `)
      .order("applied_at", { ascending: false });

    if (appRows) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      setApps(appRows.map((r: any) => {
        const row = r as any;
        const slot = (Array.isArray(row.slots) ? row.slots[0] : row.slots) as { id: string; slot_number: number } | null;
        const camp = (Array.isArray(row.campaigns) ? row.campaigns[0] : row.campaigns) as { content_title: string; per_slot_cost: number; influencer: { name: string; platform: string; thumbnail_url: string } } | null;
        const inv = (Array.isArray(row.invoices) ? row.invoices[0] : row.invoices) as { invoice_number?: string; issued_at?: string; payment_due_date?: string; expected_payment_date?: string } | null;
        return {
          id: row.id,
          slotDbId: slot?.id ?? "",
          slotNumber: slot?.slot_number ?? 0,
          campaignId: row.campaign_id,
          campaignTitle: camp?.content_title ?? "",
          perSlotCost: camp?.per_slot_cost ?? 0,
          influencerName: camp?.influencer?.name ?? "",
          influencerPlatform: camp?.influencer?.platform ?? "",
          influencerThumbnail: camp?.influencer?.thumbnail_url ?? "",
          companyName: row.company_name,
          brandName: row.brand_name,
          productName: row.product_name,
          productUrl: row.product_url ?? undefined,
          productDescription: row.product_description ?? undefined,
          exposurePoint: row.exposure_point ?? undefined,
          referenceVideoUrl: row.reference_video_url ?? undefined,
          precautions: row.precautions ?? undefined,
          contactName: row.contact_name ?? "",
          contactEmail: row.contact_email,
          contactPhone: row.contact_phone ?? undefined,
          status: row.status as ApplicationStatus,
          appliedAt: row.applied_at?.slice(0, 10) ?? "",
          invoiceNumber: inv?.invoice_number,
          invoiceIssuedAt: inv?.issued_at?.slice(0, 10),
          paymentDueDate: inv?.payment_due_date,
          expectedPaymentDate: inv?.expected_payment_date,
        };
      }));
    }

    const { data: campRows } = await supabase
      .from("campaigns")
      .select(`
        id, influencer_id, content_title, content_type, recruit_deadline,
        shooting_date, publish_date, status, per_slot_cost, total_slots,
        country, thumbnail_url, content_guide, restrictions,
        influencer:influencers!campaigns_influencer_id_fkey(id, name, handle, platform, followers, thumbnail_url),
        slots(slot_number, status, brand_name)
      `)
      .order("shooting_date", { ascending: true });

    if (campRows) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      setCampaigns(campRows.map((r: any) => {
        const row = r as any;
        const influencer = (Array.isArray(row.influencer) ? row.influencer[0] : row.influencer) as { id: string; name: string; platform: string; thumbnail_url: string } | null;
        return {
          id: row.id,
          influencerId: row.influencer_id ?? influencer?.id ?? "",
          contentTitle: row.content_title,
          contentType: row.content_type ?? "",
          recruitDeadline: row.recruit_deadline ?? "",
          shootingDate: row.shooting_date,
          publishDate: row.publish_date,
          status: row.status as "open" | "closing",
          perSlotCost: row.per_slot_cost,
          totalSlots: row.total_slots,
          country: row.country as "us" | "jp" | "cn",
          thumbnailUrl: row.thumbnail_url ?? "",
          contentGuide: Array.isArray(row.content_guide) ? row.content_guide : [],
          restrictions: Array.isArray(row.restrictions) ? row.restrictions : [],
          influencerName: influencer?.name ?? "",
          influencerPlatform: influencer?.platform ?? "",
          influencerThumbnail: influencer?.thumbnail_url ?? "",
          slots: [...(row.slots ?? [])]
            .sort((a: { slot_number: number }, b: { slot_number: number }) => a.slot_number - b.slot_number)
            .map((s: { slot_number: number; status: string; brand_name?: string }) => ({
              number: s.slot_number,
              status: s.status,
              brandName: s.brand_name,
            })),
        };
      }));
    }


    setLoading(false);
  };

  useEffect(() => {
    const init = async () => {
      if (demo) {
        setIsAdmin(true);
        loadDemoData();
        return;
      }
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || !ADMIN_EMAILS.includes(user.email ?? "")) {
        setIsAdmin(false);
        router.push("/dashboard");
        return;
      }
      setIsAdmin(true);
      await loadData();
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleApprove = async (app: AdminApp) => {
    setActionLoading(app.id + "_approve");
    try {
      const now = new Date();
      const dueDate = new Date(now);
      dueDate.setDate(dueDate.getDate() + 7);
      const invoiceNumber = `SP-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}-${Math.floor(Math.random() * 9000) + 1000}`;

      if (demo) {
        setApps((prev) =>
          prev.map((a) =>
            a.id === app.id
              ? {
                  ...a,
                  status: "approved",
                  invoiceNumber,
                  invoiceIssuedAt: now.toISOString().split("T")[0],
                  paymentDueDate: dueDate.toISOString().split("T")[0],
                }
              : a
          )
        );
        return;
      }

      const { error: invErr } = await supabase.from("invoices").insert({
        application_id: app.id,
        invoice_number: invoiceNumber,
        issued_at: now.toISOString().split("T")[0],
        payment_due_date: dueDate.toISOString().split("T")[0],
        status: "issued",
      });
      if (invErr) { alert("인보이스 생성 실패: " + invErr.message); return; }

      const { error: appErr } = await supabase.from("applications").update({ status: "approved" }).eq("id", app.id);
      if (appErr) { alert("승인 처리 실패: " + appErr.message); return; }

      setApps((prev) => prev.map((a) => a.id === app.id ? { ...a, status: "approved", invoiceNumber } : a));
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (app: AdminApp) => {
    setActionLoading(app.id + "_reject");
    try {
      if (demo) {
        setApps((prev) => prev.map((a) => a.id === app.id ? { ...a, status: "rejected" } : a));
        return;
      }

      const { error: appErr } = await supabase.from("applications").update({ status: "rejected" }).eq("id", app.id);
      if (appErr) { alert("반려 처리 실패: " + appErr.message); return; }

      if (app.slotDbId) {
        const { error: slotErr } = await supabase.from("slots").update({ status: "available", brand_name: null }).eq("id", app.slotDbId);
        if (slotErr) { alert("슬롯 초기화 실패: " + slotErr.message); return; }
      }
      setApps((prev) => prev.map((a) => a.id === app.id ? { ...a, status: "rejected" } : a));
    } finally {
      setActionLoading(null);
    }
  };

  const handleConfirmPayment = async (app: AdminApp) => {
    setActionLoading(app.id + "_confirm");
    try {
      if (demo) {
        setApps((prev) => prev.map((a) => a.id === app.id ? { ...a, status: "active" } : a));
        return;
      }

      const { error: invErr } = await supabase.from("invoices").update({ status: "paid" }).eq("application_id", app.id);
      if (invErr) { alert("인보이스 갱신 실패: " + invErr.message); return; }

      const { error: appErr } = await supabase.from("applications").update({ status: "active" }).eq("id", app.id);
      if (appErr) { alert("입금 확인 처리 실패: " + appErr.message); return; }

      if (app.slotDbId) {
        await supabase.from("slots").update({ status: "filled" }).eq("id", app.slotDbId);
      }
      setApps((prev) => prev.map((a) => a.id === app.id ? { ...a, status: "active" } : a));
    } finally {
      setActionLoading(null);
    }
  };

  const handleComplete = async (app: AdminApp) => {
    setActionLoading(app.id + "_complete");
    try {
      if (demo) {
        setApps((prev) => prev.map((a) => a.id === app.id ? { ...a, status: "completed" } : a));
        return;
      }

      const { error } = await supabase.from("applications").update({ status: "completed" }).eq("id", app.id);
      if (error) { alert("완료 처리 실패: " + error.message); return; }
      setApps((prev) => prev.map((a) => a.id === app.id ? { ...a, status: "completed" } : a));
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteCampaign = async (campaign: AdminCampaign) => {
    const hasActive = campaign.slots.some((s) => s.status !== "available");
    if (hasActive) {
      if (!window.confirm(`"${campaign.contentTitle}"에 예약/확정된 슬롯이 있습니다. 정말 삭제하시겠습니까?\n(연관된 신청 및 인보이스도 모두 삭제됩니다)`)) return;
    } else {
      if (!window.confirm(`"${campaign.contentTitle}"을 삭제하시겠습니까?`)) return;
    }

    if (demo) {
      setCampaigns((prev) => prev.filter((c) => c.id !== campaign.id));
      setApps((prev) => prev.filter((a) => a.campaignId !== campaign.id));
      return;
    }

    // 연관 데이터 순서대로 삭제
    const { data: slotRows } = await supabase.from("slots").select("id").eq("campaign_id", campaign.id);
    const slotIds = (slotRows ?? []).map((s: { id: string }) => s.id);

    if (slotIds.length > 0) {
      const { data: appRows } = await supabase.from("applications").select("id").in("slot_id", slotIds);
      const appIds = (appRows ?? []).map((a: { id: string }) => a.id);
      if (appIds.length > 0) {
        await supabase.from("invoices").delete().in("application_id", appIds);
        await supabase.from("applications").delete().in("id", appIds);
      }
      await supabase.from("slots").delete().eq("campaign_id", campaign.id);
    }

    await supabase.from("campaigns").delete().eq("id", campaign.id);
    setCampaigns((prev) => prev.filter((c) => c.id !== campaign.id));
  };

  const handleSaveSlot = async (campaignId: string, slotNumber: number, newStatus: string, newBrandName: string) => {
    const brandNameValue = newStatus === "available" ? null : (newBrandName.trim() || null);

    if (!demo) {
      const { error } = await supabase
        .from("slots")
        .update({ status: newStatus, brand_name: brandNameValue })
        .eq("campaign_id", campaignId)
        .eq("slot_number", slotNumber);
      if (error) { alert("저장 실패: " + error.message); return; }
    }

    setCampaigns((prev) =>
      prev.map((c) =>
        c.id !== campaignId ? c : {
          ...c,
          slots: c.slots.map((s) =>
            s.number !== slotNumber ? s : { ...s, status: newStatus, brandName: brandNameValue ?? undefined }
          ),
        }
      )
    );
    setSlotEditTarget(null);
  };

  const handleToggleCampaignStatus = async (campaign: AdminCampaign) => {
    const newStatus = campaign.status === "open" ? "closing" : "open";
    if (!demo) {
      await supabase.from("campaigns").update({ status: newStatus }).eq("id", campaign.id);
    }
    setCampaigns((prev) => prev.map((c) => c.id === campaign.id ? { ...c, status: newStatus } : c));
  };

  const filteredApps = useMemo(() => {
    if (appFilter === "all") return apps;
    if (appFilter === "payment_waiting") return apps.filter((a) => a.status === "approved" || a.status === "payment_pending");
    return apps.filter((a) => a.status === appFilter);
  }, [apps, appFilter]);

  const counts: Record<AppFilter, number> = {
    all: apps.length,
    pending: apps.filter((a) => a.status === "pending").length,
    payment_waiting: apps.filter((a) => a.status === "approved" || a.status === "payment_pending").length,
    payment_confirming: apps.filter((a) => a.status === "payment_confirming").length,
    active: apps.filter((a) => a.status === "active").length,
    completed: apps.filter((a) => a.status === "completed").length,
    rejected: apps.filter((a) => a.status === "rejected").length,
  };

  if (isAdmin === null) return null;

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#eef2f1", color: "#0c2b28" }}>
      {/* Nav */}
      <nav style={{ position: "sticky", top: 0, backgroundColor: "#0c2b28", borderBottom: "1px solid #143d38", zIndex: 100, padding: "0 28px", display: "flex", alignItems: "center", height: "60px", gap: "16px" }}>
        <h1
          style={{ fontSize: "20px", fontWeight: "900", color: "#fff", letterSpacing: "-0.04em", cursor: "pointer", fontFamily: "var(--font-display)" }}
          onClick={() => router.push("/dashboard")}
        >
          SLAM PICK
        </h1>
        <span style={{ fontSize: "11px", fontWeight: "700", color: "#0c2b28", backgroundColor: "#d4f54a", padding: "3px 8px", borderRadius: "4px", letterSpacing: "0.08em" }}>
          ADMIN
        </span>
        <div style={{ flex: 1 }} />
        <button
          onClick={() => router.push("/dashboard")}
          style={{ padding: "6px 16px", backgroundColor: "transparent", border: "1px solid #1f524b", borderRadius: "6px", color: "#d4f54a", fontSize: "13px", fontWeight: "600", cursor: "pointer", transition: "all 0.15s" }}
          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "#d4f54a"; e.currentTarget.style.color = "#0c2b28"; e.currentTarget.style.borderColor = "#d4f54a"; }}
          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "transparent"; e.currentTarget.style.color = "#d4f54a"; e.currentTarget.style.borderColor = "#1f524b"; }}
        >
          대시보드
        </button>
        <button
          onClick={handleLogout}
          style={{ background: "none", border: "none", color: "#8a9b97", cursor: "pointer", display: "flex", alignItems: "center", gap: "5px", fontSize: "13px" }}
        >
          <LogOut size={14} /><span>Log Out</span>
        </button>
      </nav>

      <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "32px 28px" }}>
        {/* Header */}
        <div style={{ marginBottom: "28px" }}>
          <h2 style={{ fontSize: "clamp(24px, 3vw, 36px)", fontWeight: "900", color: "#0c2b28", letterSpacing: "-0.04em", marginBottom: "6px", fontFamily: "var(--font-display)" }}>
            ADMIN PANEL
          </h2>
          <p style={{ fontSize: "14px", color: "#8a9b97" }}>신청 승인 · 반려 · 결제 확인 · 캠페인 관리</p>
        </div>

        {loading ? (
          <div style={{ textAlign: "center", padding: "80px 0", color: "#8a9b97", fontSize: "14px" }}>불러오는 중...</div>
        ) : (<>

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px", marginBottom: "28px" }}>
          <StatCard icon={<BarChart2 size={18} />} label="전체 신청" value={apps.length} color="#0c2b28" />
          <StatCard icon={<Clock size={18} color="#b45309" />} label="신청 대기" value={counts.pending} color="#b45309" alert={counts.pending > 0} />
          <StatCard icon={<Clock size={18} color="#5a6b68" />} label="입금 확인 중" value={counts.payment_confirming} color="#5a6b68" alert={counts.payment_confirming > 0} />
          <StatCard icon={<CheckCircle size={18} color="#3d6b28" />} label="진행 중" value={counts.active} color="#3d6b28" />
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", gap: "0", marginBottom: "20px", backgroundColor: "#fff", border: "1px solid #d5e0dd", borderRadius: "8px", overflow: "hidden", width: "fit-content" }}>
          {(["applications", "campaigns"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                padding: "10px 24px",
                border: "none",
                backgroundColor: activeTab === tab ? "#d4f54a" : "transparent",
                color: activeTab === tab ? "#0c2b28" : "#5a6b68",
                fontSize: "13px",
                fontWeight: activeTab === tab ? "700" : "400",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                transition: "all 0.15s",
              }}
            >
              {tab === "applications" ? <><Users size={14} /> 신청 관리</> : <><Layers size={14} /> 캠페인 관리</>}
            </button>
          ))}
        </div>

        {/* ── 신청 관리 ── */}
        {activeTab === "applications" && (
          <div>
            {/* Filter tabs */}
            <div style={{ backgroundColor: "#fff", border: "1px solid #d5e0dd", borderRadius: "8px", padding: "10px 14px", marginBottom: "16px", display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
              {FILTER_TABS.map(({ key, label }) => {
                const count = counts[key];
                const isActive = appFilter === key;
                const isAlert = (key === "pending" || key === "payment_waiting" || key === "payment_confirming") && count > 0;
                return (
                  <button
                    key={key}
                    onClick={() => setAppFilter(key)}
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
                      <span style={{ backgroundColor: isActive ? "rgba(12,43,40,0.12)" : isAlert ? "#b45309" : "#eef2f1", color: isActive ? "#0c2b28" : isAlert ? "#fff" : "#8a9b97", borderRadius: "10px", padding: "1px 6px", fontSize: "11px", fontWeight: "700" }}>
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
              <span style={{ marginLeft: "auto", fontSize: "12px", color: "#8a9b97" }}>{filteredApps.length}건</span>
            </div>

            {/* Application rows */}
            {filteredApps.length === 0 ? (
              <div style={{ padding: "60px", textAlign: "center", color: "#8a9b97", border: "1px dashed #d5e0dd", borderRadius: "8px", backgroundColor: "#f7faf9" }}>
                <p style={{ fontSize: "14px" }}>해당 신청이 없습니다</p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {filteredApps.map((app) => {
                  const meta = STATUS_META[app.status];
                  const isApproving = actionLoading === app.id + "_approve";
                  const isRejecting = actionLoading === app.id + "_reject";
                  const isConfirming = actionLoading === app.id + "_confirm";

                  return (
                    <div
                      key={app.id}
                      style={{ backgroundColor: "#fff", border: "1px solid #d5e0dd", borderRadius: "8px", overflow: "hidden" }}
                    >
                      <div style={{ padding: "14px 18px", display: "flex", alignItems: "center", gap: "14px" }}>
                        {/* Thumbnail */}
                        <div style={{ width: "52px", height: "52px", borderRadius: "8px", overflow: "hidden", flexShrink: 0, backgroundColor: "#eef2f1", position: "relative" }}>
                          {app.influencerThumbnail && (
                            <Image src={app.influencerThumbnail} alt={app.influencerName} fill style={{ objectFit: "cover" }} />
                          )}
                        </div>

                        {/* Campaign + Influencer */}
                        <div style={{ flex: "1 1 200px", minWidth: 0 }}>
                          <p style={{ fontSize: "13px", fontWeight: "700", color: "#0c2b28", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {app.campaignTitle}
                          </p>
                          <p style={{ fontSize: "11px", color: "#8a9b97", marginTop: "2px" }}>
                            {app.influencerName} · {PLATFORM_LABEL[app.influencerPlatform] ?? app.influencerPlatform} · 슬롯 #{app.slotNumber}
                          </p>
                        </div>

                        {/* Brand */}
                        <div style={{ flex: "1 1 160px", minWidth: 0 }}>
                          <p style={{ fontSize: "13px", fontWeight: "600", color: "#143d38" }}>{app.brandName}</p>
                          <p style={{ fontSize: "11px", color: "#8a9b97" }}>{app.companyName}</p>
                          <p style={{ fontSize: "11px", color: "#8a9b97", marginTop: "1px" }}>{app.productName}</p>
                        </div>

                        {/* Cost + Date */}
                        <div style={{ flexShrink: 0, textAlign: "right" }}>
                          <p style={{ fontSize: "14px", fontWeight: "800", color: "#0c2b28" }}>
                            {(app.perSlotCost / 10000).toLocaleString("ko-KR")}만원
                          </p>
                          <p style={{ fontSize: "11px", color: "#8a9b97", marginTop: "2px" }}>{app.appliedAt}</p>
                        </div>

                        {/* Status */}
                        <div style={{ flexShrink: 0, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "4px" }}>
                          <span style={{ fontSize: "11px", fontWeight: "600", padding: "3px 10px", backgroundColor: meta.bg, border: `1px solid ${meta.border}`, borderRadius: "6px", color: meta.color }}>
                            {meta.label}
                          </span>
                          {app.invoiceNumber && (
                            <button
                              onClick={() => setInvoiceTarget(app)}
                              style={{ fontSize: "10px", color: "#1f524b", background: "none", border: "none", cursor: "pointer", padding: 0, textDecoration: "underline", display: "flex", alignItems: "center", gap: "3px" }}
                            >
                              <FileDown size={10} /> {app.invoiceNumber}
                            </button>
                          )}
                        </div>

                        {/* 상세 토글 */}
                        <button
                          onClick={() => setExpandedAppId(expandedAppId === app.id ? null : app.id)}
                          style={{ flexShrink: 0, background: "none", border: "1px solid #d5e0dd", borderRadius: "7px", padding: "6px 10px", cursor: "pointer", color: "#8a9b97", display: "flex", alignItems: "center", gap: "3px", fontSize: "11px", transition: "all 0.15s" }}
                          onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#8a9b97"; e.currentTarget.style.color = "#143d38"; }}
                          onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#d5e0dd"; e.currentTarget.style.color = "#8a9b97"; }}
                        >
                          {expandedAppId === app.id ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                          상세
                        </button>

                        {/* Actions */}
                        <div style={{ flexShrink: 0, display: "flex", gap: "6px" }}>
                          {app.status === "pending" && (
                            <>
                              <ActionButton
                                label={isApproving ? "처리 중..." : "승인"}
                                onClick={() => handleApprove(app)}
                                disabled={!!actionLoading}
                                variant="approve"
                              />
                              <ActionButton
                                label={isRejecting ? "처리 중..." : "반려"}
                                onClick={() => handleReject(app)}
                                disabled={!!actionLoading}
                                variant="reject"
                              />
                            </>
                          )}
                          {app.status === "payment_confirming" && (
                            <ActionButton
                              label={isConfirming ? "처리 중..." : "입금 확인"}
                              onClick={() => handleConfirmPayment(app)}
                              disabled={!!actionLoading}
                              variant="confirm"
                            />
                          )}
                          {app.status === "active" && (
                            <ActionButton
                              label={actionLoading === app.id + "_complete" ? "처리 중..." : "완료 처리"}
                              onClick={() => handleComplete(app)}
                              disabled={!!actionLoading}
                              variant="complete"
                            />
                          )}
                        </div>
                      </div>

                      {/* 상세 패널 */}
                      {expandedAppId === app.id && (
                        <div style={{ borderTop: "1px solid #eef2f1", backgroundColor: "#f7faf9", padding: "16px 18px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                          <DetailRow label="회사명" value={app.companyName} />
                          <DetailRow label="브랜드명" value={app.brandName} />
                          <DetailRow label="담당자" value={app.contactName} />
                          <DetailRow label="연락처" value={app.contactPhone} />
                          <div>
                            <p style={{ fontSize: "10px", color: "#8a9b97", fontWeight: "600", marginBottom: "2px" }}>이메일</p>
                            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                              <a href={`mailto:${app.contactEmail}`} style={{ fontSize: "12px", color: "#1f524b", textDecoration: "none" }}>
                                {app.contactEmail}
                              </a>
                              <button
                                onClick={() => handleCopyEmail(app.contactEmail)}
                                title="이메일 복사"
                                style={{ background: "none", border: "none", cursor: "pointer", padding: "2px", color: copiedEmail === app.contactEmail ? "#3d6b28" : "#8a9b97", display: "flex", alignItems: "center", transition: "color 0.15s" }}
                              >
                                {copiedEmail === app.contactEmail ? <Check size={12} /> : <Copy size={12} />}
                              </button>
                            </div>
                          </div>
                          <DetailRow label="제품명" value={app.productName} />
                          {app.productUrl && (
                            <div style={{ gridColumn: "1 / -1" }}>
                              <p style={{ fontSize: "10px", color: "#8a9b97", fontWeight: "600", marginBottom: "3px" }}>제품 URL</p>
                              <a href={app.productUrl} target="_blank" rel="noreferrer" style={{ fontSize: "12px", color: "#1f524b", display: "flex", alignItems: "center", gap: "4px", textDecoration: "none" }}>
                                {app.productUrl} <ExternalLink size={11} />
                              </a>
                            </div>
                          )}
                          {app.productDescription && (
                            <div style={{ gridColumn: "1 / -1" }}>
                              <DetailRow label="제품 설명" value={app.productDescription} />
                            </div>
                          )}
                          {app.exposurePoint && (
                            <div style={{ gridColumn: "1 / -1" }}>
                              <DetailRow label="노출 포인트" value={app.exposurePoint} />
                            </div>
                          )}
                          {app.referenceVideoUrl && (
                            <div style={{ gridColumn: "1 / -1" }}>
                              <p style={{ fontSize: "10px", color: "#8a9b97", fontWeight: "600", marginBottom: "3px" }}>참고 영상 URL</p>
                              <a href={app.referenceVideoUrl} target="_blank" rel="noreferrer" style={{ fontSize: "12px", color: "#1f524b", display: "flex", alignItems: "center", gap: "4px", textDecoration: "none" }}>
                                {app.referenceVideoUrl} <ExternalLink size={11} />
                              </a>
                            </div>
                          )}
                          {app.precautions && (
                            <div style={{ gridColumn: "1 / -1" }}>
                              <DetailRow label="유의사항" value={app.precautions} />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── 캠페인 관리 ── */}
        {activeTab === "campaigns" && (
          <div>
            {/* 새 캠페인 버튼 */}
            <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "14px" }}>
              <button
                onClick={() => setCampaignModal({ open: true, mode: "create" })}
                style={{ display: "flex", alignItems: "center", gap: "6px", padding: "9px 18px", backgroundColor: "#d4f54a", border: "none", borderRadius: "6px", color: "#0c2b28", fontSize: "13px", fontWeight: "700", cursor: "pointer" }}
              >
                <Plus size={14} /> 새 캠페인 등록
              </button>
            </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {campaigns.map((camp) => {
              const availableCount = camp.slots.filter((s) => s.status === "available").length;
              const reservedCount = camp.slots.filter((s) => s.status === "reserved").length;
              const filledCount = camp.slots.filter((s) => s.status === "filled").length;

              return (
                <div
                  key={camp.id}
                  style={{ backgroundColor: "#fff", border: "1px solid #d5e0dd", borderRadius: "8px", padding: "14px 18px", display: "flex", alignItems: "center", gap: "14px" }}
                >
                  {/* Thumbnail */}
                  <div style={{ width: "56px", height: "56px", borderRadius: "8px", overflow: "hidden", flexShrink: 0, backgroundColor: "#eef2f1", position: "relative" }}>
                    {camp.influencerThumbnail && (
                      <Image src={camp.influencerThumbnail} alt={camp.influencerName} fill style={{ objectFit: "cover" }} />
                    )}
                  </div>

                  {/* Campaign info */}
                  <div style={{ flex: "1 1 220px", minWidth: 0 }}>
                    <p style={{ fontSize: "13px", fontWeight: "700", color: "#0c2b28", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {camp.contentTitle}
                    </p>
                    <p style={{ fontSize: "11px", color: "#8a9b97", marginTop: "2px" }}>
                      {camp.influencerName} · {PLATFORM_LABEL[camp.influencerPlatform] ?? camp.influencerPlatform}
                    </p>
                    <p style={{ fontSize: "11px", color: "#8a9b97", marginTop: "1px" }}>
                      촬영 {camp.shootingDate} · 게시 {camp.publishDate}
                    </p>
                  </div>

                  {/* Slot status */}
                  <div style={{ flex: "1 1 240px" }}>
                    <div style={{ display: "flex", gap: "4px", marginBottom: "8px", flexWrap: "wrap" }}>
                      {camp.slots.map((slot) => (
                        <div
                          key={slot.number}
                          title={`슬롯 #${slot.number} 편집`}
                          onClick={() => setSlotEditTarget({ campaignId: camp.id, campaignTitle: camp.contentTitle, slot })}
                          style={{
                            width: "28px", height: "28px", borderRadius: "6px",
                            backgroundColor:
                              slot.status === "available" ? "#f3f9e8" :
                              slot.status === "reserved" ? "#f7faf0" : "#eef2f1",
                            border: `1.5px solid ${
                              slot.status === "available" ? "#c5e88a" :
                              slot.status === "reserved" ? "#e8e0a8" : "#d5e0dd"
                            }`,
                            display: "flex", alignItems: "center", justifyContent: "center",
                            fontSize: "10px", fontWeight: "700",
                            color: slot.status === "available" ? "#3d6b28" : slot.status === "reserved" ? "#b45309" : "#8a9b97",
                            cursor: "pointer",
                            transition: "transform 0.1s, box-shadow 0.1s",
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.transform = "scale(1.1)"; e.currentTarget.style.borderColor = "#0c2b28"; }}
                          onMouseLeave={(e) => { e.currentTarget.style.transform = "scale(1)"; e.currentTarget.style.borderColor = slot.status === "available" ? "#c5e88a" : slot.status === "reserved" ? "#e8e0a8" : "#d5e0dd"; }}
                        >
                          {slot.number}
                        </div>
                      ))}
                    </div>
                    {/* 브랜드별 슬롯 현황 */}
                    <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                      {camp.slots.filter((s) => s.brandName).map((slot) => (
                        <div key={slot.number} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          <span style={{
                            fontSize: "10px", fontWeight: "700", minWidth: "18px", textAlign: "center",
                            color: slot.status === "reserved" ? "#b45309" : "#8a9b97",
                          }}>
                            #{slot.number}
                          </span>
                          <span style={{
                            fontSize: "11px", color: "#143d38",
                            backgroundColor: slot.status === "reserved" ? "#f7faf0" : "#eef2f1",
                            padding: "1px 7px", borderRadius: "4px",
                          }}>
                            {slot.brandName}
                          </span>
                          <span style={{ fontSize: "10px", color: slot.status === "reserved" ? "#b45309" : "#8a9b97" }}>
                            {slot.status === "reserved" ? "예약" : "확정"}
                          </span>
                        </div>
                      ))}
                      {camp.slots.filter((s) => s.brandName).length === 0 && (
                        <p style={{ fontSize: "11px", color: "#d5e0dd" }}>신청 없음</p>
                      )}
                    </div>
                  </div>

                  {/* Per slot cost */}
                  <div style={{ flexShrink: 0, textAlign: "right" }}>
                    <p style={{ fontSize: "13px", fontWeight: "700", color: "#0c2b28" }}>{(camp.perSlotCost / 10000).toLocaleString("ko-KR")}만원</p>
                    <p style={{ fontSize: "11px", color: "#8a9b97" }}>슬롯당</p>
                  </div>

                  {/* Status toggle + Edit */}
                  <div style={{ flexShrink: 0, display: "flex", gap: "6px", alignItems: "center" }}>
                    <button
                      onClick={() => handleToggleCampaignStatus(camp)}
                      style={{
                        padding: "6px 14px",
                        border: "1px solid",
                        borderRadius: "8px",
                        fontSize: "12px",
                        fontWeight: "600",
                        cursor: "pointer",
                        transition: "all 0.15s",
                        borderColor: camp.status === "open" ? "#c5e88a" : "#f0c4b8",
                        backgroundColor: camp.status === "open" ? "#f3f9e8" : "#fdf4f2",
                        color: camp.status === "open" ? "#3d6b28" : "#e85a3c",
                      }}
                    >
                      {camp.status === "open" ? "모집 중" : "마감 임박"}
                    </button>
                    <button
                      onClick={() => setCampaignModal({
                        open: true,
                        mode: "edit",
                        target: {
                          id: camp.id,
                          influencerId: camp.influencerId,
                          influencerName: camp.influencerName,
                          contentTitle: camp.contentTitle,
                          contentType: camp.contentType,
                          recruitDeadline: camp.recruitDeadline,
                          shootingDate: camp.shootingDate,
                          publishDate: camp.publishDate,
                          totalSlots: camp.totalSlots,
                          perSlotCost: camp.perSlotCost,
                          country: camp.country,
                          thumbnailUrl: camp.thumbnailUrl,
                          status: camp.status,
                          contentGuide: camp.contentGuide.length > 0 ? camp.contentGuide : [""],
                          restrictions: camp.restrictions.length > 0 ? camp.restrictions : [""],
                        },
                      })}
                      style={{ display: "flex", alignItems: "center", gap: "4px", padding: "6px 12px", backgroundColor: "#fff", border: "1px solid #d5e0dd", borderRadius: "8px", color: "#5a6b68", fontSize: "12px", cursor: "pointer" }}
                    >
                      <Pencil size={11} /> 수정
                    </button>
                    <button
                      onClick={() => handleDeleteCampaign(camp)}
                      style={{ display: "flex", alignItems: "center", gap: "4px", padding: "6px 12px", backgroundColor: "#fff", border: "1px solid #f0c4b8", borderRadius: "6px", color: "#e85a3c", fontSize: "12px", cursor: "pointer", transition: "all 0.15s" }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "#fdf4f2"; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "#fff"; }}
                    >
                      <Trash2 size={11} /> 삭제
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          </div>
        )}

        </>)}
      </div>

      {/* Invoice Modal (admin view) */}
      {invoiceTarget && (
        <InvoiceModal
          application={{
            id: invoiceTarget.id,
            campaignId: invoiceTarget.campaignId,
            slotId: invoiceTarget.slotNumber,
            status: invoiceTarget.status,
            appliedAt: invoiceTarget.appliedAt,
            companyName: invoiceTarget.companyName,
            brandName: invoiceTarget.brandName,
            productName: invoiceTarget.productName,
            invoiceNumber: invoiceTarget.invoiceNumber,
            invoiceIssuedAt: invoiceTarget.invoiceIssuedAt,
            paymentDueDate: invoiceTarget.paymentDueDate,
            expectedPaymentDate: invoiceTarget.expectedPaymentDate,
          }}
          campaign={{
            id: invoiceTarget.campaignId,
            contentTitle: invoiceTarget.campaignTitle,
            perSlotCost: invoiceTarget.perSlotCost,
            influencer: {
              name: invoiceTarget.influencerName,
              handle: "",
              platform: invoiceTarget.influencerPlatform as "youtube" | "instagram" | "tiktok" | "xiaohongshu",
              followers: "",
              category: "",
              thumbnailUrl: invoiceTarget.influencerThumbnail,
              profileUrl: "",
            },
            contentType: "", recruitDeadline: "", shootingDate: "", publishDate: "",
            totalSlots: 0, slots: [], totalCost: 0, contentGuide: [], restrictions: [],
            status: "open", country: "us",
          }}
          onClose={() => setInvoiceTarget(null)}
        />
      )}

      {/* Campaign Form Modal */}
      {campaignModal.open && (
        <CampaignFormModal
          mode={campaignModal.mode}
          existing={campaignModal.target}
          onClose={() => setCampaignModal({ open: false, mode: "create" })}
          onSaved={loadData}
        />
      )}

      {/* Slot Edit Modal */}
      {slotEditTarget && (
        <SlotEditModal
          campaignTitle={slotEditTarget.campaignTitle}
          slot={slotEditTarget.slot}
          onClose={() => setSlotEditTarget(null)}
          onSave={(newStatus, newBrandName) =>
            handleSaveSlot(slotEditTarget.campaignId, slotEditTarget.slot.number, newStatus, newBrandName)
          }
        />
      )}
    </div>
  );
}

function StatCard({ icon, label, value, color, alert }: { icon: React.ReactNode; label: string; value: number; color: string; alert?: boolean }) {
  return (
    <div style={{
      backgroundColor: alert ? "#f7faf0" : "#f7faf9",
      border: `1px solid ${alert ? "#e8e0a8" : "#d5e0dd"}`,
      borderRadius: "8px",
      padding: "16px 20px",
      display: "flex",
      alignItems: "center",
      gap: "12px",
    }}>
      <div style={{ color }}>{icon}</div>
      <div>
        <p style={{ fontSize: "22px", fontWeight: "900", color, letterSpacing: "-0.04em" }}>{value}</p>
        <p style={{ fontSize: "11px", color: "#8a9b97", marginTop: "1px" }}>{label}</p>
      </div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div>
      <p style={{ fontSize: "10px", color: "#8a9b97", fontWeight: "600", marginBottom: "2px" }}>{label}</p>
      <p style={{ fontSize: "12px", color: "#143d38", lineHeight: "1.5" }}>{value}</p>
    </div>
  );
}

function SlotEditModal({ campaignTitle, slot, onClose, onSave }: {
  campaignTitle: string;
  slot: { number: number; status: string; brandName?: string };
  onClose: () => void;
  onSave: (status: string, brandName: string) => Promise<void>;
}) {
  const [status, setStatus] = useState(slot.status);
  const [brandName, setBrandName] = useState(slot.brandName ?? "");
  const [saving, setSaving] = useState(false);

  const STATUS_OPTIONS = [
    { value: "available", label: "빈 슬롯 (available)", color: "#3d6b28", bg: "#f3f9e8", border: "#c5e88a" },
    { value: "reserved",  label: "예약 중 (reserved)",  color: "#b45309", bg: "#f7faf0", border: "#e8e0a8" },
    { value: "filled",    label: "확정 (filled)",        color: "#5a6b68", bg: "#eef2f1", border: "#d5e0dd" },
  ];

  const handleSubmit = async () => {
    setSaving(true);
    await onSave(status, brandName);
    setSaving(false);
  };

  return (
    <div
      style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.5)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center" }}
      onClick={onClose}
    >
      <div
        style={{ backgroundColor: "#fff", borderRadius: "8px", padding: "28px", width: "380px", border: "1px solid #d5e0dd" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ marginBottom: "20px" }}>
          <p style={{ fontSize: "11px", color: "#8a9b97", marginBottom: "4px" }}>{campaignTitle}</p>
          <h3 style={{ fontSize: "18px", fontWeight: "900", color: "#0c2b28", letterSpacing: "-0.03em" }}>
            슬롯 #{slot.number} 관리
          </h3>
        </div>

        {/* Status select */}
        <div style={{ marginBottom: "16px" }}>
          <p style={{ fontSize: "11px", fontWeight: "600", color: "#5a6b68", marginBottom: "8px" }}>슬롯 상태</p>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {STATUS_OPTIONS.map((opt) => (
              <label
                key={opt.value}
                style={{
                  display: "flex", alignItems: "center", gap: "10px",
                  padding: "10px 14px", borderRadius: "8px", cursor: "pointer",
                  border: `1.5px solid ${status === opt.value ? opt.border : "#d5e0dd"}`,
                  backgroundColor: status === opt.value ? opt.bg : "#fff",
                  transition: "all 0.15s",
                }}
              >
                <input
                  type="radio"
                  name="slotStatus"
                  value={opt.value}
                  checked={status === opt.value}
                  onChange={() => setStatus(opt.value)}
                  style={{ accentColor: opt.color }}
                />
                <span style={{ fontSize: "13px", fontWeight: status === opt.value ? "700" : "400", color: status === opt.value ? opt.color : "#143d38" }}>
                  {opt.label}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Brand name input */}
        {status !== "available" && (
          <div style={{ marginBottom: "20px" }}>
            <p style={{ fontSize: "11px", fontWeight: "600", color: "#5a6b68", marginBottom: "6px" }}>브랜드명</p>
            <input
              type="text"
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              placeholder="브랜드명 입력"
              style={{
                width: "100%", boxSizing: "border-box",
                padding: "10px 12px", border: "1px solid #d5e0dd",
                borderRadius: "8px", fontSize: "13px", color: "#0c2b28",
                outline: "none", fontFamily: "inherit", transition: "border-color 0.15s",
              }}
              onFocus={(e) => (e.currentTarget.style.borderColor = "#8a9b97")}
              onBlur={(e) => (e.currentTarget.style.borderColor = "#d5e0dd")}
            />
          </div>
        )}

        {/* Buttons */}
        <div style={{ display: "flex", gap: "8px" }}>
          <button
            onClick={onClose}
            style={{ flex: 1, padding: "10px", backgroundColor: "#fff", border: "1px solid #d5e0dd", borderRadius: "8px", color: "#5a6b68", fontSize: "13px", cursor: "pointer" }}
          >
            취소
          </button>
          <button
            onClick={handleSubmit}
            disabled={saving}
            style={{ flex: 2, padding: "10px", backgroundColor: saving ? "#d5e0dd" : "#d4f54a", border: "none", borderRadius: "6px", color: saving ? "#8a9b97" : "#0c2b28", fontSize: "13px", fontWeight: "700", cursor: saving ? "default" : "pointer" }}
          >
            {saving ? "저장 중..." : "저장"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ActionButton({ label, onClick, disabled, variant }: {
  label: string;
  onClick: () => void;
  disabled: boolean;
  variant: "approve" | "reject" | "confirm" | "complete";
}) {
  const styles = {
    approve:  { bg: "#d4f54a",  border: "#d4f54a",  color: "#0c2b28",  hoverBg: "#b8db2e" },
    reject:   { bg: "#fff",     border: "#f0c4b8",  color: "#e85a3c",  hoverBg: "#fdf4f2" },
    confirm:  { bg: "#0c2b28",  border: "#0c2b28",  color: "#d4f54a",  hoverBg: "#143d38" },
    complete: { bg: "#fff",     border: "#d5e0dd",  color: "#5a6b68",  hoverBg: "#eef2f1" },
  }[variant];

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        padding: "6px 14px",
        backgroundColor: disabled ? "#eef2f1" : styles.bg,
        border: `1px solid ${disabled ? "#d5e0dd" : styles.border}`,
        borderRadius: "7px",
        color: disabled ? "#8a9b97" : styles.color,
        fontSize: "12px",
        fontWeight: "600",
        cursor: disabled ? "default" : "pointer",
        transition: "all 0.15s",
        whiteSpace: "nowrap",
      }}
      onMouseEnter={(e) => { if (!disabled) e.currentTarget.style.backgroundColor = styles.hoverBg; }}
      onMouseLeave={(e) => { if (!disabled) e.currentTarget.style.backgroundColor = styles.bg; }}
    >
      {label}
    </button>
  );
}
