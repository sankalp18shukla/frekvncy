export const upiId = "mugdharoy2291@oksbi";
export const payee = "Mugdha Roy";
export const draft = "UPI checkout in progress";
export const reported = "UPI reference • ";

export function paymentUri(total: number, reference: string) {
  const params = new URLSearchParams({
    pa: upiId, pn: payee, am: total.toFixed(2), cu: "INR", tn: reference,
  });
  return "upi://pay?" + params.toString().replaceAll("+", "%20");
}
