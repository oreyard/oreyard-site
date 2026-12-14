/**
 * Every request to the panel's Worker goes through `call`, so a failure always comes back as the same
 * few words: the Worker's own (`bad-name`, `no-counter`, …), or one of these.
 * - `signed-out`: Cloudflare Access sent the request to its sign-in page (the 24-hour sign-in ended).
 * - `no-internet`: this device is offline.
 * - `offline`: the device is online, but nothing answered (no Worker here, as with `npm run dev`).
 * - `http-<status>`: an answer that wasn't the Worker's own.
 */
export async function call<T>(path: string, init: RequestInit = {}): Promise<{ data?: T; error?: string }> {
  let answer: Response
  try {
    // Access answers a request without a valid sign-in with a redirect to its own pages. Followed,
    // that would end in an error that looks like "offline"; seen, it says what really happened.
    answer = await fetch(path, { cache: "no-store", credentials: "same-origin", redirect: "manual", ...init })
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error
    return { error: typeof navigator !== "undefined" && !navigator.onLine ? "no-internet" : "offline" }
  }
  if (answer.type === "opaqueredirect" || answer.status === 401) return { error: "signed-out" }
  const said = await answer.json().catch(() => null)
  if (answer.ok && said) return { data: said as T }
  return { error: typeof said?.error === "string" ? said.error : `http-${answer.status}` }
}

/** Saves something: `call` with a JSON body. */
export function send<T>(method: "POST" | "PUT" | "DELETE", path: string, body?: unknown) {
  return call<T>(path, {
    method,
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

const WORDS: Record<string, string> = {
  "signed-out": "Your sign-in has ended. Reload the page to sign in again.",
  "no-internet": "This device is offline. It tries again once it's back.",
  offline: "The panel's Worker didn't answer.",
  "not-allowed": "This account can't use the panel.",
  "not-set-up": "The panel isn't set up on Cloudflare yet.",
  "keys-unreachable": "Cloudflare Access didn't answer, so your sign-in couldn't be checked.",
  "wrong-origin": "Open the panel at its own address to change things.",
  "no-visits": "This Worker has no VISITS database.",
  "visits-failed": "The database didn't answer.",
  "no-counter": "This Worker has no link to the app's counter (COUNTER).",
  "counter-failed": "The app's counter didn't answer.",
  "bad-range": "That range of dates can't be shown.",
}

/** A failure in a sentence. Forms put their own words first (`saveFailure`, `alertFailure`). */
export function failureWords(error: string) {
  if (WORDS[error]) return WORDS[error]
  const status = /^http-(\d+)$/.exec(error)?.[1]
  if (status) return Number(status) >= 500 ? `The Worker failed (error ${status}).` : `The Worker refused (error ${status}).`
  return `The Worker said “${error}”.`
}
