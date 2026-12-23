export const upiId = "mugdharoy2291@oksbi";
export const payerPattern = String.raw`[a-zA-Z0-9][a-zA-Z0-9._\-]*@[a-zA-Z0-9][a-zA-Z0-9.\-]*`;
export const payee = "Mugdha Roy";
export const draft = "UPI checkout in progress";
export const validPayer = (value: string) => value.length <= 100 &&
  new RegExp(`^${payerPattern}$`).test(value) && value.toLowerCase() !== upiId;
export const validUtr = (value: string) => /^[0-9]{12}$/.test(value) && !/^(.)\1+$/.test(value);
export const reported = "UPI reference • ";

export function paymentUri(total: number, reference: string) {
  const params = new URLSearchParams({
    pa: upiId, pn: payee, am: total.toFixed(2), cu: "INR", tn: reference,
  });
  return "upi://pay?" + params.toString().replaceAll("+", "%20");
}

export const policyVersion = "2026-12-20";
export const advancePerGuest = 2000;
export const balanceDeadline = "2026-12-27T18:30:00.000Z";
export function dueNow(b: { total: number; qty: number; payment_plan?: string | null; advance_verified_at?: string | null }) {
  const advance = b.qty * advancePerGuest;
  return b.payment_plan !== "deposit" ? b.total : b.advance_verified_at ? b.total - advance : advance;
}
