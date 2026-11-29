// Pure helpers for pushing a phone capture to the paired desktop (POST /ingest/note).
// Kept free of native imports so the mapping is unit-testable under Jest.
import type { NoteIngestRequest } from '@/api/types'

/** The fields of a local capture that the desktop's ingest endpoint understands. */
export interface IngestSource {
  text: string
  title?: string | null
  sourceUrl?: string | null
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
  }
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
