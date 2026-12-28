/** UPI helpers shared by the payment page and admin preview tooling. */

export function paiseToUpiAmount(paise: number): string {
  return (paise / 100).toFixed(2);
}

export interface UpiPaymentParams {
  upiId: string;
  payeeName: string;
  amountPaise: number;
  note: string;
}

function buildQuery(params: UpiPaymentParams): string {
  const amount = paiseToUpiAmount(params.amountPaise);
  const note = params.note.replace(/[^A-Za-z0-9 _.-]/g, "").slice(0, 45);
  return [
    `pa=${encodeURIComponent(params.upiId)}`,
    `pn=${encodeURIComponent(params.payeeName)}`,
    `am=${encodeURIComponent(amount)}`,
    "cu=INR",
    `tn=${encodeURIComponent(note)}`,
  ].join("&");
}

/** Generic UPI intent URI supported by PhonePe, Google Pay, Paytm, BHIM and other UPI apps. */
export function buildUpiUri(params: UpiPaymentParams): string {
  return `upi://pay?${buildQuery(params)}`;
}

/** PhonePe app deep link using the same exact amount. */
export function buildPhonePeUri(params: UpiPaymentParams): string {
  return `phonepe://pay?${buildQuery(params)}`;
}
