export class RequestFailure extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly retryAfterMs: number | null = null,
  ) {
    super(message);
  }
}

export function parseRetryAfter(value: string | null, now = Date.now()): number | null {
  if (!value) return null;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(value);
  return Number.isNaN(date) ? null : Math.max(0, date - now);
}

export function isTransient(status: number): boolean {
  return status === 0 || status === 408 || status === 429 || status >= 500;
}

export function backoffDelay(attempt: number, random = Math.random, base = 500, cap = 8000): number {
  const ceiling = Math.min(cap, base * 2 ** attempt);
  return Math.round(ceiling / 2 + random() * (ceiling / 2));
}

export async function readJson<T>(response: Response): Promise<T> {
  const type = response.headers.get("content-type") || "";
  const text = await response.text();
  let body: unknown = null;
  if (type.includes("json")) {
    try {
      body = JSON.parse(text);
    } catch {
      body = null;
    }
  }
  if (!response.ok) {
    const detail = body && typeof body === "object" && "error" in body && typeof body.error === "string" ? body.error : "";
    const message =
      response.status === 429
        ? "Clinova is receiving too many requests. Please wait a moment and try again."
        : detail || "Clinova could not be reached. Please try again.";
    throw new RequestFailure(message, response.status, parseRetryAfter(response.headers.get("retry-after")));
  }
  if (body === null) throw new RequestFailure("Clinova returned an unexpected response. Please try again.", 502);
  return body as T;
}

export type ReadOptions = {
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
  retries?: number;
  timeoutMs?: number;
  maxWaitMs?: number;
  sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
  random?: () => number;
  onWait?: (ms: number, failure: RequestFailure) => void;
};

export function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", abort);
      resolve();
    }, ms);
    const abort = () => {
      clearTimeout(timer);
      reject(signal?.reason);
    };
    signal?.addEventListener("abort", abort, { once: true });
  });
}

/** Reads JSON with bounded retries. Use only for reads. */
export async function resilientRead<T>(url: string, options: ReadOptions = {}): Promise<T> {
  const { fetchImpl = fetch, signal, retries = 2, timeoutMs = 10000, maxWaitMs = 30000, random = Math.random } = options;
  const wait = options.sleep ?? sleep;
  for (let attempt = 0; ; attempt += 1) {
    signal?.throwIfAborted();
    const controller = new AbortController();
    const abort = () => controller.abort(signal?.reason);
    signal?.addEventListener("abort", abort, { once: true });
    const timer = setTimeout(() => controller.abort(new Error("timeout")), timeoutMs);
    let failure: RequestFailure;
    try {
      const response = await fetchImpl(url, { signal: controller.signal, cache: "no-store", headers: { accept: "application/json" } });
      return await readJson<T>(response);
    } catch (error) {
      signal?.throwIfAborted();
      failure = error instanceof RequestFailure ? error : new RequestFailure("You appear to be offline or the connection timed out.", 0);
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
    }
    if (!isTransient(failure.status) || attempt >= retries) throw failure;
    const delay = failure.retryAfterMs ?? backoffDelay(attempt, random);
    if (delay > maxWaitMs) throw failure;
    options.onWait?.(delay, failure);
    await wait(delay, signal);
  }
}

const inFlight = new Map<string, { pending: Promise<unknown>; signal?: AbortSignal }>();

/** Shares one pending read between callers in the same authorized scope. */
export function sharedRead<T>(scope: string, url: string, options: ReadOptions = {}): Promise<T> {
  const key = `${scope}|${url}`;
  const existing = inFlight.get(key);
  if (existing && existing.signal === options.signal && !existing.signal?.aborted) return existing.pending as Promise<T>;
  const pending = resilientRead<T>(url, options).finally(() => {
    if (inFlight.get(key)?.pending === pending) inFlight.delete(key);
  });
  inFlight.set(key, { pending, signal: options.signal });
  return pending;
}

export function newOperationKey(prefix: string): string {
  const random = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}:${random}`;
}

export type WriteOutcome<T> =
  | { kind: "done"; result: T }
  | { kind: "saved"; id?: string }
  | { kind: "not_saved" }
  | { kind: "unknown" };

/**
 * Runs a write once. When the response is lost, checks whether the original
 * operation was saved instead of sending it again.
 */
export async function guardedWrite<T>(
  write: () => Promise<T>,
  check: () => Promise<{ saved: boolean; id?: string }>,
  timeoutMs = 15000,
): Promise<WriteOutcome<T>> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const result = await Promise.race([
      write(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("timeout")), timeoutMs);
      }),
    ]);
    return { kind: "done", result };
  } catch {
    try {
      const status = await check();
      return status.saved ? { kind: "saved", id: status.id } : { kind: "not_saved" };
    } catch {
      return { kind: "unknown" };
    }
  } finally {
    clearTimeout(timer);
  }
}
