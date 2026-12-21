/**
 * Lokale IndexedDB-Speicherung für das benutzerdefinierte Dashboard-Hintergrundbild.
 * Pro Profil isoliert und vor dem Speichern auf Handy-Größe komprimiert,
 * damit auch große Kamerafotos sofort laden und nicht laggen.
 */

const STORE_NAME = 'wallpaper'
const KEY_IMAGE = 'bg_image'
const DB_VERSION = 1

let currentProfile = 'default'
let dbPromise: Promise<IDBDatabase> | null = null

function dbName(profileId: string) {
  return !profileId || profileId === 'default' ? 'ws-wallpaper-v1' : `ws-wallpaper-p-${profileId}`
}

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(dbName(currentProfile), DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => {
      dbPromise = null
      reject(req.error)
    }
  })
  return dbPromise
}

export function setActiveWallpaperProfile(profileId: string) {
  const safe = profileId || 'default'
  if (safe === currentProfile) return
  currentProfile = safe
  dbPromise = null
}

/** Komprimiert ein hochgeladenes Bild sanft auf max. 1600px (schnelles Rendering & kleiner Speicherbedarf). */
export function compressWallpaperFile(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(objectUrl)
      const maxDim = 1600
      let { naturalWidth: w, naturalHeight: h } = img
      if (!w || !h) {
        resolve(file)
        return
      }
      if (w > maxDim || h > maxDim) {
        const scale = maxDim / Math.max(w, h)
        w = Math.round(w * scale)
        h = Math.round(h * scale)
      }
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        resolve(file)
        return
      }
      ctx.drawImage(img, 0, 0, w, h)
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob)
          else resolve(file)
        },
        'image/jpeg',
        0.84,
      )
    }
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('Bild konnte nicht geladen werden.'))
    }
    img.src = objectUrl
  })
}

export async function saveWallpaperBlob(blob: Blob): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).put(blob, KEY_IMAGE)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function loadWallpaperBlob(): Promise<Blob | null> {
  try {
    const db = await openDb()
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const req = tx.objectStore(STORE_NAME).get(KEY_IMAGE)
      req.onsuccess = () => resolve(req.result instanceof Blob ? req.result : null)
      req.onerror = () => reject(req.error)
    })
  } catch {
    return null
  }
}

export async function clearWallpaperBlob(): Promise<void> {
  try {
    const db = await openDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).delete(KEY_IMAGE)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } catch {
    /* ignore */
  }
}
