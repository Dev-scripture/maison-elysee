import type { ReactElement, SVGProps } from 'react'

const paths: Record<string, ReactElement> = {
  arrowRight: <path d="M3 10h14M11 4l6 6-6 6" />,
  arrowLeft: <path d="M17 10H3M9 4l-6 6 6 6" />,
  arrowUpRight: <path d="M5 15 15 5M7 5h8v8" />,
  chevronDown: <path d="m4 7 6 6 6-6" />,
  chevronRight: <path d="m7 4 6 6-6 6" />,
  close: <path d="M4 4l12 12M16 4 4 16" />,
  check: <path d="m3 10 4.5 4.5L17 5" />,
  plus: <path d="M10 3v14M3 10h14" />,
  minus: <path d="M3 10h14" />,
  lock: (
    <>
      <rect x="4" y="9" width="12" height="8" rx="1" />
      <path d="M7 9V6.5a3 3 0 0 1 6 0V9" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="14" height="12" rx="1" />
      <path d="M3 8.5h14M7 3v4M13 3v4" />
    </>
  ),
  users: (
    <>
      <circle cx="8" cy="7" r="3" />
      <path d="M2.5 17c.6-3 2.7-4.5 5.5-4.5s4.9 1.5 5.5 4.5M14 5.2a2.8 2.8 0 0 1 0 5.6M15.5 12.8c1.5.5 2.4 1.9 2.8 4.2" />
    </>
  ),
  bed: (
    <>
      <path d="M2 15V6M18 15v-4a3 3 0 0 0-3-3H7v7M2 12h16M2 15h16" />
      <path d="M5.5 8.5h2" />
    </>
  ),
  size: (
    <>
      <path d="M3 7h14M3 13h14M3 7v6M17 7v6" />
    </>
  ),
  eye: (
    <>
      <path d="M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10Z" />
      <circle cx="10" cy="10" r="2.2" />
    </>
  ),
  pin: (
    <>
      <path d="M10 18s6-5.5 6-10a6 6 0 1 0-12 0c0 4.5 6 10 6 10Z" />
      <circle cx="10" cy="8" r="2.1" />
    </>
  ),
  mail: (
    <>
      <rect x="2" y="4" width="16" height="12" rx="1" />
      <path d="m2.5 5 7.5 6 7.5-6" />
    </>
  ),
  phone: <path d="M5 3h3l1.5 4-2 1.5a11 11 0 0 0 4 4L13 10.5 17 12v3a2 2 0 0 1-2.2 2A14 14 0 0 1 3 5.2 2 2 0 0 1 5 3Z" />,
  print: (
    <>
      <path d="M6 7V3h8v4M6 15H4V9h12v6h-2" />
      <rect x="6" y="13" width="8" height="4" />
    </>
  ),
  edit: <path d="M4 16h3l9-9-3-3-9 9v3ZM12.5 5.5l3 3" />,
  trash: <path d="M3 5h14M7 5V3h6v2M5 5l1 12h8l1-12M8.5 8v6M11.5 8v6" />,
  upload: <path d="M10 13V3M6 7l4-4 4 4M3 14v3h14v-3" />,
  logout: <path d="M8 3H3v14h5M12 6l4 4-4 4M6 10h10" />,
  user: (
    <>
      <circle cx="10" cy="7" r="3" />
      <path d="M3 17c.8-3.2 3.1-4.8 7-4.8s6.2 1.6 7 4.8" />
    </>
  ),
  star: <path d="m10 2.5 2.3 4.7 5.2.8-3.8 3.7.9 5.2-4.6-2.5-4.6 2.5.9-5.2L2.5 8l5.2-.8L10 2.5Z" />,
  compass: (
    <>
      <circle cx="10" cy="10" r="8" />
      <path d="m13 7-2 6-4 2 2-6 4-2Z" />
    </>
  ),
  leaf: <path d="M16.5 3.5C9 3.5 4 7 4 12.5c0 2 1 3.5 2 4 4-8 8-8 8-8-3 2-6 5-7 8.5 6 1 9.5-4 9.5-13.5Z" />,
  sparkle: <path d="M10 2v5M10 13v5M2 10h5M13 10h5M4.5 4.5l3 3M12.5 12.5l3 3M15.5 4.5l-3 3M7.5 12.5l-3 3" />,
}

export type IconName = keyof typeof paths

interface IconProps extends SVGProps<SVGSVGElement> {
  name: IconName
  size?: number
}

export function Icon({ name, size = 18, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {paths[name]}
    </svg>
  )
}
