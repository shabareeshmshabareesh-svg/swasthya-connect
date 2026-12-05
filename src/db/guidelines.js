import { getAll, getById, count, put, remove, bulkPut } from './index.js'

const STORE = 'guidelines'

export async function listGuidelines() {
  const all = await getAll(STORE)
  return (all || []).sort((a, b) => (a.id || '').localeCompare(b.id || ''))
}

export const getGuidelineById = (id) => getById(STORE, id)

export const countGuidelines = () => count(STORE)

export async function saveGuideline(doc) {
  if (!doc?.id) {
    throw new Error('Guideline record must have a stable id.')
  }
  const now = new Date().toISOString()
  const existing = await getById(STORE, doc.id)
  const record = {
    ...existing,
    ...doc,
    id: doc.id,
    status: doc.status || existing?.status || 'current',
    cachedAt: now,
  }
  await put(STORE, record)
  return record
}

export const deleteGuideline = (id) => remove(STORE, id)

export async function replaceGuidelinesCorpus(docs = []) {
  if (!Array.isArray(docs) || docs.length === 0) return []
  const now = new Date().toISOString()
  const normalized = docs
    .filter((d) => d && typeof d.id === 'string' && d.id.trim())
    .map((d) => ({
      ...d,
      status: d.status || 'current',
      cachedAt: now,
    }))
  if (normalized.length === 0) return []
  await bulkPut(STORE, normalized)
  return normalized
}
