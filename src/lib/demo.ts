/** Demo mode: browse the full UI without a Supabase project. */
export function isDemoMode(): boolean {
  if (process.env.NEXT_PUBLIC_DEMO_MODE === "true") return true;
  if (process.env.NEXT_PUBLIC_DEMO_MODE === "false") return false;
  return (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export const DEMO_BRAND_PROFILE = {
  companyName: "(주)브랜드코리아",
  brandName: "브랜드K",
  contactName: "김담당",
  email: "demo@brandkorea.com",
  phone: "010-1234-5678",
  businessNumber: "123-45-67890",
};
