import { memo, useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Button, Glass, Input, SegmentedControl, Slider } from 'glisse'
import {
  Check,
  ExternalLink,
  FolderOpen,
  FolderPlus,
  Headphones,
  Music2,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react'
import SplitText from './SplitText'
import { audioStore, FOCUS_SOUNDS, useAudioState, useTrackProgress } from '../store/audioStore'
import type { MusicPlatform, PlaylistItem } from '../types'
import { uid, useDebouncedStored } from '../utils/storage'
import { profileStorageKey } from '../store/profileStore'
import {
  deleteMusicFolder,
  deleteTrackById,
  formatDuration,
  formatFileSize,
  getCachedTrackMeta,
  importAudioFiles,
  listTrackMeta,
  renameMusicFolder,
  updateTrackMeta,
  type LocalTrackMeta,
} from '../utils/musicDb'

type MusicView = 'player' | 'sounds' | 'playlists'

const PLATFORM_LABEL: Record<MusicPlatform, string> = {
  spotify: 'Spotify',
  apple: 'Apple Music',
  youtube: 'YouTube',
  ytmusic: 'YouTube Music',
  other: 'Link',
}

function detectPlatform(url: string): MusicPlatform {
  const lower = url.toLowerCase()
  if (lower.includes('open.spotify.com')) return 'spotify'
  if (lower.includes('music.apple.com')) return 'apple'
  if (lower.includes('music.youtube.com')) return 'ytmusic'
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) return 'youtube'
  return 'other'
}

function toEmbedUrl(url: string, platform: MusicPlatform): string | null {
  try {
    const parsed = new URL(url)
    if (platform === 'spotify') {
      if (parsed.pathname.includes('/embed/')) return parsed.toString()
      return `https://open.spotify.com/embed${parsed.pathname}`
    }
    if (platform === 'apple') {
      if (parsed.hostname === 'embed.music.apple.com') return parsed.toString()
      return `https://embed.music.apple.com${parsed.pathname}${parsed.search}`
    }
    if (platform === 'youtube' || platform === 'ytmusic') {
      const list = parsed.searchParams.get('list')
      if (list) return `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(list)}`
      const v = parsed.searchParams.get('v')
      if (v) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v)}`
      if (parsed.hostname.includes('youtu.be')) {
        const id = parsed.pathname.replace('/', '')
        if (id) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`
      }
    }
  } catch {
    return null
  }
  return null
}

function isSafeHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw)
    return u.protocol === 'https:' || u.protocol === 'http:'
  } catch {
    return false
  }
}

/** Isolierter Fortschritts-Slider: nur dieser kleine Balken aktualisiert sich während der Wiedergabe. */
const TrackSeekBar = memo(function TrackSeekBar({ disabled }: { disabled: boolean }) {
  const { currentTime, duration } = useTrackProgress()
  const safeMax = duration > 0 ? duration : 100
  const safeVal = duration > 0 ? Math.min(duration, Math.max(0, currentTime)) : 0
  return (
    <div className="track-seek">
      <span>{formatDuration(currentTime)}</span>
      <Slider
        aria-label="Wiedergabeposition"
        min={0}
        max={safeMax}
        step={0.5}
        value={safeVal}
        disabled={disabled || duration <= 0}
        onValueChange={(v) => audioStore.seekTo(v)}
      />
      <span>{formatDuration(duration)}</span>
    </div>
  )
})

interface MusicTabProps {
  playlists: PlaylistItem[]
  onAddPlaylist: (item: PlaylistItem) => void
  onRemovePlaylist: (id: string) => void
  onNotify: (msg: string) => void
}

const DEFAULT_FOLDERS = ['Meine Musik', 'Lernen', 'Favoriten']
const PAGE_SIZE = 40

const TrackRow = memo(function TrackRow({
  track,
  isCurrent,
  isPlaying,
  onPlayToggle,
  onMoveClick,
  onDelete,
}: {
  track: LocalTrackMeta
  isCurrent: boolean
  isPlaying: boolean
  onPlayToggle: (t: LocalTrackMeta) => void
  onMoveClick: (t: LocalTrackMeta) => void
  onDelete: (id: string) => void
}) {
  return (
    <li className={`track-row-lite${isCurrent ? ' is-current' : ''}`}>
      <button
        type="button"
        className={`track-lite-play${isPlaying ? ' is-playing' : ''}`}
        aria-label={isPlaying ? `${track.title} pausieren` : `${track.title} abspielen`}
        onClick={() => onPlayToggle(track)}
      >
        {isPlaying ? <Pause size={14} /> : <Play size={14} />}
      </button>
      <div className="pos-name">
        <strong>{track.title}</strong>
        <span>
          {track.artist}
          {track.duration > 0 ? ` · ${formatDuration(track.duration)}` : ''} · {formatFileSize(track.size)}
        </span>
      </div>
      <div className="track-row-actions">
        <button
          type="button"
          className="track-lite-chip"
          aria-label={`Ordner für ${track.title} ändern`}
          onClick={() => onMoveClick(track)}
        >
          {track.folder}
        </button>
        <button
          type="button"
          className="track-lite-del"
          aria-label={`${track.title} löschen`}
          onClick={() => onDelete(track.id)}
        >
          <Trash2 size={14} />
        </button>
      </div>
    </li>
  )
})

const MusicTab = memo(function MusicTab({
  playlists,
  onAddPlaylist,
  onRemovePlaylist,
  onNotify,
}: MusicTabProps) {
  const audio = useAudioState()
  const [view, setView] = useState<MusicView>('player')

  // Local MP3 Library (100% private in IndexedDB on this device, mit Sofort-Cache)
  const initialCache = getCachedTrackMeta()
  const [tracks, setTracks] = useState<LocalTrackMeta[]>(() => initialCache ?? [])
  const [loadingLib, setLoadingLib] = useState(() => initialCache === null)
  const [importing, setImporting] = useState(false)
  const [importProgress, setImportProgress] = useState<{ done: number; total: number } | null>(null)
  const [customFolders, setCustomFolders] = useDebouncedStored<string[]>(profileStorageKey('ws-music-folders'), DEFAULT_FOLDERS, 350)
  const [activeFolder, setActiveFolder] = useState<string>('ALL')
  const [newFolderName, setNewFolderName] = useState('')
  const [renamingFolder, setRenamingFolder] = useState(false)
  const [renameDraft, setRenameDraft] = useState('')
  const [trackSearch, setTrackSearch] = useState('')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [moveTarget, setMoveTarget] = useState<LocalTrackMeta | null>(null)

  const filesInputRef = useRef<HTMLInputElement>(null)
  const folderInputRef = useRef<HTMLInputElement>(null)

  // External Playlists
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [activeEmbedId, setActiveEmbedId] = useState<string | null>(null)

  const refreshLibrary = useCallback(
    async (force = false) => {
      try {
        const list = await listTrackMeta(force)
        setTracks(list)
      } catch {
        onNotify('Lokale Musikbibliothek konnte nicht geladen werden.')
      } finally {
        setLoadingLib(false)
      }
    },
    [onNotify],
  )

  useEffect(() => {
    void refreshLibrary(false)
  }, [refreshLibrary])

  useEffect(() => {
    const el = folderInputRef.current
    if (!el) return
    el.setAttribute('webkitdirectory', '')
    el.setAttribute('directory', '')
  }, [view])

  useEffect(() => {
    setVisibleCount(PAGE_SIZE)
  }, [activeFolder, trackSearch])

  const folderCounts = useMemo(() => {
    const map = new Map<string, number>()
    for (const t of tracks) {
      if (t.folder) map.set(t.folder, (map.get(t.folder) ?? 0) + 1)
    }
    return map
  }, [tracks])

  const allFolders = useMemo(() => {
    const set = new Set<string>(customFolders)
    folderCounts.forEach((_cnt, folder) => set.add(folder))
    return Array.from(set)
  }, [customFolders, folderCounts])

  const folderItems = useMemo(() => allFolders.map((f) => ({ value: f, label: f })), [allFolders])

  const targetImportFolder = activeFolder === 'ALL' ? (allFolders[0] ?? 'Meine Musik') : activeFolder

  const filteredTracks = useMemo(() => {
    const q = trackSearch.trim().toLowerCase()
    return tracks.filter((t) => {
      if (activeFolder !== 'ALL' && t.folder !== activeFolder) return false
      if (!q) return true
      return (
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.folder.toLowerCase().includes(q)
      )
    })
  }, [tracks, activeFolder, trackSearch])

  const visibleTracks = useMemo(() => filteredTracks.slice(0, visibleCount), [filteredTracks, visibleCount])

  const handleImport = async (e: ChangeEvent<HTMLInputElement>, preserveRelative: boolean) => {
    const fileList = e.target.files ? Array.from(e.target.files) : []
    e.target.value = ''
    if (!fileList.length) return
    setImporting(true)
    setImportProgress({ done: 0, total: fileList.length })
    try {
      const added = await importAudioFiles(
        fileList,
        targetImportFolder,
        preserveRelative,
        (done, total) => setImportProgress({ done, total }),
        (id, duration) => {
          setTracks((prev) => prev.map((t) => (t.id === id ? { ...t, duration } : t)))
        },
      )
      if (added.length === 0) {
        onNotify('Keine Audiodateien (MP3, M4A, WAV, OGG, FLAC…) gefunden.')
      } else {
        const foundFolders = Array.from(new Set(added.map((t) => t.folder)))
        setCustomFolders((prev) => Array.from(new Set([...prev, ...foundFolders])))
        await refreshLibrary(false)
        if (preserveRelative && foundFolders.length === 1) {
          setActiveFolder(foundFolders[0])
        }
        onNotify(`${added.length} Titel sofort lokal gespeichert.`)
      }
    } catch {
      onNotify('Import fehlgeschlagen – evtl. ist der Gerätespeicher voll.')
    } finally {
      setImporting(false)
      setImportProgress(null)
    }
  }

  const handleCreateFolder = (e: FormEvent) => {
    e.preventDefault()
    const clean = newFolderName.trim()
    if (!clean) return
    if (allFolders.includes(clean)) {
      setActiveFolder(clean)
      setNewFolderName('')
      return
    }
    setCustomFolders((prev) => [...prev, clean])
    setActiveFolder(clean)
    setNewFolderName('')
    onNotify(`Ordner „${clean}“ erstellt.`)
  }

  const handleRenameActiveFolder = async (e: FormEvent) => {
    e.preventDefault()
    if (activeFolder === 'ALL') return
    const next = renameDraft.trim()
    if (!next || next === activeFolder) {
      setRenamingFolder(false)
      return
    }
    try {
      await renameMusicFolder(activeFolder, next)
      setCustomFolders((prev) => Array.from(new Set(prev.map((f) => (f === activeFolder ? next : f)))))
      tracks.forEach((t) => {
        if (t.folder === activeFolder) audioStore.syncUpdatedTrack(t.id, { folder: next })
      })
      setActiveFolder(next)
      setRenamingFolder(false)
      setRenameDraft('')
      await refreshLibrary()
      onNotify(`Ordner umbenannt in „${next}“.`)
    } catch {
      onNotify('Ordner konnte nicht umbenannt werden.')
    }
  }

  const handleDeleteActiveFolder = async () => {
    if (activeFolder === 'ALL') return
    try {
      const removedIds = await deleteMusicFolder(activeFolder)
      audioStore.syncRemovedTracks(removedIds)
      setCustomFolders((prev) => prev.filter((f) => f !== activeFolder))
      setActiveFolder('ALL')
      await refreshLibrary()
      onNotify(`Ordner entfernt (${removedIds.length} Titel gelöscht).`)
    } catch {
      onNotify('Ordner konnte nicht gelöscht werden.')
    }
  }

  const handleDeleteTrack = useCallback(
    async (id: string) => {
      try {
        await deleteTrackById(id)
        audioStore.syncRemovedTracks([id])
        setTracks((prev) => prev.filter((t) => t.id !== id))
        onNotify('Titel gelöscht.')
      } catch {
        onNotify('Titel konnte nicht gelöscht werden.')
      }
    },
    [onNotify],
  )

  const handleMoveTrack = useCallback(
    async (id: string, folder: string) => {
      try {
        await updateTrackMeta(id, { folder })
        audioStore.syncUpdatedTrack(id, { folder })
        setTracks((prev) => prev.map((t) => (t.id === id ? { ...t, folder } : t)))
        onNotify(`Verschoben nach „${folder}“.`)
      } catch {
        onNotify('Verschieben fehlgeschlagen.')
      }
    },
    [onNotify],
  )

  const filteredTracksRef = useRef(filteredTracks)
  filteredTracksRef.current = filteredTracks
  const handleRowPlayToggle = useCallback((t: LocalTrackMeta) => {
    const cur = audioStore.getState().currentTrack
    if (cur?.id === t.id) {
      audioStore.toggleTrackPlay()
    } else {
      void audioStore.playTrack(t, filteredTracksRef.current)
    }
  }, [])

  const handleAddPlaylist = (e: FormEvent) => {
    e.preventDefault()
    const cleanUrl = url.trim()
    if (!isSafeHttpUrl(cleanUrl)) {
      onNotify('Bitte gib eine gültige https:// URL ein.')
      return
    }
    const platform = detectPlatform(cleanUrl)
    onAddPlaylist({
      id: uid(),
      title: title.trim() || `${PLATFORM_LABEL[platform]} Playlist`,
      url: cleanUrl,
      platform,
      createdAt: Date.now(),
    })
    setTitle('')
    setUrl('')
    onNotify('Playlist gespeichert.')
  }

  const activeSoundMeta = useMemo(
    () => FOCUS_SOUNDS.find((s) => s.id === audio.activeSound) ?? null,
    [audio.activeSound],
  )

  const totalSize = useMemo(() => tracks.reduce((sum, t) => sum + (t.size || 0), 0), [tracks])

  return (
    <div className="glass-panel">
      <div className="lib-top">
        <div>
          <span className="pill-badge">100% Lokal & Privat</span>
          <SplitText text="Musik & Fokus" className="panel-title" tag="h1" />
        </div>
        <div className="scroll-seg">
          <SegmentedControl
            items={[
              { value: 'player', label: 'MP3 & Ordner' },
              { value: 'sounds', label: 'Fokus-Sounds' },
              { value: 'playlists', label: 'Playlists' },
            ]}
            value={view}
            onValueChange={(v) => setView(v as MusicView)}
          />
        </div>
      </div>

      {/* Versteckte Datei-/Ordner-Inputs */}
      <input
        ref={filesInputRef}
        type="file"
        accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac,.aac"
        multiple
        hidden
        onChange={(e) => void handleImport(e, false)}
      />
      <input
        ref={folderInputRef}
        type="file"
        accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac,.aac"
        multiple
        hidden
        onChange={(e) => void handleImport(e, true)}
      />

      {view === 'player' && (
        <div className="bento" data-hi="music:player" data-hi-label="Musik-Player">
          {/* Now Playing Player */}
          <Glass className="bento-card span-2">
            <div className="bento-head">
              <span className="eyebrow">Musik-Player</span>
              <span className="hint nomargin">
                {tracks.length} Titel · {formatFileSize(totalSize)} lokal
              </span>
            </div>

            <div className="player-now">
              <div className="player-art" aria-hidden="true">
                <Music2 size={28} />
              </div>
              <div className="player-info">
                <strong>{audio.currentTrack ? audio.currentTrack.title : 'Kein Titel ausgewählt'}</strong>
                <span>
                  {audio.currentTrack
                    ? `${audio.currentTrack.artist} · ${audio.currentTrack.folder}`
                    : 'Wähle unten einen Titel oder füge MP3-Dateien / Ordner hinzu.'}
                </span>
              </div>
            </div>

            {audio.trackError && <div className="status-banner err">{audio.trackError}</div>}

            <TrackSeekBar disabled={!audio.currentTrack} />

            <div className="player-controls">
              <Button
                size="sm"
                variant={audio.shuffle ? 'filled' : 'glass'}
                icon={<Shuffle size={15} />}
                aria-label="Zufallswiedergabe"
                onClick={() => audioStore.toggleShuffle()}
              />
              <Button
                size="sm"
                icon={<SkipBack size={16} />}
                aria-label="Vorheriger Titel"
                disabled={!tracks.length && !audio.currentTrack}
                onClick={() => audioStore.prevTrack()}
              />
              <Button
                variant="filled"
                icon={audio.trackPlaying ? <Pause size={18} /> : <Play size={18} />}
                aria-label={audio.trackPlaying ? 'Pausieren' : 'Abspielen'}
                disabled={!audio.currentTrack && filteredTracks.length === 0 && tracks.length === 0}
                onClick={() => {
                  if (audio.currentTrack) {
                    audioStore.toggleTrackPlay()
                  } else {
                    const first = filteredTracks[0] ?? tracks[0]
                    if (first) void audioStore.playTrack(first, filteredTracks.length ? filteredTracks : tracks)
                  }
                }}
              >
                {audio.trackLoading ? 'Lädt…' : audio.trackPlaying ? 'Pause' : 'Abspielen'}
              </Button>
              <Button
                size="sm"
                icon={<SkipForward size={16} />}
                aria-label="Nächster Titel"
                disabled={!tracks.length && !audio.currentTrack}
                onClick={() => audioStore.nextTrack()}
              />
              <Button
                size="sm"
                variant={audio.repeat !== 'off' ? 'filled' : 'glass'}
                icon={audio.repeat === 'one' ? <Repeat1 size={15} /> : <Repeat size={15} />}
                aria-label={`Wiederholen: ${audio.repeat}`}
                onClick={() => audioStore.cycleRepeat()}
              />
            </div>

            <div className="focus-slider">
              <span style={{ textAlign: 'left', minWidth: 74, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Volume2 size={14} /> Pegel
              </span>
              <Slider
                aria-label="Player-Lautstärke"
                min={0}
                max={100}
                step={1}
                value={Math.round(audio.trackVolume * 100)}
                onValueChange={(v) => audioStore.setTrackVolume(v / 100)}
              />
              <span>{Math.round(audio.trackVolume * 100)}%</span>
            </div>
          </Glass>

          {/* Musik-Ordner & Import */}
          <Glass className="bento-card span-2">
            <div className="bento-head">
              <span className="eyebrow">Musik-Ordner & MP3-Import</span>
              <div className="bento-head-actions">
                <Button
                  size="sm"
                  variant="filled"
                  icon={<Upload size={14} />}
                  disabled={importing}
                  onClick={() => filesInputRef.current?.click()}
                >
                  {importing
                    ? importProgress
                      ? `Import ${importProgress.done}/${importProgress.total}…`
                      : 'Importiert…'
                    : 'MP3s wählen'}
                </Button>
                <Button
                  size="sm"
                  icon={<FolderOpen size={14} />}
                  disabled={importing}
                  onClick={() => folderInputRef.current?.click()}
                >
                  Ordner importieren
                </Button>
              </div>
            </div>

            <div className="folder-bar" role="tablist" aria-label="Musik-Ordner">
              <button
                type="button"
                className={`preset-chip${activeFolder === 'ALL' ? ' is-active' : ''}`}
                onClick={() => setActiveFolder('ALL')}
              >
                Alle ({tracks.length})
              </button>
              {allFolders.map((folder) => (
                <button
                  key={folder}
                  type="button"
                  className={`preset-chip${activeFolder === folder ? ' is-active' : ''}`}
                  onClick={() => setActiveFolder(folder)}
                >
                  {folder} ({folderCounts.get(folder) ?? 0})
                </button>
              ))}
            </div>

            <form className="quick-form" onSubmit={handleCreateFolder}>
              <Input
                placeholder="Neuen Ordner anlegen (z. B. Gym, Deutsch)…"
                value={newFolderName}
                onValueChange={setNewFolderName}
              />
              <Button type="submit" size="sm" icon={<FolderPlus size={14} />}>
                Ordner
              </Button>
              {activeFolder !== 'ALL' && !renamingFolder && (
                <>
                  <Button
                    size="sm"
                    onClick={() => {
                      setRenameDraft(activeFolder)
                      setRenamingFolder(true)
                    }}
                  >
                    Umbenennen
                  </Button>
                  <Button size="sm" destructive onClick={() => void handleDeleteActiveFolder()}>Löschen</Button>
                </>
              )}
            </form>

            {activeFolder !== 'ALL' && renamingFolder && (
              <form className="quick-form" onSubmit={(e) => void handleRenameActiveFolder(e)}>
                <Input
                  placeholder="Neuer Ordnername…"
                  value={renameDraft}
                  onValueChange={setRenameDraft}
                />
                <Button type="submit" size="sm" variant="filled">Speichern</Button>
                <Button size="sm" onClick={() => setRenamingFolder(false)}>Abbrechen</Button>
              </form>
            )}

            <Input
              type="search"
              placeholder="Titel, Interpret oder Ordner suchen…"
              value={trackSearch}
              onValueChange={setTrackSearch}
            />

            {loadingLib ? (
              <p className="empty">Lade lokale Musikbibliothek…</p>
            ) : filteredTracks.length === 0 ? (
              <p className="empty">
                {tracks.length === 0
                  ? 'Noch keine MP3s im Ordner. Tippe oben auf „MP3s wählen“ oder „Ordner importieren“ — alles bleibt 100% privat auf deinem Handy.'
                  : 'Keine passenden Titel in diesem Ordner gefunden.'}
              </p>
            ) : (
              <>
                <ul className="task-list scroll">
                  {visibleTracks.map((t) => {
                    const isCurrent = audio.currentTrack?.id === t.id
                    return (
                      <TrackRow
                        key={t.id}
                        track={t}
                        isCurrent={isCurrent}
                        isPlaying={isCurrent && audio.trackPlaying}
                        onPlayToggle={handleRowPlayToggle}
                        onMoveClick={setMoveTarget}
                        onDelete={(id) => void handleDeleteTrack(id)}
                      />
                    )
                  })}
                </ul>
                {filteredTracks.length > visibleCount && (
                  <button
                    type="button"
                    className="track-load-more"
                    onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  >
                    Weitere {Math.min(PAGE_SIZE, filteredTracks.length - visibleCount)} von {filteredTracks.length - visibleCount} Titeln anzeigen
                  </button>
                )}
              </>
            )}

            {moveTarget && (
              <div className="gp-overlay" role="dialog" aria-modal="true" aria-label="Ordner wählen" onClick={() => setMoveTarget(null)}>
                <div className="gp-sheet" onClick={(e) => e.stopPropagation()}>
                  <div className="gp-grab" aria-hidden="true" />
                  <div className="gp-head">
                    <strong>Verschieben: {moveTarget.title}</strong>
                    <button type="button" className="gp-icon-btn" aria-label="Schließen" onClick={() => setMoveTarget(null)}>
                      <X size={16} />
                    </button>
                  </div>
                  <div className="gp-list">
                    {folderItems.map((item) => {
                      const active = item.value === moveTarget.folder
                      return (
                        <button
                          key={item.value}
                          type="button"
                          className={`gp-option${active ? ' is-active' : ''}`}
                          onClick={() => {
                            const id = moveTarget.id
                            setMoveTarget(null)
                            if (!active) void handleMoveTrack(id, item.value)
                          }}
                        >
                          <span>{item.label}</span>
                          {active ? (
                            <span className="gp-check">
                              <Check size={14} />
                            </span>
                          ) : (
                            <span className="gp-radio" aria-hidden="true" />
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            )}

            <p className="hint nomargin">
              Datenschutz: Alle importierten MP3-Dateien werden ausschließlich lokal auf diesem Gerät gespeichert (IndexedDB) und niemals hochgeladen.
            </p>
          </Glass>
        </div>
      )}

      {view === 'sounds' && (
        <div className="bento">
          <Glass className="bento-card span-2">
            <div className="bento-head">
              <span className="eyebrow">Offline Fokus-Sounds</span>
              <div className="bento-head-actions">
                {activeSoundMeta && (
                  <Button
                    size="sm"
                    variant={audio.playing ? 'filled' : 'glass'}
                    icon={audio.playing ? <Pause size={14} /> : <Play size={14} />}
                    onClick={() => audioStore.togglePlay()}
                  >
                    {activeSoundMeta.label} {audio.playing ? 'pausieren' : 'abspielen'}
                  </Button>
                )}
                <span className="hint nomargin" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Volume2 size={14} /> {Math.round(audio.masterVolume * 100)}%
                </span>
              </div>
            </div>

            <div className="focus-slider">
              <span style={{ textAlign: 'left', minWidth: 74 }}>Lautstärke</span>
              <Slider
                aria-label="Gesamtlautstärke"
                min={0}
                max={100}
                step={1}
                value={Math.round(audio.masterVolume * 100)}
                onValueChange={(v) => audioStore.setMasterVolume(v / 100)}
              />
              <span>{Math.round(audio.masterVolume * 100)}%</span>
            </div>

            <div className="music-grid">
              {FOCUS_SOUNDS.map((sound) => {
                const isSelected = audio.activeSound === sound.id
                const isPlaying = isSelected && audio.playing
                return (
                  <div key={sound.id} className={`music-card${isPlaying ? ' is-playing' : ''}`}>
                    <div className="music-card-top">
                      <div className="music-card-meta">
                        <strong>{sound.label}</strong>
                        <span>{sound.subtitle}</span>
                      </div>
                      <Button
                        size="sm"
                        variant={isPlaying ? 'filled' : 'glass'}
                        icon={isPlaying ? <Pause size={14} /> : <Play size={14} />}
                        aria-label={isPlaying ? `${sound.label} pausieren` : `${sound.label} starten`}
                        onClick={() => audioStore.playSound(sound.id)}
                      />
                    </div>
                    <div className="focus-slider">
                      <span style={{ textAlign: 'left', minWidth: 42 }}>Pegel</span>
                      <Slider
                        aria-label={`${sound.label} Pegel`}
                        min={0}
                        max={100}
                        step={1}
                        value={Math.round((audio.levels[sound.id] ?? 0.5) * 100)}
                        onValueChange={(v) => audioStore.setSoundLevel(sound.id, v / 100)}
                      />
                      <span>{Math.round((audio.levels[sound.id] ?? 0.5) * 100)}%</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </Glass>
        </div>
      )}

      {view === 'playlists' && (
        <div className="bento">
          <Glass className="bento-card span-2">
            <div className="bento-head">
              <span className="eyebrow">Eigene Playlists</span>
              <span className="hint nomargin" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Headphones size={14} /> {playlists.length} gespeichert
              </span>
            </div>

            <form className="fin-form watch" onSubmit={handleAddPlaylist}>
              <Input
                placeholder="Playlist-URL (Spotify, Apple Music, YouTube…)"
                value={url}
                onValueChange={setUrl}
              />
              <Input
                placeholder="Name (optional)"
                value={title}
                onValueChange={setTitle}
              />
              <Button type="submit" variant="filled" icon={<Plus size={15} />}>
                Hinzufügen
              </Button>
            </form>

            {playlists.length === 0 ? (
              <p className="empty">
                Noch keine Playlist gespeichert. Füge oben einen Link von Spotify, Apple Music, YouTube oder YouTube Music ein.
              </p>
            ) : (
              <ul className="task-list">
                {playlists.map((item) => {
                  const embedUrl = toEmbedUrl(item.url, item.platform)
                  const isOpen = activeEmbedId === item.id
                  return (
                    <li key={item.id} className="playlist-item">
                      <div className="playlist-row">
                        <div className="pos-name">
                          <strong>{item.title}</strong>
                          <span>{PLATFORM_LABEL[item.platform]}</span>
                        </div>
                        <div className="bento-head-actions">
                          {embedUrl && (
                            <Button
                              size="sm"
                              variant={isOpen ? 'filled' : 'glass'}
                              onClick={() => setActiveEmbedId(isOpen ? null : item.id)}
                            >
                              {isOpen ? 'Player schließen' : 'Einbetten'}
                            </Button>
                          )}
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="glass-tag"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, textDecoration: 'none' }}
                          >
                            <ExternalLink size={12} /> Öffnen
                          </a>
                          <Button
                            size="sm"
                            icon={<Trash2 size={14} />}
                            aria-label="Playlist löschen"
                            onClick={() => {
                              if (activeEmbedId === item.id) setActiveEmbedId(null)
                              onRemovePlaylist(item.id)
                            }}
                          />
                        </div>
                      </div>
                      {isOpen && embedUrl && (
                        <iframe
                          src={embedUrl}
                          title={item.title}
                          className="playlist-embed"
                          loading="lazy"
                          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                          referrerPolicy="strict-origin-when-cross-origin"
                          sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
                        />
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </Glass>
        </div>
      )}
    </div>
  )
})

export default MusicTab
