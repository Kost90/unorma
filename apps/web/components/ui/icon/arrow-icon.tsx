import { Icon } from "./icon";

export function ArrowIcon({ size }: { size: number }) {
  return (
    <Icon size={size}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </Icon>
  );
}
