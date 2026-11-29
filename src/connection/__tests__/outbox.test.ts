import { describe, expect, it, jest } from '@jest/globals'

import type { NoteIngestRequest } from '@/api/types'

import type { IngestClient } from '../ingest'
import { flushOutbox, type PendingCapture } from '../outbox'

/** A fake desktop: records what it was sent; `failOn` makes the nth call (1-based) reject. */
function fakeDesktop(failOn?: number) {
  const sent: NoteIngestRequest[] = []
  const ingestNote = jest.fn(async (body: NoteIngestRequest) => {
    if (sent.length + 1 === failOn) throw new Error('desktop unreachable')
    sent.push(body)
    return { ok: true }
  })
  return { client: { ingestNote } as IngestClient, sent, ingestNote }
}

function queue(...ids: number[]): PendingCapture[] {
  return ids.map((id) => ({ id, text: `note ${id}`, clientId: `cid-${id}` }))
}

describe('flushOutbox', () => {
  it('pushes every queued capture oldest first, with its client id, and clears each', async () => {
    const desktop = fakeDesktop()
    const cleared: number[] = []
    const result = await flushOutbox(desktop.client, queue(3, 1, 2), async (id) => {
      cleared.push(id)
    })

    expect(desktop.sent.map((b) => b.client_id)).toEqual(['cid-1', 'cid-2', 'cid-3'])
    expect(cleared).toEqual([1, 2, 3])
    expect(result).toEqual({ sent: 3, skipped: 0, stoppedEarly: false })
  })

  it('stops at the first failure and leaves the rest queued for the next flush', async () => {
    const desktop = fakeDesktop(2)
    const cleared: number[] = []
    const result = await flushOutbox(desktop.client, queue(1, 2, 3), async (id) => {
      cleared.push(id)
    })

    expect(desktop.ingestNote).toHaveBeenCalledTimes(2) // 3 is never attempted
    expect(cleared).toEqual([1])
    expect(result).toEqual({ sent: 1, skipped: 0, stoppedEarly: true })
  })

  it('clears captures with nothing to send without calling the desktop', async () => {
    const desktop = fakeDesktop()
    const cleared: number[] = []
    const pending: PendingCapture[] = [{ id: 7, text: '   ', clientId: 'cid-7' }, ...queue(8)]
    const result = await flushOutbox(desktop.client, pending, async (id) => {
      cleared.push(id)
    })

    expect(desktop.sent.map((b) => b.client_id)).toEqual(['cid-8'])
    expect(cleared).toEqual([7, 8])
    expect(result).toEqual({ sent: 1, skipped: 1, stoppedEarly: false })
  })

  it('does nothing for an empty queue', async () => {
    const desktop = fakeDesktop()
    const markSynced = jest.fn(async () => undefined)
    expect(await flushOutbox(desktop.client, [], markSynced)).toEqual({
      sent: 0,
      skipped: 0,
      stoppedEarly: false,
    })
    expect(desktop.ingestNote).not.toHaveBeenCalled()
    expect(markSynced).not.toHaveBeenCalled()
  })

  it('does not reorder the caller’s array', async () => {
    const pending = queue(2, 1)
    await flushOutbox(fakeDesktop().client, pending, async () => undefined)
    expect(pending.map((p) => p.id)).toEqual([2, 1])
  })
})
