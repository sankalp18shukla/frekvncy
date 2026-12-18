export const socialPlatforms = {
  Instagram: "https://www.instagram.com/",
  LinkedIn: "https://www.linkedin.com/in/",
  Facebook: "https://www.facebook.com/",
  X: "https://x.com/",
};

export function socialLink(raw: string, platform = "Instagram") {
  const username = raw.trim().replace(/^@/, "");
  if (!Object.hasOwn(socialPlatforms, platform) || !/^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,99}$/.test(username) ||
      username.includes("..") || username.endsWith(".")) return "";
  return socialPlatforms[platform as keyof typeof socialPlatforms] + username;
}

// Existing Instagram handles and new links share one profile field.
export function profileLink(raw: string) {
  const s = raw.trim();
  if (!s || s.length > 500) return "";
  if (/^@?[\w.]{1,30}$/.test(s) && !s.includes("..") && /\w/.test(s) &&
      (s.startsWith("@") || !/\.(com|org|net|in|co|io)$/i.test(s))) {
    return "https://www.instagram.com/" + s.replace(/^@/, "");
  }
  try {
    const u = new URL(s.includes("://") ? s : "https://" + s);
    if (!/^https?:$/.test(u.protocol) || !/^[\w.-]+\.[a-z]{2,}$/i.test(u.hostname) ||
        u.username || u.password || u.port || !/\w/.test(u.pathname)) return "";
    u.protocol = "https:";
    return u.href;
  } catch { return ""; }
}

export function whatsappNumber(raw: string) {
  const digits = raw.replace(/[\s()-]/g, "").replace(/^\+/, "");
  if (!/^[1-9]\d{9,14}$/.test(digits)) return "";
  return digits.length === 10 ? "91" + digits : digits;
}

export function mealLabel(meals: string | null) {
  if (!meals) return "Not recorded";
  const list = meals.split(",");
  const veg = list.filter(m => m === "veg").length;
  return [veg && veg + " veg", list.length > veg && (list.length - veg) + " non-veg"].filter(Boolean).join(" · ");
}
