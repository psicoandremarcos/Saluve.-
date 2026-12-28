export type PixPlan = { id: string; name: string; price_cents: number; currency: string; duration_months: number };
export function pixAllowed(mode: string | undefined, pixEnabled: string | undefined): boolean {
  return mode !== 'production' || pixEnabled === 'true';
}
export function buildPixPaymentPayload(input: { plan: PixPlan; payerEmail: string; externalReference: string; notificationUrl: string; expiresAt: string }) {
  return {
    transaction_amount: input.plan.price_cents / 100,
    description: `Saluve ${input.plan.name} - Pix avulso ${input.plan.duration_months} mes(es)`,
    payment_method_id: 'pix',
    payer: { email: input.payerEmail },
    external_reference: input.externalReference,
    notification_url: input.notificationUrl,
    date_of_expiration: input.expiresAt,
    metadata: { saluve_plan_id: input.plan.id, saluve_payment_kind: 'pix_one_off', duration_months: input.plan.duration_months },
  };
}
export function extractPixData(payment: any) {
  const tx = payment?.point_of_interaction?.transaction_data ?? {};
  return {
    paymentId: payment?.id ? String(payment.id) : null,
    status: typeof payment?.status === 'string' ? payment.status : 'pending',
    qrCode: typeof tx.qr_code === 'string' ? tx.qr_code : null,
    qrCodeBase64: typeof tx.qr_code_base64 === 'string' ? tx.qr_code_base64 : null,
    ticketUrl: typeof tx.ticket_url === 'string' ? tx.ticket_url : null,
    expiresAt: typeof payment?.date_of_expiration === 'string' ? payment.date_of_expiration : null,
  };
}
export function isGrandfathered(input: { email?: string | null; adminEmail?: string | null; registrationCreatedAt?: string | null; cutoff?: string | null }): 'admin' | 'grandfathered' | null {
  const email = input.email?.trim().toLowerCase();
  const admins = (input.adminEmail ?? '').split(',').map((v) => v.trim().toLowerCase()).filter(Boolean);
  if (email && admins.includes(email)) return 'admin';
  if (!input.cutoff) return null;
  if (!input.registrationCreatedAt) return 'grandfathered';
  return input.registrationCreatedAt <= input.cutoff ? 'grandfathered' : null;
}
