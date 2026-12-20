import { memo, useState, type FormEvent } from 'react'
import { Button, Input, Modal } from 'glisse'
import { Lock, LockOpen, Plus, ShieldCheck, Trash2, UserCheck } from 'lucide-react'
import {
  DEFAULT_PROFILE_ID,
  PROFILE_COLORS,
  profileStore,
  useProfileState,
} from '../store/profileStore'
import { deleteMusicDatabase } from '../utils/musicDb'

interface ProfileModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onNotify: (msg: string) => void
  onBeforeSwitch: () => void
}

export const ProfileModal = memo(function ProfileModal({
  open,
  onOpenChange,
  onNotify,
  onBeforeSwitch,
}: ProfileModalProps) {
  const { profiles, activeId } = useProfileState()
  const active = profiles.find((p) => p.id === activeId) ?? profiles[0]

  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState(PROFILE_COLORS[1])
  const [newPin, setNewPin] = useState('')

  const [renameVal, setRenameVal] = useState('')
  const [pinDraft, setPinDraft] = useState('')

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault()
    const clean = newName.trim()
    if (!clean) return onNotify('Bitte einen Profilnamen eingeben.')
    if (newPin.trim() && newPin.trim().length < 4) {
      return onNotify('PIN muss mindestens 4 Stellen haben.')
    }
    onBeforeSwitch()
    await profileStore.createProfile(clean, newColor, newPin.trim() || undefined)
    setNewName('')
    setNewPin('')
    onOpenChange(false)
    onNotify(`Profil „${clean}“ erstellt & aktiviert.`)
  }

  const handleSwitch = (id: string) => {
    if (id === activeId) return
    onBeforeSwitch()
    profileStore.switchProfile(id)
    onOpenChange(false)
  }

  const handleRename = (e: FormEvent) => {
    e.preventDefault()
    const clean = renameVal.trim()
    if (!clean) return
    profileStore.updateProfile(active.id, { name: clean })
    setRenameVal('')
    onNotify(`Profil umbenannt in „${clean}“.`)
  }

  const handleSavePin = async (e: FormEvent) => {
    e.preventDefault()
    if (pinDraft.trim().length < 4) {
      return onNotify('Bitte mindestens 4 Ziffern/Zeichen für den PIN eingeben.')
    }
    await profileStore.setProfilePin(active.id, pinDraft.trim())
    setPinDraft('')
    onNotify('PIN-Schutz gespeichert.')
  }

  const handleRemovePin = async () => {
    await profileStore.setProfilePin(active.id, null)
    onNotify('PIN-Schutz entfernt.')
  }

  const handleDelete = async (id: string, name: string) => {
    if (id === DEFAULT_PROFILE_ID) return
    if (id === activeId) onBeforeSwitch()
    await deleteMusicDatabase(id)
    profileStore.deleteProfile(id)
    onNotify(`Profil „${name}“ inklusive aller Daten gelöscht.`)
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Profile & Datenschutz"
      footer={
        <>
          {active.pinHash && (
            <Button
              icon={<Lock size={14} />}
              onClick={() => {
                onBeforeSwitch()
                profileStore.lock()
                onOpenChange(false)
              }}
            >
              Jetzt sperren
            </Button>
          )}
          <Button variant="filled" onClick={() => onOpenChange(false)}>Fertig</Button>
        </>
      }
    >
      <div className="editor-form">
        <div className="status-banner ok" style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <ShieldCheck size={18} style={{ flex: 'none', marginTop: 2 }} />
          <span>
            Jedes Profil hat seinen eigenen abgeschotteten Bereich (Aufgaben, Notizen, Kalender, Prüfungen, Depot, API-Keys & MP3-Ordner). Kein Nutzer sieht Daten eines anderen.
          </span>
        </div>

        <span className="eyebrow group" style={{ marginTop: 4 }}>Vorhandene Profile</span>
        <ul className="task-list">
          {profiles.map((p) => {
            const isActive = p.id === activeId
            return (
              <li key={p.id} className="studio-item">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <span
                    className="profile-dot"
                    style={{ background: p.color }}
                    aria-hidden="true"
                  >
                    {p.name.slice(0, 1).toUpperCase()}
                  </span>
                  <div className="studio-item-meta">
                    <strong>{p.name}{p.pinHash ? ' 🔒' : ''}</strong>
                    <span>{isActive ? 'Aktives Profil' : 'Getrennter Speicherbereich'}</span>
                  </div>
                </div>
                <div className="bento-head-actions">
                  {isActive ? (
                    <span className="due-chip soon" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <UserCheck size={12} /> Aktiv
                    </span>
                  ) : (
                    <Button size="sm" variant="filled" onClick={() => handleSwitch(p.id)}>
                      Wechseln
                    </Button>
                  )}
                  {p.id !== DEFAULT_PROFILE_ID && (
                    <Button
                      size="sm"
                      icon={<Trash2 size={14} />}
                      aria-label={`Profil ${p.name} löschen`}
                      onClick={() => void handleDelete(p.id, p.name)}
                    />
                  )}
                </div>
              </li>
            )
          })}
        </ul>

        <span className="eyebrow group">Aktives Profil anpassen ({active.name})</span>
        <form className="quick-form" onSubmit={handleRename}>
          <Input
            placeholder="Neuer Name…"
            value={renameVal}
            onValueChange={setRenameVal}
          />
          <Button type="submit" size="sm">Umbenennen</Button>
        </form>

        <form className="quick-form" onSubmit={(e) => void handleSavePin(e)}>
          <Input
            type="password"
            inputMode="numeric"
            placeholder={active.pinHash ? 'Neuen PIN setzen (min. 4)' : 'Optionalen PIN setzen (min. 4)'}
            value={pinDraft}
            onValueChange={setPinDraft}
          />
          <Button type="submit" size="sm" icon={<Lock size={14} />}>PIN</Button>
          {active.pinHash && (
            <Button size="sm" icon={<LockOpen size={14} />} onClick={() => void handleRemovePin()}>
              Aus
            </Button>
          )}
        </form>

        <span className="eyebrow group">Neues Profil für anderen Nutzer anlegen</span>
        <form className="note-form" style={{ marginBottom: 0 }} onSubmit={(e) => void handleCreate(e)}>
          <Input
            placeholder="Name (z. B. Alex, Gast, Schule)"
            value={newName}
            onValueChange={setNewName}
          />
          <Input
            type="password"
            inputMode="numeric"
            placeholder="PIN optional (min. 4 Ziffern)"
            value={newPin}
            onValueChange={setNewPin}
          />
          <div className="accent-row">
            {PROFILE_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                className="swatch"
                style={{
                  background: hex,
                  outline: newColor === hex ? '2px solid #fff' : 'none',
                  outlineOffset: 2,
                }}
                aria-label={`Farbe ${hex}`}
                onClick={() => setNewColor(hex)}
              />
            ))}
          </div>
          <Button type="submit" variant="filled" icon={<Plus size={15} />}>
            Profil erstellen & öffnen
          </Button>
        </form>
      </div>
    </Modal>
  )
})
