import type { ComponentProps } from "react";
import styles from "./button.module.css";

type ButtonProps = Omit<ComponentProps<"button">, "className"> & {
  /**
   * "inverse": white, for a blue background.
   * "icon": a small round button. It has no text, so give it an `aria-label`.
   */
  variant?: "primary" | "secondary" | "inverse" | "icon";
  isLoading?: boolean;
};

export function Button({
  variant = "primary",
  type = "button",
  isLoading = false,
  onClick,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={`${styles["button"]} ${styles[variant]}`}
      aria-disabled={isLoading || undefined}
      onClick={isLoading ? undefined : onClick}
    >
      {children}
      {isLoading && <span className={styles["spinner"]} aria-hidden="true" />}
    </button>
  );
}
