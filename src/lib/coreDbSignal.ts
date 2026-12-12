export type ProductSignalKind = "feedback" | "share";

export type ProductSignal = {
  kind: ProductSignalKind;
  summary: string;
  data?: Record<string, string>;
};

const SIGNAL_TIMEOUT_MS = 2_500;

export function isCoreDbSignalEnabled(): boolean {
  return process.env.NEXT_PUBLIC_CORE_DB_SIGNAL_ENABLED === "true"
    && process.env.NEXT_PUBLIC_CORE_DB_SIGNAL_ENV === "production"
    && Boolean(process.env.NEXT_PUBLIC_CORE_DB_URL)
    && Boolean(process.env.NEXT_PUBLIC_CORE_DB_PUBLISHABLE_KEY);
}

export async function sendCoreDbSignal(signal: ProductSignal): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_CORE_DB_URL?.replace(/\/+$/, "");
  const apiKey = process.env.NEXT_PUBLIC_CORE_DB_PUBLISHABLE_KEY;

  if (!isCoreDbSignalEnabled() || !url || !apiKey) return false;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SIGNAL_TIMEOUT_MS);

  try {
    const response = await fetch(`${url}/rest/v1/rpc/submit_signal`, {
      method: "POST",
      headers: {
        apikey: apiKey,
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        payload: {
          space_key: "space-people",
          app_key: "space-people-counter",
          kind: signal.kind,
          summary: signal.summary,
          data: signal.data ?? {},
        },
      }),
      credentials: "omit",
      keepalive: true,
      signal: controller.signal,
    });

    return response.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}
