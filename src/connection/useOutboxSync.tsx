// Retries the sync outbox (#65): captures made while paired whose desktop push wasn't
// confirmed (the desktop was asleep, off the network, or the request timed out).
import { useEffect, useRef } from 'react'
import { AppState } from 'react-native'

import { useQueryClient } from '@tanstack/react-query'

import { queryKeys } from '@/api/queryKeys'
import { getPendingSync, markSynced } from '@/db/local'

import { useConnection } from './ConnectionContext'
import { flushOutbox } from './outbox'

/**
 * While paired, flush the outbox on start-up / right after pairing and every time the
 * app returns to the foreground. Best-effort and silent: a failure leaves the queue as
 * it was for the next trigger.
 */
export function useOutboxSync(): void {
  const { state } = useConnection()
  const client = state.status === 'paired' ? state.client : null
  const qc = useQueryClient()
  const running = useRef(false)

  useEffect(() => {
    if (!client) return
    const flush = async () => {
      if (running.current) return // one flush at a time
      running.current = true
      try {
        const pending = await getPendingSync()
        if (pending.length === 0) return
        const { sent } = await flushOutbox(client, pending, markSynced)
        if (sent > 0) void qc.invalidateQueries({ queryKey: queryKeys.sharedNotes })
      } catch {
        // The queue is untouched; the next trigger tries again.
      } finally {
        running.current = false
      }
    }
    void flush()
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') void flush()
    })
    return () => sub.remove()
  }, [client, qc])
}

/** Mount point for useOutboxSync (renders nothing); lives inside ConnectionProvider. */
export function OutboxSync(): null {
  useOutboxSync()
  return null
}
