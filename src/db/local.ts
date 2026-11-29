// On-device memory store (Phase 0). Holds items captured on the phone — the
// local half of 2brn's "second brain". Embeddings (added in Step 2) are stored
// as a JSON-encoded number[] in the `embedding` column; semantic search runs in
// JS over these vectors (see docs/PHASE-0.md). We can graduate to a dedicated
// vector store (ObjectBox / sqlite-vec) later if the brute-force scan gets slow.
import * as SQLite from 'expo-sqlite'

import type { PendingCapture } from '@/connection/outbox'

export interface LocalMemory {
  id: number
  text: string
  title: string | null
  source: string
  sourceUrl: string | null
  createdAt: string // ISO-8601 (UTC)
  embedding: number[] | null
  summary: string | null // LLM one-line summary (Phase 2B); null until enriched
  tags: string[] | null // LLM topic tags (Phase 2B); null until enriched
}

export interface NewMemory {
  text: string
  title?: string | null
  source?: string
  sourceUrl?: string | null
  embedding?: number[] | null
  /** Idempotency key sent with the desktop push (see src/connection/outbox.ts). */
  clientId?: string | null
  /** Queue this capture for the desktop until a push is confirmed (set when paired). */
  syncPending?: boolean
}

// Raw row shape as stored in SQLite (embedding is a JSON string column).
interface MemoryRow {
  id: number
  text: string
  title: string | null
  source: string
  source_url: string | null
  created_at: string
  embedding: string | null
  summary: string | null
  tags: string | null
}

const DB_NAME = 'twobrn.db'

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null

/** Open (once) and migrate the local database. Safe to call repeatedly. */
function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME)
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS memories (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          text TEXT NOT NULL,
          title TEXT,
          source TEXT NOT NULL DEFAULT 'mobile',
          source_url TEXT,
          created_at TEXT NOT NULL,
          embedding TEXT,
          summary TEXT,
          tags TEXT
        );
      `)
      // Migrate older DBs (pre-Phase-2B) that lack the enrichment columns.
      const cols = await db.getAllAsync<{ name: string }>('PRAGMA table_info(memories)')
      const have = new Set(cols.map((c) => c.name))
      if (!have.has('summary')) await db.execAsync('ALTER TABLE memories ADD COLUMN summary TEXT')
      if (!have.has('tags')) await db.execAsync('ALTER TABLE memories ADD COLUMN tags TEXT')
      // Sync outbox (#65). Existing rows get client_id NULL / sync_pending 0, so captures
      // from before the outbox are never re-sent (they have no idempotency key).
      if (!have.has('client_id')) await db.execAsync('ALTER TABLE memories ADD COLUMN client_id TEXT')
      if (!have.has('sync_pending'))
        await db.execAsync('ALTER TABLE memories ADD COLUMN sync_pending INTEGER NOT NULL DEFAULT 0')
      return db
    })()
  }
  return dbPromise
}

function rowToMemory(r: MemoryRow): LocalMemory {
  return {
    id: r.id,
    text: r.text,
    title: r.title,
    source: r.source,
    sourceUrl: r.source_url,
    createdAt: r.created_at,
    embedding: r.embedding ? (JSON.parse(r.embedding) as number[]) : null,
    summary: r.summary,
    tags: r.tags ? (JSON.parse(r.tags) as string[]) : null,
  }
}

/** Insert one memory; returns its new row id. */
export async function insertMemory(m: NewMemory): Promise<number> {
  const db = await getDb()
  const res = await db.runAsync(
    `INSERT INTO memories (text, title, source, source_url, created_at, embedding, client_id, sync_pending)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      m.text,
      m.title ?? null,
      m.source ?? 'mobile',
      m.sourceUrl ?? null,
      new Date().toISOString(),
      m.embedding ? JSON.stringify(m.embedding) : null,
      m.clientId ?? null,
      m.syncPending ? 1 : 0,
    ],
  )
  return res.lastInsertRowId
}

/** Captures still waiting for a confirmed desktop push, oldest first (#65). */
export async function getPendingSync(limit = 50): Promise<PendingCapture[]> {
  const db = await getDb()
  const rows = await db.getAllAsync<{
    id: number
    text: string
    title: string | null
    source_url: string | null
    client_id: string | null
  }>(
    'SELECT id, text, title, source_url, client_id FROM memories WHERE sync_pending = 1 ORDER BY id ASC LIMIT ?',
    [limit],
  )
  return rows.map((r) => ({
    id: r.id,
    text: r.text,
    title: r.title,
    sourceUrl: r.source_url,
    clientId: r.client_id,
  }))
}

/** The desktop has this capture: take it out of the outbox. */
export async function markSynced(id: number): Promise<void> {
  const db = await getDb()
  await db.runAsync('UPDATE memories SET sync_pending = 0 WHERE id = ?', [id])
}

/** All memories, newest first. */
export async function getAllMemories(): Promise<LocalMemory[]> {
  const db = await getDb()
  const rows = await db.getAllAsync<MemoryRow>(
    'SELECT * FROM memories ORDER BY datetime(created_at) DESC, id DESC',
  )
  return rows.map(rowToMemory)
}

/** Number of stored memories. */
export async function countMemories(): Promise<number> {
  const db = await getDb()
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM memories')
  return row?.n ?? 0
}

/** Delete one memory by id. */
export async function deleteMemory(id: number): Promise<void> {
  const db = await getDb()
  await db.runAsync('DELETE FROM memories WHERE id = ?', [id])
}

/** Store the LLM-generated summary + tags for a memory (Phase 2B auto-enrich). */
export async function updateMemoryEnrichment(id: number, summary: string, tags: string[]): Promise<void> {
  const db = await getDb()
  await db.runAsync('UPDATE memories SET summary = ?, tags = ? WHERE id = ?', [
    summary || null,
    tags.length ? JSON.stringify(tags) : null,
    id,
  ])
}

/**
 * Dev-only sanity check (Phase 0, Step 1): insert a row, confirm the count grew,
 * then remove it so it leaves no trace. Returns the before/after counts.
 */
export async function selfTest(): Promise<{ before: number; after: number }> {
  const before = await countMemories()
  const id = await insertMemory({ text: 'db self-test', source: 'selftest' })
  const after = await countMemories()
  await deleteMemory(id)
  return { before, after }
}
