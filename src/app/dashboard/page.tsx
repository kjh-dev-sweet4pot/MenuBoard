"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase";
import SlotModal from "@/components/SlotModal";
import TimelineView from "@/components/TimelineView";
import { fetchCampaigns } from "@/lib/db";
import { DEMO_BRAND_PROFILE, isDemoMode } from "@/lib/demo";
import { Campaign, BrandApplication } from "@/lib/types";

type FilterPlatform = "all" | "youtube" | "instagram" | "tiktok" | "xiaohongshu";
type FilterCountry = "all" | "us" | "jp" | "cn";
type FilterMonth = "all" | "2026-06" | "2026-07" | "2026-08" | "2026-09" | "2026-10" | "2026-11" | "2026-12";

export default function Dashboard() {
  const router = useRouter();
  const demo = isDemoMode();
  const supabase = createClient();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [dbLoading, setDbLoading] = useState(true);
  const [dbError, setDbError] = useState<string>("");
  const [userPrefill, setUserPrefill] = useState<{
    companyName?: string;
    brandName?: string;
    contactName?: string;
    contactEmail?: string;
    contactPhone?: string;
  }>({});

  useEffect(() => {
    fetchCampaigns().then((data) => {
      setCampaigns(data);
      setDbLoading(false);
    }).catch((e) => {
      setDbError(String(e));
      setDbLoading(false);
    });

    if (isDemoMode()) {
      setUserPrefill({
        companyName: DEMO_BRAND_PROFILE.companyName,
        brandName: DEMO_BRAND_PROFILE.brandName,
        contactName: DEMO_BRAND_PROFILE.contactName,
        contactEmail: DEMO_BRAND_PROFILE.email,
        contactPhone: DEMO_BRAND_PROFILE.phone,
      });
      return;
    }

    // 유저 프로필 로드 (슬롯 신청 폼 자동완성용)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    supabase.auth.getUser().then(({ data: { user } }: any) => {
      if (!user) return;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      supabase.from("users").select("company_name,brand_name,contact_name,email,phone").eq("id", user.id).single().then(({ data }: any) => {
        if (data) setUserPrefill({
          companyName: data.company_name || "",
          brandName: data.brand_name || "",
          contactName: data.contact_name || "",
          contactEmail: data.email || user.email || "",
          contactPhone: data.phone || "",
        });
      });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogout = async () => {
    if (!demo) await supabase.auth.signOut();
    router.push("/");
  };
  const [selectedSlot, setSelectedSlot] = useState<{ campaignId: string; slotId: number } | null>(null);
  const [filterPlatform, setFilterPlatform] = useState<FilterPlatform>("all");
  const [filterCountry, setFilterCountry] = useState<FilterCountry>("all");
  const [filterMonth, setFilterMonth] = useState<FilterMonth>("all");

  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((c) => {
      if (filterPlatform !== "all" && c.influencer.platform !== filterPlatform) return false;
      if (filterCountry !== "all" && c.country !== filterCountry) return false;
      if (filterMonth !== "all" && !c.shootingDate.startsWith(filterMonth)) return false;
      return true;
    });
  }, [campaigns, filterPlatform, filterCountry, filterMonth]);

  const selectedCampaign = selectedSlot
    ? campaigns.find((c) => c.id === selectedSlot.campaignId)
    : null;

  const handleApplication = async (application: BrandApplication): Promise<{ ok: boolean; error?: string }> => {
    const targetSlotIds = application.slotIds ?? [application.slotId];

    if (demo) {
      setCampaigns((prev) =>
        prev.map((c) =>
          c.id !== application.campaignId ? c : {
            ...c,
            slots: c.slots.map((s) =>
              targetSlotIds.includes(s.id)
                ? { ...s, status: "reserved" as const, brandName: application.brandName }
                : s
            ),
          }
        )
      );
      return { ok: true };
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { ok: false, error: "로그인이 필요합니다." };

    // 로그인한 유저의 public.users row 보장 (없으면 생성)
    await supabase.from("users").upsert(
      { id: user.id, email: user.email ?? "" },
      { onConflict: "id" }
    );

    for (const slotNumber of targetSlotIds) {
      const { data: slotRow, error: slotErr } = await supabase
        .from("slots")
        .select("id")
        .eq("campaign_id", application.campaignId)
        .eq("slot_number", slotNumber)
        .single();

      if (slotErr || !slotRow) {
        return { ok: false, error: `슬롯 #${slotNumber}을 찾을 수 없습니다.` };
      }

      const { error: appErr } = await supabase.from("applications").insert({
        campaign_id: application.campaignId,
        slot_id: slotRow.id,
        user_id: user.id,
        company_name: application.companyName,
        brand_name: application.brandName,
        product_name: application.productName,
        product_url: application.productUrl || null,
        product_description: application.productDescription || null,
        exposure_point: application.exposurePoint || null,
        reference_video_url: application.referenceVideoUrl || null,
        precautions: application.precautions || null,
        contact_name: application.contactName,
        contact_email: application.contactEmail,
        contact_phone: application.contactPhone,
      });

      if (appErr) {
        return { ok: false, error: "신청 저장에 실패했습니다: " + appErr.message };
      }

      const { error: slotUpdateErr } = await supabase
        .from("slots")
        .update({ status: "reserved", brand_name: application.brandName })
        .eq("id", slotRow.id);

      if (slotUpdateErr) {
        return { ok: false, error: "슬롯 상태 업데이트 실패: " + slotUpdateErr.message };
      }
    }

    // 로컬 상태 갱신 (DB 성공 후에만)
    setCampaigns((prev) =>
      prev.map((c) =>
        c.id !== application.campaignId ? c : {
          ...c,
          slots: c.slots.map((s) =>
            targetSlotIds.includes(s.id)
              ? { ...s, status: "reserved" as const, brandName: application.brandName }
              : s
          ),
        }
      )
    );

    return { ok: true };
  };

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#eef2f1", color: "#0c2b28" }}>
      {/* Top Nav */}
      <nav
        style={{
          position: "sticky",
          top: 0,
          backgroundColor: "#fff",
          borderBottom: "1px solid #d5e0dd",
          zIndex: 100,
          padding: "0 28px",
          display: "flex",
          alignItems: "center",
          height: "60px",
          gap: "24px",
        }}
      >
        <h1
          style={{
            fontSize: "20px",
            fontWeight: "900",
            color: "#0c2b28",
            letterSpacing: "-0.04em",
            cursor: "pointer",
            fontFamily: "var(--font-display)",
          }}
          onClick={() => router.push("/")}
        >
          SLAM PICK
        </h1>

        <div style={{ flex: 1 }} />

        <button
          onClick={() => router.push("/mypage")}
          style={{
            padding: "7px 24px",
            backgroundColor: "#d4f54a",
            border: "1px solid #d4f54a",
            borderRadius: "6px",
            color: "#0c2b28",
            fontSize: "13px",
            fontWeight: "700",
            cursor: "pointer",
            transition: "all 0.15s",
            marginRight: "16px",
          }}
          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "#b8db2e"; e.currentTarget.style.borderColor = "#b8db2e"; }}
          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "#d4f54a"; e.currentTarget.style.borderColor = "#d4f54a"; }}
        >
          My Dashboard
        </button>

        <button
          onClick={handleLogout}
          style={{
            background: "none",
            border: "none",
            color: "#8a9b97",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "5px",
            fontSize: "13px",
          }}
        >
          <LogOut size={14} />
          <span>Log Out</span>
        </button>
      </nav>

      {/* Main content */}
      <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "32px 28px" }}>
        {dbLoading && (
          <div style={{ textAlign: "center", padding: "80px 0", color: "#8a9b97", fontSize: "14px" }}>
            캠페인 불러오는 중...
          </div>
        )}
        {dbError && (
          <div style={{ textAlign: "center", padding: "20px", color: "#e85a3c", fontSize: "13px", backgroundColor: "#fdf4f2", border: "1px solid #f0c4b8", borderRadius: "8px", marginBottom: "16px" }}>
            오류: {dbError}
          </div>
        )}
        {!dbLoading && !dbError && campaigns.length === 0 && (
          <div style={{ textAlign: "center", padding: "80px 0", color: "#8a9b97", fontSize: "14px" }}>
            등록된 캠페인이 없습니다
          </div>
        )}
        {!dbLoading && (<>
        {/* Page Header */}
        <div style={{ marginBottom: "32px", textAlign: "center" }}>
          <h2
            style={{
              fontSize: "clamp(28px, 4vw, 42px)",
              fontWeight: "900",
              color: "#0c2b28",
              letterSpacing: "-0.04em",
              lineHeight: 1.1,
              marginBottom: "10px",
              fontFamily: "var(--font-display)",
            }}
          >
            MEGA INFLUENCER CAMPAIGN
          </h2>
          <p style={{ fontSize: "14px", color: "#8a9b97" }}>
            빈 슬롯을 클릭하여 브랜드 탑승 신청을 시작하세요
          </p>
        </div>

        {/* Filters */}
        <div
          style={{
            marginBottom: "24px",
            backgroundColor: "#f7faf9",
            border: "1px solid #d5e0dd",
            borderRadius: "8px",
            overflow: "hidden",
          }}
        >
          {/* Row 1: Platform */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: "12px 16px",
              borderBottom: "1px solid #eef2f1",
            }}
          >
            <span
              style={{
                fontSize: "11px",
                fontWeight: "600",
                color: "#8a9b97",
                letterSpacing: "0.06em",
                minWidth: "72px",
                flexShrink: 0,
                paddingRight: "12px",
                borderRight: "1px solid #d5e0dd",
                marginRight: "4px",
              }}
            >
              PLATFORM
            </span>
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", flex: 1 }}>
              {(["all", "youtube", "instagram", "tiktok", "xiaohongshu"] as FilterPlatform[]).map((p) => (
                <FilterButton
                  key={p}
                  label={
                    p === "all" ? "ALL"
                    : p === "youtube" ? "YouTube"
                    : p === "instagram" ? "Instagram"
                    : p === "tiktok" ? "TikTok"
                    : "Xiaohongshu"
                  }
                  active={filterPlatform === p}
                  onClick={() => setFilterPlatform(p)}
                  accent={p === "xiaohongshu" ? "#ff2442" : undefined}
                />
              ))}
            </div>
          </div>

          {/* Row 3: Country */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: "12px 16px",
            }}
          >
            <span
              style={{
                fontSize: "11px",
                fontWeight: "600",
                color: "#8a9b97",
                letterSpacing: "0.06em",
                minWidth: "72px",
                flexShrink: 0,
                paddingRight: "12px",
                borderRight: "1px solid #d5e0dd",
                marginRight: "4px",
              }}
            >
              COUNTRY
            </span>
            <div style={{ display: "flex", gap: "6px", flex: 1 }}>
              {(["all", "us", "jp", "cn"] as FilterCountry[]).map((c) => (
                <FilterButton
                  key={c}
                  label={c === "all" ? "ALL" : c === "us" ? "US" : c === "jp" ? "JAPAN" : "CHINA"}
                  active={filterCountry === c}
                  onClick={() => setFilterCountry(c)}
                />
              ))}
            </div>
          </div>

          {/* Row 4: Month dropdown */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: "12px 16px",
              borderTop: "1px solid #eef2f1",
            }}
          >
            <span
              style={{
                fontSize: "11px",
                fontWeight: "600",
                color: "#8a9b97",
                letterSpacing: "0.06em",
                minWidth: "72px",
                flexShrink: 0,
                paddingRight: "12px",
                borderRight: "1px solid #d5e0dd",
                marginRight: "4px",
              }}
            >
              MONTH
            </span>
            <select
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value as FilterMonth)}
              style={{
                appearance: "none",
                backgroundColor: "#f7faf9",
                border: "1px solid #d5e0dd",
                borderRadius: "8px",
                padding: "6px 32px 6px 12px",
                fontSize: "13px",
                color: "#143d38",
                cursor: "pointer",
                outline: "none",
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%239ca3af' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`,
                backgroundRepeat: "no-repeat",
                backgroundPosition: "right 10px center",
                fontFamily: "inherit",
              }}
            >
              <option value="all">ALL</option>
              <option value="2026-06">Jun 2026</option>
              <option value="2026-07">Jul 2026</option>
              <option value="2026-08">Aug 2026</option>
              <option value="2026-09">Sep 2026</option>
              <option value="2026-10">Oct 2026</option>
              <option value="2026-11">Nov 2026</option>
              <option value="2026-12">Dec 2026</option>
            </select>
            <span style={{ fontSize: "12px", color: "#8a9b97", marginLeft: "auto" }}>
              {filteredCampaigns.length} campaigns
            </span>
          </div>
        </div>

        {/* Timeline */}
        <TimelineView
          campaigns={filteredCampaigns}
          onSlotClick={(campaignId, slotId) => setSelectedSlot({ campaignId, slotId })}
          onFilterCountry={(c) => setFilterCountry(c)}
          onFilterPlatform={(p) => setFilterPlatform(p)}
          onFilterMonth={(m) => setFilterMonth(m as typeof filterMonth)}
        />
        </>)}
      </div>

      {/* Modal */}
      {selectedSlot && selectedCampaign && (
        <SlotModal
          campaign={selectedCampaign}
          slotId={selectedSlot.slotId}
          onClose={() => setSelectedSlot(null)}
          onSubmit={handleApplication}
          prefill={userPrefill}
        />
      )}
    </div>
  );
}


function FilterButton({
  label,
  active,
  onClick,
  accent,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  accent?: string;
}) {
  const hoverColor = accent || "#0c2b28";
  const isAccentActive = active && !!accent;
  return (
    <button
      onClick={onClick}
      style={{
        padding: "5px 12px",
        backgroundColor: active ? (accent ? accent : "#d4f54a") : "transparent",
        border: `1px solid ${active ? (accent || "#d4f54a") : "#d5e0dd"}`,
        borderRadius: "6px",
        color: active ? (isAccentActive ? "#fff" : "#0c2b28") : "#5a6b68",
        fontSize: "12px",
        fontWeight: active ? "600" : "400",
        cursor: "pointer",
        transition: "all 0.15s ease",
        display: "flex",
        alignItems: "center",
        gap: "5px",
      }}
      onMouseEnter={(e) => {
        if (!active) {
          e.currentTarget.style.borderColor = hoverColor;
          e.currentTarget.style.color = hoverColor;
        }
      }}
      onMouseLeave={(e) => {
        if (!active) {
          e.currentTarget.style.borderColor = "#d5e0dd";
          e.currentTarget.style.color = "#5a6b68";
        }
      }}
    >
      {label}
    </button>
  );
}

