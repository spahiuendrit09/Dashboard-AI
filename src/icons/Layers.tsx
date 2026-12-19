interface IconProps {
  size?: number
  active?: boolean
  color?: string
}

export function LayersIcon({ size = 20, active = false, color = 'currentColor' }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={active ? color : 'none'}
      stroke={color}
      strokeWidth={active ? 1.7 : 1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3l9 4.5-9 4.5-9-4.5z" />
      <path d="M3 12l9 4.5 9-4.5" fill="none" />
      <path d="M3 16.5l9 4.5 9-4.5" fill="none" />
    </svg>
  )
}
