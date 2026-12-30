import { config } from "@/config";

// Cloudflare forbids to proxy or cache this file.
const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const TIMEOUT_MS = 15_000;
/** For a person, who has to notice the widget and click. */
const INTERACTIVE_TIMEOUT_MS = 120_000;

type Turnstile = {
  render: (container: HTMLElement, options: Record<string, unknown>) => string;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

let script: Promise<Turnstile> | undefined;

async function loadTurnstile(): Promise<Turnstile> {
  script ??= new Promise<Turnstile>((resolve, reject) => {
    const element = document.createElement("script");
    const fail = () => {
      element.remove();
      reject(new Error("Turnstile did not load"));
    };
    const timer = setTimeout(fail, TIMEOUT_MS);
    element.src = SCRIPT_URL;
    element.onerror = fail;
    element.onload = () => {
      clearTimeout(timer);
      if (window.turnstile) resolve(window.turnstile);
      else fail();
    };
    document.head.append(element);
  }).catch((err: unknown) => {
    script = undefined;
    throw err;
  });
  return script;
}

/**
 * A token works once, so every call makes a new widget. It is visible only when Cloudflare asks for a click:
 * `onInteractive` gets true then, and false when the click is not needed any more.
 */
export async function getTurnstileToken(
  container: HTMLElement,
  onInteractive: (isInteractive: boolean) => void,
): Promise<string> {
  const turnstile = await loadTurnstile();
  let widgetId: string | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await new Promise<string>((resolve, reject) => {
      const fail = () => reject(new Error("Turnstile check failed"));
      const restartTimer = (ms: number) => {
        clearTimeout(timer);
        timer = setTimeout(fail, ms);
      };
      restartTimer(TIMEOUT_MS);
      widgetId = turnstile.render(container, {
        sitekey: config.turnstileSiteKey,
        language: "uk",
        // The site has only a light theme, and the default follows the system.
        theme: "light",
        appearance: "interaction-only",
        retry: "never",
        callback: resolve,
        "error-callback": fail,
        "unsupported-callback": fail,
        "timeout-callback": fail,
        "before-interactive-callback": () => {
          restartTimer(INTERACTIVE_TIMEOUT_MS);
          onInteractive(true);
        },
        "after-interactive-callback": () => {
          restartTimer(TIMEOUT_MS);
          onInteractive(false);
        },
      });
    });
  } finally {
    clearTimeout(timer);
    onInteractive(false);
    if (widgetId !== undefined) turnstile.remove(widgetId);
  }
}
