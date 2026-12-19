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
      fill="none"
      stroke={color}
      strokeWidth={active ? 1.9 : 1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polygon points="12 3 2 8.5 12 14 22 8.5 12 3" fill={active ? color : 'none'} fillOpacity={active ? 0.24 : 0} />
      <path d="m2 13.5 10 5.5 10-5.5" />
      <path d="m2 18 10 5 10-5" />
    </svg>
  )
}
