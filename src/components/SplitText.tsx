import { memo, useMemo } from 'react'

interface SplitTextProps {
  text: string
  className?: string
  delay?: number
  duration?: number
  ease?: string
  splitType?: 'chars' | 'words' | 'lines'
  from?: { opacity?: number; y?: number }
  to?: { opacity?: number; y?: number }
  textAlign?: 'left' | 'center' | 'right'
  tag?: 'h1' | 'h2' | 'h3' | 'p' | 'span'
}

const SplitText = memo(function SplitText({
  text,
  className = '',
  textAlign = 'left',
  tag: Tag = 'span',
}: SplitTextProps) {
  const style = useMemo(() => ({ textAlign }), [textAlign])
  return (
    <Tag className={className} style={style}>
      {text}
    </Tag>
  )
})

export default SplitText
