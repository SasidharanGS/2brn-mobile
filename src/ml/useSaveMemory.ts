// Shared capture save path (M4). Both capture surfaces — the on-device home
// (memories.tsx) and the share sheet (share.tsx) — save the same way: embed the text
// on-device if the model is ready, persist to the local store, then fire best-effort
// auto-enrich in the background, and — when paired — push it to the desktop
// (POST /ingest/note, best-effort). Centralizing it keeps every capture surface in lockstep.
import { useCallback, useEffect } from 'react'

import { useQueryClient } from '@tanstack/react-query'

import { queryKeys } from '@/api/queryKeys'
import { useConnection } from '@/connection/ConnectionContext'
import { newClientId, syncCapture } from '@/connection/ingest'
import { insertMemory, markSynced, type NewMemory } from '@/db/local'

import { useEmbeddings } from './EmbeddingsContext'
import { useAutoEnrich } from './useAutoEnrich'

/** Everything insertMemory needs except what this hook fills in (embedding, sync fields). */
export type SaveMemoryInput = Omit<NewMemory, 'embedding' | 'clientId' | 'syncPending'>

export interface SaveMemoryOptions {
  /**
   * When paired, wait for the desktop push to finish (success or failure) before
   * resolving. Default: push in the background so a slow/asleep desktop never delays
   * the capture UI.
   */
  awaitSync?: boolean
}

export interface SaveMemoryResult {
  /** Local row id. */
  id: number
  /**
   * Desktop push outcome when `awaitSync` was set: `true` accepted, `false` failed or
   * timed out, `null` not attempted (unpaired). Always `null` for background pushes.
   */
  synced: boolean | null
}

/** How long an awaited push may hold the UI before we stop waiting (it keeps going). */
const SYNC_WAIT_MS = 5000

export function useSaveMemory(): (
  input: SaveMemoryInput,
  onEnriched?: () => void,
  options?: SaveMemoryOptions,
) => Promise<SaveMemoryResult> {
  const { embed, preload } = useEmbeddings()
  const enrichInBackground = useAutoEnrich()
  const qc = useQueryClient()
  const { state } = useConnection()
  const client = state.status === 'paired' ? state.client : null

  // The capture surfaces use this hook, so warm up the (lazy, since M6) embedding model
  // when they mount. Paired-only companion screens never call this, so they don't pay the
  // ~90 MB download.
  useEffect(() => {
    preload()
  }, [preload])

  // Save a captured memory locally, push it to the paired desktop (best-effort), and kick
  // off best-effort enrichment. embed() loads the model on demand; if it can't load (e.g.
  // an unsupported device) we still save the note unindexed rather than fail the capture.
  // `onEnriched` fires only if enrichment actually updated the row, so callers can refresh.
  return useCallback(
    async (input, onEnriched, options) => {
      const text = input.text.trim()
      let embedding: number[] | null = null
      try {
        embedding = await embed(text)
      } catch {
        embedding = null
      }
      // While paired, the capture is queued for the desktop until a push is confirmed, so
      // one that fails now (desktop asleep / off the network) is retried later by
      // useOutboxSync. The clientId makes those retries duplicate-free on the desktop.
      const clientId = newClientId()
      const id = await insertMemory({ ...input, text, embedding, clientId, syncPending: client !== null })
      void enrichInBackground(id, text).then((did) => {
        if (did) onEnriched?.()
      })
      // Companion sync. The local copy is already saved, so a desktop that's asleep or
      // unreachable must never fail or undo the capture: syncCapture never rejects.
      const synced = syncCapture(
        client,
        { ...input, text, clientId },
        {
          timeoutMs: SYNC_WAIT_MS,
          onSynced: () => {
            void markSynced(id).catch(() => undefined) // stays queued; a later retry is harmless
            void qc.invalidateQueries({ queryKey: queryKeys.sharedNotes })
          },
        },
      )
      return { id, synced: options?.awaitSync ? await synced : null }
    },
    [embed, enrichInBackground, client, qc],
  )
}
