import "server-only";

import { prisma } from "@/lib/prisma";

import { storage } from "../storage";

/** Never export an IFU with a picture silently missing. */
export class PictureUnavailableError extends Error {
  constructor() {
    super("A step picture could not be loaded");
    this.name = "PictureUnavailableError";
  }
}

/** Picture bytes by id. */
export type PictureFiles = ReadonlyMap<string, Buffer>;

const CONCURRENCY = 8;

const readAll = async (stream: ReadableStream<Uint8Array>) => Buffer.from(await new Response(stream).arrayBuffer());

/** Loads the pictures a document uses, scoped to their owner. */
export const loadPictures = async (ids: ReadonlySet<string>, ownerId: string): Promise<PictureFiles> => {
  const files = new Map<string, Buffer>();
  if (ids.size === 0) return files;
  const pictures = await prisma.stepPicture.findMany({ where: { ownerId, id: { in: [...ids] } }, select: { id: true, storageKey: true } });
  if (pictures.length !== ids.size) throw new PictureUnavailableError();

  const queue = [...pictures];
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) files.set(next.id, await readAll(await storage.get(next.storageKey)));
  };
  try {
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, pictures.length) }, worker));
  } catch (error) {
    console.error("loadPictures failed", { ownerId, error });
    throw new PictureUnavailableError();
  }
  return files;
};
