import type { ComponentProps } from "react";
import styles from "./button.module.css";

type ButtonLinkProps = Omit<ComponentProps<"a">, "className"> & {
  variant?: "primary" | "secondary";
  size?: "regular" | "small";
};

/** A link that looks like a button: for navigation, also to a section of the page. */
export function ButtonLink({ variant = "primary", size = "regular", ...props }: ButtonLinkProps) {
  const className = `${styles["button"]} ${styles[variant]}`;
  return (
    <a {...props} className={size === "small" ? `${className} ${styles["small"]}` : className} />
  );
}
