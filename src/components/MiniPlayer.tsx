import { memo } from 'react'
import { Button, Glass } from 'glisse'
import { Pause, Play, Volume2, X } from 'lucide-react'
import { audioStore, FOCUS_SOUNDS, useAudioState } from '../store/audioStore'

interface MiniPlayerProps {
  onOpenMusic: () => void
  hidden?: boolean
}

export const MiniPlayer = memo(function MiniPlayer({ onOpenMusic, hidden = false }: MiniPlayerProps) {
  const audio = useAudioState()
  if (hidden || !audio.activeSound) return null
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
