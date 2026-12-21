// Read on the server. The full site stays closed until explicitly enabled.
export const roadOnly = process.env.FULL_SITE_ENABLED !== "true";
export const sleighSlug = "sleigh-the-frequency";
export const roadSlug = "one-for-the-road";
export const roadPath = "/events/" + roadSlug;
export const holdingPath = "/under-construction";
export const previewOnly = !!process.env.VERCEL && !process.env.SUPABASE_DB_URL &&
  (!process.env.DATABASE_URL || process.env.DATABASE_URL.startsWith("file:"));
