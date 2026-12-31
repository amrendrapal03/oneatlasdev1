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
    >
      {children}
    </svg>
  );
}

export const SearchIcon = (props: IconProps) => (
  <Svg {...props}>
    <circle cx="7" cy="7" r="4.5" />
    <path d="m10.5 10.5 3 3" />
  </Svg>
);

export const CheckIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="m3.5 8.5 3 3 6-7" />
  </Svg>
);

export const DashIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M5 8h6" />
  </Svg>
);

export const ArrowIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M3 8h10M9 4l4 4-4 4" />
  </Svg>
);

export const ExternalIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M6 3.5H3.5v9h9V10M9 3.5h3.5V7M12.5 3.5 7 9" />
  </Svg>
);

export const SortIcon = ({ dir, ...props }: IconProps & { dir: "asc" | "desc" | null }) => (
  <Svg size={12} {...props}>
    <path d="m5 6 3-3 3 3" opacity={dir === "asc" ? 1 : 0.3} />
    <path d="m5 10 3 3 3-3" opacity={dir === "desc" ? 1 : 0.3} />
  </Svg>
);

export const CloseIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="m4 4 8 8M12 4l-8 8" />
  </Svg>
);

const MODALITY_PATHS: Record<string, ReactNode> = {
  text: <path d="M3.5 4h9M8 4v8.5M6 12.5h4" />,
  image: (
    <>
      <rect x="2.5" y="3" width="11" height="10" rx="2" />
      <circle cx="6" cy="6.5" r="1" />
      <path d="m3 11.5 3.5-3 2.5 2 1.5-1.2 2.5 2.2" />
    </>
  ),
  audio: <path d="M3 9.5v-3M5.5 11V5M8 13V3M10.5 11V5M13 9.5v-3" />,
  video: (
    <>
      <rect x="2" y="4" width="8.5" height="8" rx="1.8" />
      <path d="m10.5 7 3.5-2v6l-3.5-2" />
    </>
  ),
  pdf: (
    <>
      <path d="M4 2.5h5l3 3v8H4z" />
      <path d="M9 2.5v3h3" />
    </>
  ),
  file: (
    <>
      <path d="M4 2.5h5l3 3v8H4z" />
      <path d="M9 2.5v3h3" />
    </>
  ),
};

export function ModalityIcon({ kind, size = 14 }: { kind: string; size?: number }) {
  return <Svg size={size}>{MODALITY_PATHS[kind] ?? <circle cx="8" cy="8" r="2.5" />}</Svg>;
}
