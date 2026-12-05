// Minimal promise wrapper around IndexedDB (no dependencies).
// To add a store: bump DB_VERSION and create it in onupgradeneeded.
const DB_NAME = 'swasthya-connect'
const DB_VERSION = 6

let dbPromise
function openDb() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains('households')) db.createObjectStore('households', { keyPath: 'id' })
        if (!db.objectStoreNames.contains('patients')) {
          const patients = db.createObjectStore('patients', { keyPath: 'id' })
          patients.createIndex('householdId', 'householdId', { unique: false })
        }
        if (!db.objectStoreNames.contains('visits')) {
          const visits = db.createObjectStore('visits', { keyPath: 'id' })
          visits.createIndex('patientId', 'patientId', { unique: false })
          visits.createIndex('householdId', 'householdId', { unique: false })
          visits.createIndex('visitDate', 'visitDate', { unique: false })
          visits.createIndex('status', 'status', { unique: false })
        }
        if (!db.objectStoreNames.contains('followups')) {
          const followups = db.createObjectStore('followups', { keyPath: 'id' })
          followups.createIndex('patientId', 'patientId', { unique: false })
          followups.createIndex('householdId', 'householdId', { unique: false })
          followups.createIndex('visitId', 'visitId', { unique: false })
          followups.createIndex('scheduledDate', 'scheduledDate', { unique: false })
          followups.createIndex('status', 'status', { unique: false })
        }
        if (!db.objectStoreNames.contains('syncOutbox')) {
          const outbox = db.createObjectStore('syncOutbox', { keyPath: 'id' })
          outbox.createIndex('entityType', 'entityType', { unique: false })
          outbox.createIndex('status', 'status', { unique: false })
        }
        if (!db.objectStoreNames.contains('guidelines')) {
          const guidelines = db.createObjectStore('guidelines', { keyPath: 'id' })
          guidelines.createIndex('status', 'status', { unique: false })
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => { dbPromise = null; reject(req.error) }
    })
  }
  return dbPromise
}

async function run(store, mode, fn) {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode)
    const request = fn(tx.objectStore(store))
    tx.oncomplete = () => resolve(request?.result)
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

export async function runMulti(stores, mode, fn) {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, mode)
    const storeMap = {}
    stores.forEach((name) => {
      storeMap[name] = tx.objectStore(name)
    })
    const result = fn(storeMap, tx)
    tx.oncomplete = () => resolve(result)
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

export const getAll = (store) => run(store, 'readonly', (s) => s.getAll())
export const getById = (store, id) => run(store, 'readonly', (s) => s.get(id))
export const count = (store) => run(store, 'readonly', (s) => s.count())
export const put = (store, value) => run(store, 'readwrite', (s) => s.put(value))
export const remove = (store, id) => run(store, 'readwrite', (s) => s.delete(id))
export const bulkPut = (store, items) => run(store, 'readwrite', (s) => { items.forEach((i) => s.put(i)) })
