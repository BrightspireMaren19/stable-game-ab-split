export type Envelope<T> = { ok: boolean; data?: T; error?: { code?: string; message?: string; [key: string]: unknown }; metadata?: unknown };

export class InfraiError extends Error {
  code: string;
  status: number;
  detail: unknown;

  constructor(code: string, detail: unknown, status: number) {
    super(code);
    this.code = code;
    this.detail = detail;
    this.status = status;
  }
}

export class InfraiClient {
  private key: string;
  private baseUrl = "https://api.infrai.cc";

  constructor(key: string) {
    this.key = key;
  }

  async request<T>(method: string, path: string, query?: Record<string, string>): Promise<T> {
    const url = new URL(`${this.baseUrl}${path}`);
    for (const [name, value] of Object.entries(query ?? {})) url.searchParams.set(name, value);
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const response = await fetch(url, {
        method,
        headers: { Authorization: `Bearer ${this.key}` },
      });
      const body = await response.json() as Envelope<T>;
      if (!body.ok) {
        const error = body.error ?? { code: "REQUEST_REJECTED" };
        if (response.status === 429 && attempt < 3) {
          const retryAfter = Number(response.headers.get("retry-after") ?? "0");
          const delay = retryAfter > 0 ? retryAfter * 1000 : 250 * 2 ** attempt;
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }
        throw new InfraiError(String(error.code ?? "REQUEST_REJECTED"), error, response.status);
      }
      return body.data as T;
    }
    throw new Error("request retry limit reached");
  }

  async getFlagValue(key: string, userId: string): Promise<string> {
    return this.request<string>("GET", `/v1/flags/get_value/${encodeURIComponent(key)}`, { user_id: userId });
  }

  async getUser(userId: string): Promise<unknown> {
    return this.request("GET", `/v1/auth/user/get/${encodeURIComponent(userId)}`);
  }
}

export const infrai = {
  flags: { get_value: (client: InfraiClient, key: string, userId: string) => client.getFlagValue(key, userId) },
  auth: { user: { get: (client: InfraiClient, userId: string) => client.getUser(userId) } },
};
