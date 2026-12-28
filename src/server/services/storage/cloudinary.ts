import "server-only";

import { createHash } from "node:crypto";

import { type StorageAdapter, StorageNotConfiguredError, StorageObjectNotFoundError } from "./types";

/**
 * Cloudinary as a private object store, called through its REST API (no SDK dependency).
 * Files are uploaded as `raw` resources of type `private`, so they are never publicly addressable: every read goes
 * through a short-lived signed download URL that only the server sees (FR-EXP-07, NFR-SEC-04).
 */

const API_BASE = "https://api.cloudinary.com/v1_1";
/** Signed download URLs are used server-side immediately, so they can be very short-lived. */
const DOWNLOAD_TTL_SECONDS = 60;
/** Upstream calls never hang an action or route indefinitely. */
const REQUEST_TIMEOUT_MS = 15_000;

interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  folder: string;
}

const readConfig = (): CloudinaryConfig => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) throw new StorageNotConfiguredError("Cloudinary");
  return { cloudName, apiKey, apiSecret, folder: process.env.CLOUDINARY_FOLDER || "ifu-builder" };
};

type Params = Record<string, string | number | boolean>;

/** Cloudinary request signing: sorted `k=v` pairs joined by `&`, with the API secret appended, SHA-1 hex. */
const sign = (params: Params, apiSecret: string): string => {
  const payload = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return createHash("sha1").update(payload + apiSecret).digest("hex");
};

const signedParams = (params: Params, config: CloudinaryConfig): Params => ({
  ...params,
  api_key: config.apiKey,
  signature: sign(params, config.apiSecret),
});

const now = () => Math.floor(Date.now() / 1000);

/** Raw resources keep their extension in the public id. */
const publicIdFor = (key: string, config: CloudinaryConfig) => `${config.folder}/${key}`;

const describeFailure = async (response: Response) => {
  const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
  return `Cloudinary ${response.status}: ${body?.error?.message ?? response.statusText}`;
};

const put: StorageAdapter["put"] = async (key, body, contentType) => {
  const config = readConfig();
  const params = signedParams({ public_id: publicIdFor(key, config), timestamp: now(), type: "private", overwrite: false }, config);

  const form = new FormData();
  form.append("file", new Blob([new Uint8Array(body)], { type: contentType }), key.split("/").pop() ?? "file");
  for (const [name, value] of Object.entries(params)) form.append(name, String(value));

  const response = await fetch(`${API_BASE}/${config.cloudName}/raw/upload`, { method: "POST", body: form, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  if (!response.ok) throw new Error(await describeFailure(response));
};

const get: StorageAdapter["get"] = async (key) => {
  const config = readConfig();
  const timestamp = now();
  const params = signedParams(
    { public_id: publicIdFor(key, config), type: "private", timestamp, expires_at: timestamp + DOWNLOAD_TTL_SECONDS },
    config,
  );
  const query = new URLSearchParams(Object.entries(params).map(([name, value]) => [name, String(value)]));

  const response = await fetch(`${API_BASE}/${config.cloudName}/raw/download?${query}`, { cache: "no-store", signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  if (response.status === 404) throw new StorageObjectNotFoundError();
  if (!response.ok || !response.body) throw new Error(await describeFailure(response));
  return response.body;
};

const remove: StorageAdapter["remove"] = async (key) => {
  const config = readConfig();
  const params = signedParams({ public_id: publicIdFor(key, config), timestamp: now(), type: "private", invalidate: true }, config);
  const response = await fetch(`${API_BASE}/${config.cloudName}/raw/destroy`, {
    method: "POST",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(Object.entries(params).map(([name, value]) => [name, String(value)])),
  });
  if (!response.ok) throw new Error(await describeFailure(response));
};

export const cloudinaryStorage: StorageAdapter = { put, get, remove };
