import { memo } from 'react'
import { Button, Glass } from 'glisse'
import { Music2, Pause, Play, SkipBack, SkipForward, Volume2, X } from 'lucide-react'
import { audioStore, FOCUS_SOUNDS, useAudioState, useTrackProgress } from '../store/audioStore'

const MiniProgressLine = memo(function MiniProgressLine() {
  const { currentTime, duration } = useTrackProgress()
  const pct = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0
  return (
    <div className="mini-player-progress" aria-hidden="true">
      <i style={{ width: `${pct}%` }} />
    </div>
  )
})

interface MiniPlayerProps {
  onOpenMusic: () => void
  hidden?: boolean
  glassKey?: string
}

export const MiniPlayer = memo(function MiniPlayer({ onOpenMusic, hidden = false, glassKey }: MiniPlayerProps) {
  void glassKey
  const audio = useAudioState()
  if (hidden) return null

  if (audio.currentTrack) {
    return (
      <Glass className="mini-player has-progress" role="region" aria-label="Musik-Player">
        <MiniProgressLine />
        <button type="button" className="mini-player-meta" onClick={onOpenMusic}>
          <Music2 size={16} />
          <span>
            <strong>{audio.currentTrack.title}</strong>
            <small>{audio.currentTrack.folder}{audio.trackLoading ? ' · Lädt…' : audio.trackPlaying ? '' : ' · Pausiert'}</small>
          </span>
        </button>
        <div className="mini-player-actions">
          <Button
            size="sm"
            icon={<SkipBack size={13} />}
            aria-label="Vorheriger Titel"
            onClick={() => audioStore.prevTrack()}
          />
          <Button
            size="sm"
            variant="filled"
            icon={audio.trackPlaying ? <Pause size={14} /> : <Play size={14} />}
            aria-label={audio.trackPlaying ? 'Pausieren' : 'Abspielen'}
            onClick={() => audioStore.toggleTrackPlay()}
          />
          <Button
            size="sm"
            icon={<SkipForward size={13} />}
            aria-label="Nächster Titel"
            onClick={() => audioStore.nextTrack()}
          />
          <Button
            size="sm"
            icon={<X size={14} />}
            aria-label="Player schließen"
            onClick={() => audioStore.stopTrack()}
          />
        </div>
      </Glass>
    )
  }

  if (!audio.activeSound) return null
  const meta = FOCUS_SOUNDS.find((s) => s.id === audio.activeSound)
  if (!meta) return null

  return (
    <Glass className="mini-player" role="region" aria-label="Fokus-Audio Steuerung">
      <button type="button" className="mini-player-meta" onClick={onOpenMusic}>
        <Volume2 size={16} />
        <span>
          <strong>{meta.label}</strong>
          <small>{audio.playing ? 'Läuft' : 'Pausiert'}</small>
        </span>
      </button>
      <div className="mini-player-actions">
        <Button
          size="sm"
          variant="filled"
          icon={audio.playing ? <Pause size={14} /> : <Play size={14} />}
          aria-label={audio.playing ? 'Pausieren' : 'Abspielen'}
          onClick={() => audioStore.togglePlay()}
        />
        <Button
          size="sm"
          icon={<X size={14} />}
          aria-label="Audio schließen"
          onClick={() => audioStore.stop()}
        />
      </div>
    </Glass>
  )
})
