import { useEffect, useState } from 'react'

interface SplitTextProps {
  text: string
  className?: string
  delay?: number
}

export default function SplitText({ text, className = '', delay = 22 }: SplitTextProps) {
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) {
      setShown(true)
      return
    }
    setShown(false)
    const id = requestAnimationFrame(() => {
      requestAnimationFrame(() => setShown(true))
    })
    return () => cancelAnimationFrame(id)
  }, [text])

  return (
    <span className={className} aria-label={text}>
      {Array.from(text).map((char, i) => (
        <span
          key={`${text}-${i}`}
          aria-hidden="true"
          style={{
            display: 'inline-block',
            opacity: shown ? 1 : 0,
            transform: shown ? 'translateY(0)' : 'translateY(0.32em)',
            transition: `opacity 0.45s cubic-bezier(0.22, 1, 0.36, 1) ${i * delay}ms, transform 0.5s cubic-bezier(0.22, 1, 0.36, 1) ${i * delay}ms`,
            whiteSpace: char === ' ' ? 'pre' : undefined,
          }}
        >
          {char}
        </span>
      ))}
    </span>
  )
}
