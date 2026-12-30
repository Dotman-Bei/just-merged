export type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

/** Carries a code and nothing else, so no visitor's words can end up in a log. */
export class ServiceError extends Error {
  readonly service: string;
  readonly status: number | null;

  constructor(service: string, status: number | null) {
    super(`${service} failed${status === null ? "" : ` with ${status}`}`);
    this.service = service;
    this.status = status;
  }
}

/**
 * One Fly connector, reached from inside a Sprite at its gateway_base_url. The gateway adds the
 * credential, so requests must not carry an Authorization header.
 */
export class Gateway {
  readonly service: string;
  readonly #base: string;
  readonly #fetch: FetchLike;

  constructor(service: string, base: string, fetchLike: FetchLike = fetch) {
    this.service = service;
    this.#base = base.replace(/\/+$/, "");
    this.#fetch = fetchLike;
  }

  /** Any answer below 500 comes back, so callers can handle 404 and 409. */
  async send(path: string, init: RequestInit, timeoutMs: number): Promise<Response> {
    let response: Response;
    try {
      response = await this.#fetch(`${this.#base}/${path}`, { ...init, signal: AbortSignal.timeout(timeoutMs) });
    } catch {
      throw new ServiceError(this.service, null);
    }
    if (response.status >= 500) throw new ServiceError(this.service, response.status);
    return response;
  }

  async ok(path: string, init: RequestInit, timeoutMs: number): Promise<Response> {
    const response = await this.send(path, init, timeoutMs);
    if (!response.ok) throw new ServiceError(this.service, response.status);
    return response;
  }
}
