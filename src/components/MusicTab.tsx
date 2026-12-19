import { memo, useMemo, useState, type FormEvent } from 'react'
import { Button, Glass, Input, Slider } from 'glisse'
import { ExternalLink, Headphones, Pause, Play, Plus, Trash2, Volume2 } from 'lucide-react'
import SplitText from './SplitText'
import { audioStore, FOCUS_SOUNDS, useAudioState } from '../store/audioStore'
import type { MusicPlatform, PlaylistItem } from '../types'
import { uid } from '../utils/storage'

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

interface MusicTabProps {
  playlists: PlaylistItem[]
  onAddPlaylist: (item: PlaylistItem) => void
  onRemovePlaylist: (id: string) => void
  onNotify: (msg: string) => void
}

const MusicTab = memo(function MusicTab({
  playlists,
  onAddPlaylist,
  onRemovePlaylist,
  onNotify,
}: MusicTabProps) {
  const audio = useAudioState()
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [activeEmbedId, setActiveEmbedId] = useState<string | null>(null)

  const handleAdd = (e: FormEvent) => {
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

  return (
    <div className="glass-panel">
      <div className="home-hero-top">
        <span className="pill-badge">Offline & Playlists</span>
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
      </div>

      <SplitText text="Musik & Fokus" className="panel-title" tag="h1" />
      <p className="panel-subtitle">
        Offline-Fokus-Sounds laufen beim Tab-Wechsel weiter. Eigene Playlists werden erst beim Antippen geladen.
      </p>

      <div className="bento">
        <Glass className="bento-card span-2">
          <div className="bento-head">
            <span className="eyebrow">Offline Fokus-Sounds</span>
            <span className="hint nomargin" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Volume2 size={14} /> {Math.round(audio.masterVolume * 100)}%
            </span>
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

        <Glass className="bento-card span-2">
          <div className="bento-head">
            <span className="eyebrow">Eigene Playlists</span>
            <span className="hint nomargin" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Headphones size={14} /> {playlists.length} gespeichert
            </span>
          </div>

          <form className="fin-form watch" onSubmit={handleAdd}>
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
    </div>
  )
})

export default MusicTab
