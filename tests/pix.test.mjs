import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPixPaymentPayload, extractPixData, isGrandfathered, pixAllowed } from '../src/pix.ts';
test('pix sandbox allowed, production blocked until explicitly enabled', () => {
  assert.equal(pixAllowed('sandbox', undefined), true);
  assert.equal(pixAllowed('production', undefined), false);
  assert.equal(pixAllowed('production', 'true'), true);
});
test('pix payload uses catalog price and external reference', () => {
  const payload = buildPixPaymentPayload({ plan: { id: 'individual', name: 'Individual', price_cents: 4990, currency: 'BRL', duration_months: 1 }, payerEmail: 'teste@example.com', externalReference: 'pix-123', notificationUrl: 'https://example.com/api/billing/webhook', expiresAt: '2026-12-29T00:00:00.000-03:00' });
  assert.equal(payload.transaction_amount, 49.9);
  assert.equal(payload.payment_method_id, 'pix');
  assert.equal(payload.external_reference, 'pix-123');
});
test('extracts QR data from Mercado Pago payment', () => {
  assert.deepEqual(extractPixData({ id: 42, status: 'pending', point_of_interaction: { transaction_data: { qr_code: 'copia', qr_code_base64: 'base64', ticket_url: 'https://example.com/t' } } }), { paymentId: '42', status: 'pending', qrCode: 'copia', qrCodeBase64: 'base64', ticketUrl: 'https://example.com/t', expiresAt: null });
});
test('enforcement grandfather/admin never blocks existing accounts', () => {
  const cutoff = '2026-12-28T16:51:56.000Z';
  assert.equal(isGrandfathered({ email: 'admin@example.com', adminEmail: 'admin@example.com', cutoff }), 'admin');
  assert.equal(isGrandfathered({ email: 'old@example.com', registrationCreatedAt: '2026-01-01T00:00:00.000Z', cutoff }), 'grandfathered');
  assert.equal(isGrandfathered({ email: 'legacy@example.com', registrationCreatedAt: null, cutoff }), 'grandfathered');
  assert.equal(isGrandfathered({ email: 'new@example.com', registrationCreatedAt: '2027-01-01T00:00:00.000Z', cutoff }), null);
});
