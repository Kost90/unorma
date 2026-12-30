import { Icon } from "./icon";

export function DocumentCheckIcon({ size }: { size: number }) {
  return (
    <Icon size={size} strokeWidth={2}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
      <path d="m9 14 2 2 4-4" />
    </Icon>
  );
}
