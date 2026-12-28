/**
 * Object storage behind a narrow interface so the provider can change (e.g. to an India-region S3 bucket for
 * DPDP residency, NFR-PRV-01) without touching callers. Keys are opaque, provider-agnostic paths.
 */
export interface StorageAdapter {
  put: (key: string, body: Uint8Array, contentType: string) => Promise<void>;
  /** Returns the object's bytes as a stream; throws `StorageObjectNotFoundError` when missing. */
  get: (key: string) => Promise<ReadableStream<Uint8Array>>;
  remove: (key: string) => Promise<void>;
}

export class StorageNotConfiguredError extends Error {
  constructor(provider: string) {
    super(`${provider} storage is not configured`);
    this.name = "StorageNotConfiguredError";
  }
}

export class StorageObjectNotFoundError extends Error {
  constructor() {
    super("Stored object not found");
    this.name = "StorageObjectNotFoundError";
  }
}
