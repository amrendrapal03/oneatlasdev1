import type { ReactNode, SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 16, children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
      className={`shrink-0 ${props.className ?? ""}`}
    >
      {children}
    </svg>
  );
}

const PATHS = {
  search: (
    <>
      <circle cx="7" cy="7" r="4.5" />
      <path d="m10.5 10.5 3 3" />
    </>
  ),
  check: <path d="m3.5 8.5 3 3 6-7" />,
  dash: <path d="M5 8h6" />,
  plus: <path d="M8 3.5v9M3.5 8h9" />,
  close: <path d="m4 4 8 8M12 4l-8 8" />,
  arrow: <path d="M3 8h10M9 4l4 4-4 4" />,
  left: <path d="m9.5 4-4 4 4 4" />,
  right: <path d="m6.5 4 4 4-4 4" />,
  down: <path d="m4.5 6.5 3.5 3.5 3.5-3.5" />,
  external: <path d="M6 3.5H3.5v9h9V10M9 3.5h3.5V7M12.5 3.5 7 9" />,
  copy: (
    <>
      <rect x="5.5" y="5.5" width="7.5" height="7.5" rx="1.8" />
      <path d="M10.5 3.2H4.8A1.8 1.8 0 0 0 3 5v5.5" />
    </>
  ),
  link: <path d="M6.8 9.2a2.6 2.6 0 0 0 3.7 0l2-2a2.6 2.6 0 1 0-3.7-3.7l-.8.8M9.2 6.8a2.6 2.6 0 0 0-3.7 0l-2 2a2.6 2.6 0 1 0 3.7 3.7l.8-.8" />,
  grid: (
    <>
      <rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1.2" />
      <rect x="9" y="2.5" width="4.5" height="4.5" rx="1.2" />
      <rect x="2.5" y="9" width="4.5" height="4.5" rx="1.2" />
      <rect x="9" y="9" width="4.5" height="4.5" rx="1.2" />
    </>
  ),
  compass: (
    <>
      <circle cx="8" cy="8" r="5.6" />
      <path d="m10.4 5.600-1.500 3.300-3.300 1.500 1.500-3.300z" />
    </>
  ),
  rows: <path d="M2.5 4h11M2.5 8h11M2.5 12h11" />,
  trophy: (
    <>
      <path d="M5 2.5h6V7a3 3 0 0 1-6 0z" />
      <path d="M5 4H2.8v.8A2.3 2.3 0 0 0 5 7M11 4h2.2v.8A2.3 2.3 0 0 1 11 7M8 10v3.5M5.5 13.5h5" />
    </>
  ),
  compare: <path d="M8 2v12M5.5 4H3.8A1.3 1.3 0 0 0 2.5 5.300v5.400A1.300 1.300 0 0 0 3.800 12h1.700M10.500 4h1.700a1.300 1.300 0 0 1 1.300 1.300v5.400a1.300 1.300 0 0 1-1.300 1.300h-1.700" />,
  building: <path d="M3.500 13.500v-10a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v10M9.500 6.500h2a1 1 0 0 1 1 1v6M2.500 13.500h11M6 5.500h1M6 8h1M6 10.500h1" />,
  code: <path d="M5.500 4.500 2 8l3.500 3.500M10.500 4.500 14 8l-3.500 3.500" />,
  sun: (
    <>
      <circle cx="8" cy="8" r="2.700" />
      <path d="M8 1.800v1.400M8 12.800v1.400M1.800 8h1.400M12.800 8h1.400M3.600 3.600l1 1M11.400 11.400l1 1M12.400 3.600l-1 1M4.600 11.400l-1 1" />
    </>
  ),
  moon: <path d="M13 9.700A5.500 5.500 0 0 1 6.300 3 5.500 5.500 0 1 0 13 9.700z" />,
  tune: (
    <>
      <path d="M2.500 5h5M11 5h2.500M2.500 11H5M8.500 11h5" />
      <circle cx="9.300" cy="5" r="1.600" />
      <circle cx="6.700" cy="11" r="1.600" />
    </>
  ),
  reasoning: <path d="M8 2.300 9.300 6.700 13.700 8 9.300 9.300 8 13.700 6.700 9.300 2.300 8l4.400-1.300z" />,
  tools: <path d="M10.300 2.700a3.200 3.200 0 0 0-3.500 4.400l-4 4a1.500 1.500 0 1 0 2.100 2.100l4-4a3.200 3.200 0 0 0 4.400-3.500L11.500 7.500 9 7l-.5-2.500z" />,
  json: <path d="M6 2.800H5.300A1.500 1.500 0 0 0 3.800 4.300v2c0 .9-.6 1.700-1.500 1.700.9 0 1.500.8 1.500 1.700v2a1.500 1.500 0 0 0 1.500 1.500H6M10 2.800h.7a1.500 1.500 0 0 1 1.500 1.500v2c0 .9.600 1.700 1.500 1.700-.9 0-1.500.8-1.500 1.700v2a1.500 1.500 0 0 1-1.500 1.500H10" />,
  eye: (
    <>
      <path d="M1.800 8S4 3.800 8 3.800 14.200 8 14.200 8 12 12.200 8 12.200 1.800 8 1.800 8z" />
      <circle cx="8" cy="8" r="1.900" />
    </>
  ),
  clip: <path d="m12.800 7.500-4.900 4.900a2.900 2.900 0 0 1-4.100-4.100l5-5a1.900 1.900 0 0 1 2.700 2.700l-5 5a.9.9 0 0 1-1.300-1.300l4.500-4.500" />,
  thermo: <path d="M9.700 9.200V3.700a1.700 1.700 0 0 0-3.400 0v5.500a3 3 0 1 0 3.400 0zM8 6v5.500" />,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof PATHS;

export function Icon({ name, ...props }: IconProps & { name: IconName }) {
  return <Svg {...props}>{PATHS[name]}</Svg>;
}

export function SortIcon({ dir }: { dir: "asc" | "desc" }) {
  return (
    <Svg size={14}>
      <path d={dir === "asc" ? "M8 12.500v-9M4.500 7 8 3.500 11.500 7" : "M8 3.500v9M4.500 9 8 12.500 11.500 9"} />
    </Svg>
  );
}

const PAGE = (
  <>
    <path d="M4 2.500h5l3 3v8H4z" />
    <path d="M9 2.500v3h3" />
  </>
);

const MODALITY_PATHS: Record<string, ReactNode> = {
  text: <path d="M3.500 4h9M8 4v8.500M6 12.500h4" />,
  image: (
    <>
      <rect x="2.500" y="3" width="11" height="10" rx="2" />
      <circle cx="6" cy="6.500" r="1" />
      <path d="m3 11.500 3.500-3 2.500 2 1.500-1.200 2.500 2.200" />
    </>
  ),
  audio: <path d="M3 9.500v-3M5.500 11V5M8 13V3M10.500 11V5M13 9.500v-3" />,
  video: (
    <>
      <rect x="2" y="4" width="8.500" height="8" rx="1.800" />
      <path d="m10.500 7 3.500-2v6l-3.500-2" />
    </>
  ),
  pdf: PAGE,
  file: PAGE,
};

export function ModalityIcon({ kind, size = 16 }: { kind: string; size?: number }) {
  return <Svg size={size}>{MODALITY_PATHS[kind] ?? <circle cx="8" cy="8" r="2.500" />}</Svg>;
}
