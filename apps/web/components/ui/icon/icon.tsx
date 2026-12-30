import type { ReactNode } from "react";

type IconProps = {
  size: number;
  strokeWidth?: number;
  /** Shapes on a 24 × 24 grid. */
  children: ReactNode;
};

/** Always decorative: the text next to it must carry the meaning. */
export function Icon({ size, strokeWidth = 2.2, children }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}
