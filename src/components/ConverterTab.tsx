import { memo, useMemo, useState } from 'react'
import { Glass, Input, SegmentedControl } from 'glisse'
import { GlassSelect } from './GlassPickers'
import { hapticTap } from '../utils/haptics'

type ConvMode = 'discount' | 'units' | 'grade'
type UnitGroup = 'length' | 'mass' | 'temp' | 'data'

const UNIT_FACTORS: Record<Exclude<UnitGroup, 'temp'>, { label: string; units: { value: string; label: string; toBase: number }[] }> = {
  length: {
    label: 'Länge',
    units: [
      { value: 'm', label: 'Meter (m)', toBase: 1 },
      { value: 'km', label: 'Kilometer (km)', toBase: 1000 },
      { value: 'cm', label: 'Zentimeter (cm)', toBase: 0.01 },
      { value: 'mi', label: 'Meile (mi)', toBase: 1609.344 },
      { value: 'in', label: 'Zoll (in)', toBase: 0.0254 },
    ],
  },
  mass: {
    label: 'Gewicht',
    units: [
      { value: 'kg', label: 'Kilogramm (kg)', toBase: 1 },
      { value: 'g', label: 'Gramm (g)', toBase: 0.001 },
      { value: 't', label: 'Tonne (t)', toBase: 1000 },
      { value: 'lb', label: 'Pfund (lb)', toBase: 0.453592 },
    ],
  },
  data: {
    label: 'Daten',
    units: [
      { value: 'MB', label: 'Megabyte (MB)', toBase: 1 },
      { value: 'GB', label: 'Gigabyte (GB)', toBase: 1024 },
      { value: 'TB', label: 'Terabyte (TB)', toBase: 1024 * 1024 },
      { value: 'KB', label: 'Kilobyte (KB)', toBase: 1 / 1024 },
    ],
  },
}

const numDe = (v: string) => {
  const n = Number(v.replace(',', '.'))
  return Number.isFinite(n) ? n : 0
}

const fmtDe = (n: number, max = 3) =>
  new Intl.NumberFormat('de-AT', { maximumFractionDigits: max }).format(n)

function pctToAtGrade(pct: number): string {
  if (pct >= 88) return '1 (Sehr gut)'
  if (pct >= 75) return '2 (Gut)'
  if (pct >= 63) return '3 (Befriedigend)'
  if (pct >= 50) return '4 (Genügend)'
  return '5 (Nicht genügend)'
}

function pctToPoints15(pct: number): number {
  if (pct >= 95) return 15
  if (pct >= 90) return 14
  if (pct >= 85) return 13
  if (pct >= 80) return 12
  if (pct >= 75) return 11
  if (pct >= 70) return 10
  if (pct >= 65) return 9
  if (pct >= 60) return 8
  if (pct >= 55) return 7
  if (pct >= 50) return 6
  if (pct >= 45) return 5
  if (pct >= 40) return 4
  if (pct >= 33) return 3
  if (pct >= 27) return 2
  if (pct >= 20) return 1
  return 0
}

export default memo(function ConverterTab() {
  const [mode, setMode] = useState<ConvMode>('discount')

  // Rabatt & Trinkgeld
  const [price, setPrice] = useState('50')
  const [discount, setDiscount] = useState('20')
  const [tip, setTip] = useState('0')

  // Einheiten
  const [group, setGroup] = useState<UnitGroup>('length')
  const [unitVal, setUnitVal] = useState('1')
  const [fromUnit, setFromUnit] = useState('km')
  const [toUnit, setToUnit] = useState('m')

  // Schul-Punkte
  const [points, setPoints] = useState('34')
  const [maxPoints, setMaxPoints] = useState('40')

  const discRes = useMemo(() => {
    const p = Math.max(0, numDe(price))
    const d = Math.max(0, Math.min(100, numDe(discount)))
    const t = Math.max(0, Math.min(100, numDe(tip)))
    const saved = p * (d / 100)
    const afterDisc = p - saved
    const tipVal = afterDisc * (t / 100)
    return { saved, afterDisc, tipVal, final: afterDisc + tipVal }
  }, [price, discount, tip])

  const unitRes = useMemo(() => {
    const v = numDe(unitVal)
    if (group === 'temp') {
      if (fromUnit === toUnit) return v
      const c = fromUnit === 'F' ? ((v - 32) * 5) / 9 : fromUnit === 'K' ? v - 273.15 : v
      if (toUnit === 'F') return (c * 9) / 5 + 32
      if (toUnit === 'K') return c + 273.15
      return c
    }
    const list = UNIT_FACTORS[group].units
    const f = list.find((u) => u.value === fromUnit) ?? list[0]
    const t = list.find((u) => u.value === toUnit) ?? list[1] ?? list[0]
    return (v * f.toBase) / t.toBase
  }, [group, unitVal, fromUnit, toUnit])

  const gradeRes = useMemo(() => {
    const mx = Math.max(0.01, numDe(maxPoints))
    const pt = Math.max(0, numDe(points))
    const pct = Math.min(100, (pt / mx) * 100)
    return { pct, gradeAt: pctToAtGrade(pct), points15: pctToPoints15(pct) }
  }, [points, maxPoints])

  const unitItems =
    group === 'temp'
      ? [
          { value: 'C', label: 'Celsius (°C)' },
          { value: 'F', label: 'Fahrenheit (°F)' },
          { value: 'K', label: 'Kelvin (K)' },
        ]
      : UNIT_FACTORS[group].units.map((u) => ({ value: u.value, label: u.label }))

  const switchGroup = (next: UnitGroup) => {
    hapticTap()
    setGroup(next)
    if (next === 'temp') {
      setFromUnit('C')
      setToUnit('F')
    } else if (next === 'length') {
      setFromUnit('km')
      setToUnit('m')
    } else if (next === 'mass') {
      setFromUnit('kg')
      setToUnit('g')
    } else {
      setFromUnit('GB')
      setToUnit('MB')
    }
  }

  return (
    <div className="bento" data-hi="tools:converter" data-hi-label="Umrechner">
      <Glass className="bento-card span-2">
        <div className="scroll-seg">
          <SegmentedControl
            items={[
              { value: 'discount', label: 'Rabatt & Tipp' },
              { value: 'units', label: 'Einheiten' },
              { value: 'grade', label: 'Noten-Punkte' },
            ]}
            value={mode}
            onValueChange={(v) => {
              hapticTap()
              setMode(v as ConvMode)
            }}
          />
        </div>

        {mode === 'discount' && (
          <div style={{ display: 'grid', gap: 12 }}>
            <div className="calc-grid">
              <Input inputMode="decimal" placeholder="Preis (€)" value={price} onValueChange={setPrice} />
              <Input inputMode="decimal" placeholder="Rabatt (%)" value={discount} onValueChange={setDiscount} />
              <Input inputMode="decimal" placeholder="Trinkgeld (%)" value={tip} onValueChange={setTip} />
            </div>
            <div className="quick-amounts">
              {[10, 15, 20, 25, 30, 50].map((d) => (
                <button key={d} type="button" className="quick-amt-chip" onClick={() => setDiscount(String(d))}>
                  −{d} %
                </button>
              ))}
            </div>
            <div className="conv-result-box">
              <span>Endpreis</span>
              <strong>{fmtDe(discRes.final, 2)} €</strong>
              <span style={{ textTransform: 'none', fontSize: '0.82rem' }}>
                Gespart: {fmtDe(discRes.saved, 2)} €{discRes.tipVal > 0 ? ` · Trinkgeld: ${fmtDe(discRes.tipVal, 2)} €` : ''}
              </span>
            </div>
          </div>
        )}

        {mode === 'units' && (
          <div style={{ display: 'grid', gap: 12 }}>
            <div className="scroll-seg">
              <SegmentedControl
                items={[
                  { value: 'length', label: 'Länge' },
                  { value: 'mass', label: 'Gewicht' },
                  { value: 'temp', label: 'Temp.' },
                  { value: 'data', label: 'Daten' },
                ]}
                value={group}
                onValueChange={(v) => switchGroup(v as UnitGroup)}
              />
            </div>
            <div className="calc-grid">
              <Input inputMode="decimal" placeholder="Wert" value={unitVal} onValueChange={setUnitVal} />
              <GlassSelect aria-label="Von" items={unitItems} value={fromUnit} onValueChange={setFromUnit} />
              <GlassSelect aria-label="Nach" items={unitItems} value={toUnit} onValueChange={setToUnit} />
            </div>
            <div className="conv-result-box">
              <span>Ergebnis</span>
              <strong>{fmtDe(unitRes, 4)} {toUnit}</strong>
            </div>
          </div>
        )}

        {mode === 'grade' && (
          <div style={{ display: 'grid', gap: 12 }}>
            <div className="calc-grid">
              <Input inputMode="decimal" placeholder="Erreichte Punkte" value={points} onValueChange={setPoints} />
              <Input inputMode="decimal" placeholder="Max. Punkte" value={maxPoints} onValueChange={setMaxPoints} />
            </div>
            <div className="conv-result-box">
              <span>{fmtDe(gradeRes.pct, 1)} %</span>
              <strong>{gradeRes.gradeAt}</strong>
              <span style={{ textTransform: 'none', fontSize: '0.82rem' }}>
                Oberstufe: {gradeRes.points15} / 15 Punkte
              </span>
            </div>
          </div>
        )}
      </Glass>
    </div>
  )
})
