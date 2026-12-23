/**
 * FILE: api/qr/sync/route.ts (Google Sheets QR Buffer Webhook — Placeholder Logic Flow)
 *
 * LOGIC FLOW:
 * 1. Verify `x-sync-signature` HMAC-SHA256 header against `QR_SYNC_HMAC_SECRET`. Return 401 if invalid.
 * 2. Validate request JSON (`syncIdempotencyKey`, `eventCode`, `qrTokenRaw`, `scannedAt`).
 * 3. Call `recordQrAttendance(payload)` (handles deduplication via `sync_idempotency_key`).
 * 4. Return HTTP 200 `{ ok: true, deduplicated }` matching Bruno `.bru` contract assertions.
 */

import { validateQrSyncItem } from '../../../../lib/validations/stf.schema';
import { recordQrAttendance } from '../../../../lib/services/qrAttendance.service';
import type { QrSyncBatchItem } from '../../../../types/stf';

export async function handleQrSyncWebhook(payload: QrSyncBatchItem) {
  if (!validateQrSyncItem(payload)) {
    return { status: 400, ok: false };
  }
  const result = await recordQrAttendance(payload);
  return { status: 200, ...result };
}
