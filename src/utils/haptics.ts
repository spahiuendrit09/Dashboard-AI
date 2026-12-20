let hapticsEnabled = true

export function setHapticsEnabled(enabled: boolean) {
  hapticsEnabled = enabled
}

function vibrate(pattern: number | number[]) {
  if (!hapticsEnabled) return
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern)
    }
  } catch {
    /* ignore unsupported environments */
  }
}

export function hapticTap() {
  vibrate(10)
}

export function hapticSuccess() {
  vibrate([12, 35, 16])
}

export function hapticError() {
  vibrate([22, 40, 22])
}
