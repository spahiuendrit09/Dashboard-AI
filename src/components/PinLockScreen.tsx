import { memo, useState, type FormEvent } from 'react'
import { Button, Glass, Input } from 'glisse'
import { Lock, Users } from 'lucide-react'
import { profileStore, useProfileState } from '../store/profileStore'

export const PinLockScreen = memo(function PinLockScreen() {
  const { profiles, activeId } = useProfileState()
  const active = profiles.find((p) => p.id === activeId) ?? profiles[0]
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleUnlock = async (e: FormEvent) => {
    e.preventDefault()
    if (!pin.trim()) return
    setBusy(true)
    setError('')
    const ok = await profileStore.verifyAndUnlock(pin, active.id)
    setBusy(false)
    if (!ok) {
      setError('Falscher PIN — bitte erneut versuchen.')
      setPin('')
    }
  }

  return (
    <div className="app-shell fx-lite">
      <div className="silk-backdrop">
        <div className="silk-static" />
        <div className="backdrop-vignette" />
      </div>

      <main className="main-stage" style={{ alignItems: 'center' }}>
        <Glass className="glass-panel lock-card">
          <div className="lock-avatar" style={{ background: active.color }}>
            <Lock size={24} />
          </div>
          <h1 className="panel-title" style={{ fontSize: '1.8rem', marginTop: 8 }}>{active.name}</h1>
          <p className="panel-subtitle" style={{ marginBottom: 18 }}>
            Dieser Bereich ist geschützt. Gib deinen PIN ein, um deine privaten Daten zu öffnen.
          </p>

          <form className="editor-form" onSubmit={(e) => void handleUnlock(e)} style={{ width: '100%' }}>
            <Input
              type="password"
              inputMode="numeric"
              autoFocus
              placeholder="PIN eingeben"
              aria-label="PIN eingeben"
              value={pin}
              onValueChange={(v) => {
                setPin(v)
                if (error) setError('')
              }}
            />
            {error && <div className="status-banner err">{error}</div>}
            <Button type="submit" variant="filled" disabled={busy || pin.trim().length < 4}>
              {busy ? 'Prüfe…' : 'Entsperren'}
            </Button>
          </form>

          {profiles.length > 1 && (
            <div className="lock-switch">
              <span className="eyebrow" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Users size={13} /> Anderes Profil öffnen
              </span>
              <div className="chip-row" style={{ justifyContent: 'center' }}>
                {profiles
                  .filter((p) => p.id !== active.id)
                  .map((p) => (
                    <Button
                      key={p.id}
                      size="sm"
                      onClick={() => {
                        setPin('')
                        setError('')
                        profileStore.switchProfile(p.id)
                      }}
                    >
                      {p.name}{p.pinHash ? ' 🔒' : ''}
                    </Button>
                  ))}
              </div>
            </div>
          )}
        </Glass>
      </main>
    </div>
  )
})
