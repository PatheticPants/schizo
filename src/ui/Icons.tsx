import type { ReactNode, SVGProps } from "react";
import type { OutcomeId } from "../game/tiers";

/**
 * One small icon set drawn for this game. Everything inherits currentColor,
 * so state and tier colour come from CSS, never from a second asset.
 */

interface IconProps extends SVGProps<SVGSVGElement> {
  size?: number;
}

function Icon({ size = 20, children, ...rest }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

const solid = { fill: "currentColor", stroke: "none" } as const;

/** The foil hat. Doubles as the wordmark's mark and the favicon. */
export function HatIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 2.5 21.5 18h-19z" {...solid} />
      <path d="M12 2.5 9.2 18M12 2.5 15.6 18M7.4 10l8.9 3.4" stroke="var(--color-paper)" strokeWidth={1.25} />
      <path d="M1.5 21h21" strokeWidth={2.5} />
    </Icon>
  );
}

function SheepIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M7.5 16.5a3.3 3.3 0 0 1-1.3-6.2 3.6 3.6 0 0 1 5.5-3 3.6 3.6 0 0 1 6.3 1.5 3.3 3.3 0 0 1 .3 6.5 3.4 3.4 0 0 1-5.6 1.4 3.4 3.4 0 0 1-5.2-.2z" />
      <path d="M9.5 18.5V21M14.5 18.8V21" />
      <circle cx="9.3" cy="11.6" r="1" {...solid} />
      <circle cx="13.7" cy="11.6" r="1" {...solid} />
    </Icon>
  );
}

function EyeIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" />
      <circle cx="12" cy="12" r="2.8" {...solid} />
    </Icon>
  );
}

function AlarmIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="13" r="7.2" />
      <path d="M12 9.2V13l2.6 1.7M4.6 3.8 2.4 6M19.4 3.8 21.6 6M7 19.2l-1.4 2M17 19.2l1.4 2" />
    </Icon>
  );
}

function RabbitIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <ellipse cx="9" cy="6.8" rx="1.9" ry="5" transform="rotate(-12 9 6.8)" />
      <ellipse cx="15" cy="6.8" rx="1.9" ry="5" transform="rotate(12 15 6.8)" />
      <circle cx="12" cy="16.2" r="5.3" />
      <circle cx="10" cy="15.4" r="0.9" {...solid} />
      <circle cx="14" cy="15.4" r="0.9" {...solid} />
      <path d="M12 17.6v1.2" />
    </Icon>
  );
}

function SpiralIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 12a1.5 1.5 0 0 1 3 0 4 4 0 0 1-8 0 6.5 6.5 0 0 1 13 0 8.5 8.5 0 0 1-8.5 8.5" />
      <circle cx="4" cy="5" r="0.9" {...solid} />
      <circle cx="20.5" cy="19" r="0.9" {...solid} />
    </Icon>
  );
}

const BLADE = "M10.1 8.7 7.3 3.86a9.4 9.4 0 0 1 9.4 0L13.9 8.7a3.8 3.8 0 0 0-3.8 0z";

export function TrefoilIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="1.9" {...solid} />
      <path d={BLADE} {...solid} />
      <path d={BLADE} transform="rotate(120 12 12)" {...solid} />
      <path d={BLADE} transform="rotate(240 12 12)" {...solid} />
    </Icon>
  );
}

function RedactedIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="2.5" y="8.5" width="19" height="7" rx="1" {...solid} />
    </Icon>
  );
}

const OUTCOME_ICONS: Record<OutcomeId, (props: IconProps) => ReactNode> = {
  sheep: SheepIcon,
  open: EyeIcon,
  awake: AlarmIcon,
  rabbit: RabbitIcon,
  galaxy: SpiralIcon,
  nuke: TrefoilIcon,
  redacted: RedactedIcon,
};

export function OutcomeIcon({ outcome, ...props }: IconProps & { outcome: OutcomeId }) {
  const Glyph = OUTCOME_ICONS[outcome];
  return <Glyph {...props} />;
}

export function ArrowIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 12h15M13 6l6 6-6 6" />
    </Icon>
  );
}

export function HelpIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M8.6 8.6a3.5 3.5 0 1 1 5.2 3.1c-1 .6-1.8 1.3-1.8 2.6" />
      <circle cx="12" cy="18.4" r="1.2" {...solid} />
    </Icon>
  );
}

export function LockerIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3 7.5V19a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V8.5a1 1 0 0 0-1-1h-8L10 5H4a1 1 0 0 0-1 1z" />
      <path d="M8 13.5h8" />
    </Icon>
  );
}

export function SoundIcon({ on, ...props }: IconProps & { on: boolean }) {
  return (
    <Icon {...props}>
      <path d="M3.5 9.5v5h3.2l4.8 4V5.5l-4.8 4z" {...solid} />
      {on ? <path d="M15 9a4.2 4.2 0 0 1 0 6M17.8 6.2a8.2 8.2 0 0 1 0 11.6" /> : <path d="m15.5 9.5 5 5M20.5 9.5l-5 5" />}
    </Icon>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m6 6 12 12M18 6 6 18" />
    </Icon>
  );
}

export function ShareIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="8" y="8" width="12" height="12" rx="1.5" />
      <path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8" />
    </Icon>
  );
}
