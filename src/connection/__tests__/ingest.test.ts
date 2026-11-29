import { afterEach, describe, expect, it, jest } from '@jest/globals'

import { newClientId, syncCapture, toIngestRequest, type IngestClient } from '../ingest'

describe('toIngestRequest', () => {
  it('maps text, title and source URL to the desktop ingest body', () => {
    expect(
      toIngestRequest({ text: ' hello ', title: ' Page ', sourceUrl: ' https://a.b/c ' }),
    ).toEqual({ text: 'hello', title: 'Page', source_url: 'https://a.b/c' })
  })

  it('omits null or blank optional fields instead of sending empty strings', () => {
    expect(toIngestRequest({ text: 'note', title: null, sourceUrl: '  ' })).toEqual({
      text: 'note',
    })
    expect(toIngestRequest({ text: 'note' })).toEqual({ text: 'note' })
  })

  it('returns null for blank text so nothing is sent', () => {
    expect(toIngestRequest({ text: '   ' })).toBeNull()
  })

  it('sends the client id as the idempotency key when present', () => {
    expect(toIngestRequest({ text: 'note', clientId: 'abc-123' })).toEqual({
      text: 'note',
      client_id: 'abc-123',
    })
    expect(toIngestRequest({ text: 'note', clientId: null })).toEqual({ text: 'note' })
  })
})

describe('newClientId', () => {
  const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

  it('returns distinct UUID-v4-shaped ids', () => {
    const ids = new Set(Array.from({ length: 500 }, () => newClientId()))
    expect(ids.size).toBe(500)
    for (const id of ids) expect(id).toMatch(UUID_V4)
  })

  it('falls back to Math.random when crypto.randomUUID is unavailable', () => {
    const g = globalThis as { crypto?: unknown }
    const saved = Object.getOwnPropertyDescriptor(g, 'crypto')
    Object.defineProperty(g, 'crypto', { value: undefined, configurable: true })
    try {
      expect(newClientId()).toMatch(UUID_V4)
    } finally {
      if (saved) Object.defineProperty(g, 'crypto', saved)
      else delete g.crypto
    }
  })
})

function fakeClient(impl: () => Promise<unknown>) {
  const ingestNote = jest.fn(impl)
  return { client: { ingestNote } as IngestClient, ingestNote }
}

describe('syncCapture', () => {
  afterEach(() => {
    jest.useRealTimers()
  })

  it('does nothing and resolves null when unpaired', async () => {
    await expect(syncCapture(null, { text: 'hi' })).resolves.toBeNull()
  })

  it('does not send blank captures', async () => {
    const { client, ingestNote } = fakeClient(() => Promise.resolve({}))
    await expect(syncCapture(client, { text: '  ' })).resolves.toBeNull()
    expect(ingestNote).not.toHaveBeenCalled()
  })

  it('sends the mapped body, resolves true and calls onSynced on success', async () => {
    const { client, ingestNote } = fakeClient(() => Promise.resolve({ id: 1 }))
    const onSynced = jest.fn()
    await expect(
      syncCapture(client, { text: 'hi', title: 'T' }, { onSynced }),
    ).resolves.toBe(true)
    expect(ingestNote).toHaveBeenCalledWith({ text: 'hi', title: 'T' })
    expect(onSynced).toHaveBeenCalledTimes(1)
  })

  it('never rejects: a desktop failure resolves false without onSynced', async () => {
    const { client } = fakeClient(() => Promise.reject(new Error('offline')))
    const onSynced = jest.fn()
    await expect(syncCapture(client, { text: 'hi' }, { onSynced })).resolves.toBe(false)
    expect(onSynced).not.toHaveBeenCalled()
  })

  it('stops waiting after timeoutMs but still reports a late success via onSynced', async () => {
    jest.useFakeTimers()
    let finish!: () => void
    const { client } = fakeClient(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve
        }),
    )
    const onSynced = jest.fn()
    const result = syncCapture(client, { text: 'hi' }, { timeoutMs: 5000, onSynced })
    jest.advanceTimersByTime(5000)
    await expect(result).resolves.toBe(false)
    finish()
    await Promise.resolve()
    await Promise.resolve()
    expect(onSynced).toHaveBeenCalledTimes(1)
  })
})
