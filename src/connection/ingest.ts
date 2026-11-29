// Pure helpers for pushing a phone capture to the paired desktop (POST /ingest/note).
// Kept free of native imports so the mapping is unit-testable under Jest.
import type { NoteIngestRequest } from '@/api/types'

/** The fields of a local capture that the desktop's ingest endpoint understands. */
export interface IngestSource {
  text: string
  title?: string | null
  sourceUrl?: string | null
  /** Per-capture idempotency key, so a retried push never duplicates on the desktop. */
  clientId?: string | null
}

/**
 * Map a local capture to the desktop ingest body, or `null` when there's nothing worth
 * sending (blank text). Blank titles/URLs are omitted rather than sent as empty strings.
 */
export function toIngestRequest(src: IngestSource): NoteIngestRequest | null {
  const text = src.text.trim()
  if (!text) return null
  const title = src.title?.trim()
  const sourceUrl = src.sourceUrl?.trim()
  return {
    text,
    ...(title ? { title } : {}),
    ...(sourceUrl ? { source_url: sourceUrl } : {}),
    ...(src.clientId ? { client_id: src.clientId } : {}),
  }
}

/**
 * A fresh idempotency key for a capture. Uses the platform's `crypto.randomUUID` when
 * available; otherwise builds a v4-shaped id from `Math.random`. It only has to be
 * unique among this user's captures, not unguessable.
 */
export function newClientId(): string {
  const crypto = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto
  if (typeof crypto?.randomUUID === 'function') return crypto.randomUUID()
  const hex = (n: number) =>
    Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join('')
  const variant = (8 + Math.floor(Math.random() * 4)).toString(16) // RFC 4122: 8, 9, a or b
  return `${hex(8)}-${hex(4)}-4${hex(3)}-${variant}${hex(3)}-${hex(12)}`
}

/** The slice of the API client that syncing needs (lets tests pass a fake). */
export interface IngestClient {
  ingestNote(body: NoteIngestRequest): Promise<unknown>
}

export interface SyncOptions {
  /** Stop waiting after this long and resolve `false`; the request itself keeps going. */
  timeoutMs?: number
  /** Called when the desktop actually accepted the note — even if that was after the timeout. */
  onSynced?: () => void
}

/**
 * Best-effort push of a local capture to the paired desktop. Never rejects:
 * resolves `true` when the desktop accepted it, `false` on failure or timeout, and
 * `null` when nothing was attempted (unpaired, or blank text).
 */
export function syncCapture(
  client: IngestClient | null,
  src: IngestSource,
  opts: SyncOptions = {},
): Promise<boolean | null> {
  const body = client ? toIngestRequest(src) : null
  if (!client || !body) return Promise.resolve(null)
  const push = client.ingestNote(body).then(
    () => {
      opts.onSynced?.()
      return true
    },
    () => false,
  )
  if (opts.timeoutMs === undefined) return push
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<boolean>((resolve) => {
    timer = setTimeout(() => resolve(false), opts.timeoutMs)
  })
  return Promise.race([push, timeout]).finally(() => clearTimeout(timer))
}
