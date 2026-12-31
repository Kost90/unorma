/**
 * Call it after a change that removed the control the person had used: the browser drops the focus to `body` then.
 * Any other active element means that the person has already moved on, and the focus must stay there.
 */
export function focusIfLost(element: HTMLElement | null) {
  const { activeElement, body } = document;
  if (activeElement === null || activeElement === body) element?.focus();
}
