import type { ComponentProps } from "react";
import styles from "./button.module.css";

type ButtonProps = Omit<ComponentProps<"button">, "className"> & {
  /** "icon": a small round button. It has no text, so give it an `aria-label`. */
  variant?: "primary" | "secondary" | "icon";
};

export function Button({ variant = "primary", type = "button", ...props }: ButtonProps) {
  return <button {...props} type={type} className={`${styles["button"]} ${styles[variant]}`} />;
}
