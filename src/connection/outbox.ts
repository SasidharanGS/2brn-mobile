// Sync outbox: captures made while paired whose push to the desktop hasn't been
// confirmed yet. Pure logic (no native imports) so the retry rules are unit-testable;
// the SQLite queries live in src/db/local.ts and the triggers in useOutboxSync.
import { toIngestRequest, type IngestClient, type IngestSource } from './ingest'

/** A queued capture: the local row id plus what the desktop needs. */
export interface PendingCapture extends IngestSource {
  id: number
}

export interface FlushResult {
  /** Pushes the desktop accepted (including repeats it already had). */
  sent: number
  /** Rows cleared without a push because there was nothing to send (blank text). */
  skipped: number
  /** True when a failed push stopped the flush; the remaining rows wait for next time. */
  stoppedEarly: boolean
}

/**
 * Push queued captures to the desktop one at a time, oldest first, clearing each from
 * the queue (`markSynced`) once the desktop accepts it. Stops at the first failure: the
 * desktop is most likely asleep or unreachable, so the rest wait for the next flush
 * instead of hammering it. Retries are safe because each capture carries its
 * `clientId`, so the desktop returns the existing note rather than a duplicate.
 */
export async function flushOutbox(
  client: IngestClient,
  pending: readonly PendingCapture[],
  markSynced: (id: number) => Promise<void>,
): Promise<FlushResult> {
  const result: FlushResult = { sent: 0, skipped: 0, stoppedEarly: false }
  const oldestFirst = [...pending].sort((a, b) => a.id - b.id)
  for (const capture of oldestFirst) {
    const body = toIngestRequest(capture)
    if (!body) {
      await markSynced(capture.id)
      result.skipped += 1
      continue
    }
    try {
      await client.ingestNote(body)
    } catch {
      result.stoppedEarly = true
      break
    }
    await markSynced(capture.id)
    result.sent += 1
  }
  return result
}
