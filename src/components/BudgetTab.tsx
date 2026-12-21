import { memo, useMemo, useState, type FormEvent } from 'react'
import { Button, Glass, Input, Progress, SegmentedControl } from 'glisse'
import { GlassSelect } from './GlassPickers'
import { Plus, Trash2, Wallet } from 'lucide-react'
import type { BudgetCategory, BudgetEntry } from '../types'
import { todayStr } from '../utils/storage'
import { hapticSuccess, hapticTap } from '../utils/haptics'

const CATEGORIES: { value: BudgetCategory; label: string }[] = [
  { value: 'essen', label: 'Essen' },
  { value: 'schule', label: 'Schule' },
  { value: 'freizeit', label: 'Freizeit' },
  { value: 'technik', label: 'Technik' },
  { value: 'sparen', label: 'Sparen' },
  { value: 'sonstiges', label: 'Sonstiges' },
]

const CAT_LABEL: Record<BudgetCategory, string> = {
  essen: 'Essen',
  schule: 'Schule',
  freizeit: 'Freizeit',
  technik: 'Technik',
  sparen: 'Sparen',
  sonstiges: 'Sonstiges',
}

const QUICK_AMOUNTS = [5, 10, 20, 50]

interface BudgetTabProps {
  entries: BudgetEntry[]
  monthlyLimit: number
  currency: 'EUR' | 'USD'
  onAdd: (entry: Omit<BudgetEntry, 'id' | 'createdAt'>) => void
  onRemove: (id: string) => void
  onLimitChange: (limit: number) => void
}

export default memo(function BudgetTab({
  entries,
  monthlyLimit,
  currency,
  onAdd,
  onRemove,
  onLimitChange,
}: BudgetTabProps) {
  const [type, setType] = useState<'out' | 'in'>('out')
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState<BudgetCategory>('essen')
  const [limitDraft, setLimitDraft] = useState(monthlyLimit > 0 ? String(monthlyLimit) : '')

  const fmt = (n: number) =>
    new Intl.NumberFormat('de-AT', { style: 'currency', currency, maximumFractionDigits: 2 }).format(n)

  const monthKey = todayStr().slice(0, 7)
  const monthLabel = new Date().toLocaleDateString('de-AT', { month: 'long', year: 'numeric' })

  const stats = useMemo(() => {
    const current = entries.filter((e) => e.date.startsWith(monthKey))
    let totalIn = 0
    let totalOut = 0
    const byCat: Partial<Record<BudgetCategory, number>> = {}
    for (const e of current) {
      if (e.type === 'in') totalIn += e.amount
      else {
        totalOut += e.amount
        byCat[e.category] = (byCat[e.category] ?? 0) + e.amount
      }
    }
    const net = totalIn - totalOut
    const limitLeft = monthlyLimit > 0 ? monthlyLimit - totalOut : null
    const limitPct = monthlyLimit > 0 ? Math.min(100, (totalOut / monthlyLimit) * 100) : 0
    const catRows = Object.entries(byCat)
      .map(([k, v]) => ({ category: k as BudgetCategory, value: v ?? 0 }))
      .sort((a, b) => b.value - a.value)
    return { current, totalIn, totalOut, net, limitLeft, limitPct, catRows }
  }, [entries, monthKey, monthlyLimit])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const parsed = Number(amount.replace(',', '.'))
    if (!Number.isFinite(parsed) || parsed <= 0) return
    const cleanTitle = title.trim() || (type === 'in' ? 'Einnahme' : CAT_LABEL[category])
    onAdd({
      type,
      amount: Math.round(parsed * 100) / 100,
      title: cleanTitle,
      category,
      date: todayStr(),
    })
    hapticSuccess()
    setTitle('')
    setAmount('')
  }

  return (
    <div className="bento" data-hi="tools:budget" data-hi-label="Budget-Tracker">
      <Glass className="bento-card span-2">
        <div className="bento-head">
          <span className="eyebrow"><Wallet size={13} style={{ verticalAlign: -2 }} /> {monthLabel}</span>
          <span className="hint nomargin">100 % lokal</span>
        </div>

        <div className="stat-row">
          <div className="stat-tile is-flat">
            <span className="stat-label">Einnahmen</span>
            <strong className="stat-value up">{fmt(stats.totalIn)}</strong>
          </div>
          <div className="stat-tile is-flat">
            <span className="stat-label">Ausgaben</span>
            <strong className="stat-value down">{fmt(stats.totalOut)}</strong>
          </div>
          <div className="stat-tile is-flat">
            <span className="stat-label">{monthlyLimit > 0 ? 'Limit übrig' : 'Bilanz'}</span>
            <strong className={`stat-value ${(stats.limitLeft ?? stats.net) >= 0 ? 'up' : 'down'}`}>
              {fmt(stats.limitLeft ?? stats.net)}
            </strong>
          </div>
        </div>

        {monthlyLimit > 0 && (
          <div style={{ display: 'grid', gap: 6 }}>
            <div className="bento-head">
              <span className="hint nomargin">Monatslimit: {fmt(monthlyLimit)}</span>
              <span className="hint nomargin">{Math.round(stats.limitPct)} % verbraucht</span>
            </div>
            <Progress value={stats.limitPct} />
          </div>
        )}
      </Glass>

      <Glass className="bento-card">
        <div className="bento-head">
          <span className="eyebrow">Eintrag hinzufügen</span>
        </div>
        <form className="editor-form" onSubmit={submit}>
          <SegmentedControl
            items={[
              { value: 'out', label: 'Ausgabe' },
              { value: 'in', label: 'Einnahme' },
            ]}
            value={type}
            onValueChange={(v) => {
              hapticTap()
              setType(v as 'out' | 'in')
            }}
          />
          <div className="quick-amounts">
            {QUICK_AMOUNTS.map((val) => (
              <button
                key={val}
                type="button"
                className="quick-amt-chip"
                onClick={() => {
                  hapticTap()
                  setAmount(String(val))
                }}
              >
                {val} {currency === 'USD' ? '$' : '€'}
              </button>
            ))}
          </div>
          <div className="calc-grid">
            <Input
              inputMode="decimal"
              placeholder="Betrag"
              value={amount}
              onValueChange={setAmount}
            />
            <GlassSelect
              aria-label="Kategorie"
              items={CATEGORIES}
              value={category}
              onValueChange={(v) => setCategory(v as BudgetCategory)}
            />
          </div>
          <Input
            placeholder={type === 'in' ? 'z. B. Taschengeld, Job…' : 'z. B. Essen, Bus, Kino…'}
            value={title}
            onValueChange={setTitle}
          />
          <Button type="submit" variant="filled" icon={<Plus size={15} />}>
            Speichern
          </Button>
        </form>
      </Glass>

      <Glass className="bento-card">
        <div className="bento-head">
          <span className="eyebrow">Monatslimit &amp; Kategorien</span>
        </div>
        <form
          className="quick-form"
          onSubmit={(e) => {
            e.preventDefault()
            const v = Number(limitDraft.replace(',', '.'))
            onLimitChange(Number.isFinite(v) && v > 0 ? Math.round(v) : 0)
            hapticSuccess()
          }}
        >
          <Input
            inputMode="decimal"
            placeholder="Limit (z. B. 200)"
            value={limitDraft}
            onValueChange={setLimitDraft}
          />
          <Button type="submit" size="sm">Setzen</Button>
        </form>

        {stats.catRows.length === 0 ? (
          <p className="hint nomargin">Noch keine Ausgaben diesen Monat.</p>
        ) : (
          <div className="budget-cat-bars">
            {stats.catRows.map((row) => (
              <div key={row.category} className="budget-cat-bar">
                <span>{CAT_LABEL[row.category]}</span>
                <div className="budget-cat-track">
                  <div
                    className="budget-cat-fill"
                    style={{ width: `${stats.totalOut > 0 ? Math.max(4, (row.value / stats.totalOut) * 100) : 0}%` }}
                  />
                </div>
                <span className="budget-cat-val">{fmt(row.value)}</span>
              </div>
            ))}
          </div>
        )}
      </Glass>

      <Glass className="bento-card span-2">
        <div className="bento-head">
          <span className="eyebrow">Buchungen ({stats.current.length})</span>
        </div>
        {stats.current.length === 0 ? (
          <p className="empty">Noch keine Einträge in diesem Monat.</p>
        ) : (
          <ul className="budget-list">
            {stats.current.slice(0, 30).map((entry) => (
              <li key={entry.id} className="budget-row">
                <div className="budget-row-meta">
                  <strong>{entry.title}</strong>
                  <span>{CAT_LABEL[entry.category]} · {entry.date.split('-').reverse().slice(0, 2).join('.')}.</span>
                </div>
                <div className="budget-row-right">
                  <span className={`budget-amount ${entry.type === 'in' ? 'is-in' : 'is-out'}`}>
                    {entry.type === 'in' ? '+' : '−'}{fmt(entry.amount)}
                  </span>
                  <Button
                    size="sm"
                    icon={<Trash2 size={14} />}
                    aria-label="Buchung löschen"
                    onClick={() => onRemove(entry.id)}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Glass>
    </div>
  )
})
