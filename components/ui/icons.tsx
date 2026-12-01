import type { SVGProps } from "react";

/**
 * Hand-drawn inline SVG icon set (Lucide-style geometry, 24-box).
 * No icon dependency. Decorative by default (aria-hidden); pass a
 * `title` when the icon alone carries meaning.
 */

type IconProps = SVGProps<SVGSVGElement> & {
  size?: number;
  title?: string;
};

function base({
  size = 20,
  title,
  ...props
}: IconProps & { children?: React.ReactNode }) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    role: title ? ("img" as const) : undefined,
    "aria-hidden": title ? undefined : true,
    ...props,
  };
}

export function IconTakeaway(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 8h16l-1.2 11.2a2 2 0 0 1-2 1.8H7.2a2 2 0 0 1-2-1.8L4 8Z" />
      <path d="M8 8V6a4 4 0 0 1 8 0v2" />
      {props.title ? <title>{props.title}</title> : null}
    </svg>
  );
}

export function IconTable(props: IconProps) {
  return (
    <svg {...base(props)}>
      <ellipse cx="12" cy="8" rx="8" ry="3" />
      <path d="M4 8v3c0 1.7 3.6 3 8 3s8-1.3 8-3V8" />
      <path d="M6 14v4m12-4v4" />
      {props.title ? <title>{props.title}</title> : null}
    </svg>
  );
}

export function IconCart(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="9" cy="20" r="1.5" />
      <circle cx="17" cy="20" r="1.5" />
      <path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h7.9a1.5 1.5 0 0 0 1.5-1.2L20 8H6" />
      {props.title ? <title>{props.title}</title> : null}
    </svg>
  );
}

export function IconCheck(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m5 13 4 4L19 7" />
      {props.title ? <title>{props.title}</title> : null}
    </svg>
  );
}

export function IconClock(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
      {props.title ? <title>{props.title}</title> : null}
    </svg>
  );
}

export function IconChefHat(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6 14a4 4 0 0 1-1-7.9A4.5 4.5 0 0 1 12 3.5 4.5 4.5 0 0 1 19 6.1 4 4 0 0 1 18 14" />
      <path d="M6 14h12v4a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-4Z" />
      <path d="M6 17.5h12" />
      {props.title ? <title>{props.title}</title> : null}
    </svg>
  );
}

export function IconAlert(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 4 2.5 20h19L12 4Z" />
      <path d="M12 10v4" />
      <circle cx="12" cy="17" r="0.5" fill="currentColor" />
      {props.title ? <title>{props.title}</title> : null}
    </svg>
  );
}

export function IconSun(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4m11.4-11.4 1.4-1.4" />
      {props.title ? <title>{props.title}</title> : null}
    </svg>
  );
}

export function IconMoon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
      {props.title ? <title>{props.title}</title> : null}
    </svg>
  );
}

export function IconPlus(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 5v14M5 12h14" />
      {props.title ? <title>{props.title}</title> : null}
    </svg>
  );
}

export function IconMinus(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M5 12h14" />
      {props.title ? <title>{props.title}</title> : null}
    </svg>
  );
}

export function IconArrowLeft(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M19 12H5m6 7-7-7 7-7" />
      {props.title ? <title>{props.title}</title> : null}
    </svg>
  );
}

export function IconPin(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 21s-7-5.1-7-11a7 7 0 1 1 14 0c0 5.9-7 11-7 11Z" />
      <circle cx="12" cy="10" r="2.5" />
      {props.title ? <title>{props.title}</title> : null}
    </svg>
  );
}

export function IconCoin(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9 9.5c0-1 1.1-1.8 2.6-1.8 1.3 0 2.4.6 2.7 1.6M9 14.5c.4 1 1.5 1.7 2.9 1.7 1.6 0 2.7-.9 2.7-2M10 8v8" />
      {props.title ? <title>{props.title}</title> : null}
    </svg>
  );
}

export function IconX(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6 6l12 12M18 6 6 18" />
      {props.title ? <title>{props.title}</title> : null}
    </svg>
  );
}

export function IconFlame(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3s5 4.2 5 9a5 5 0 0 1-10 0c0-1.7.8-3.2 1.7-4.3.4 1.2 1.3 2 2.3 2 .6 0 1-.4 1-1 0-2.2-1.4-4-2-5.7Z" />
      {props.title ? <title>{props.title}</title> : null}
    </svg>
  );
}

export function IconCash(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M6 10v4M18 10v4" />
      {props.title ? <title>{props.title}</title> : null}
    </svg>
  );
}

export function IconQR(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 20h2M20 14h1" />
      {props.title ? <title>{props.title}</title> : null}
    </svg>
  );
}
