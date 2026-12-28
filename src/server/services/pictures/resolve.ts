import "server-only";

import type { Procedure } from "@/features/sections/procedures";
import { prisma } from "@/lib/prisma";

import { collectPictureIds } from "./references";

/** A Step refers to a picture that doesn't exist or belongs to someone else; callers can't tell which. */
export class UnknownPictureError extends Error {
  constructor() {
    super("Unknown step picture");
    this.name = "UnknownPictureError";
  }
}

/** Checks that every referenced picture belongs to the user, and takes its size from the database. */
export const resolvePictures = async (procedures: Record<string, Procedure[]>, ownerId: string): Promise<Record<string, Procedure[]>> => {
  const ids = [...collectPictureIds(procedures)];
  if (ids.length === 0) return procedures;
  const rows = await prisma.stepPicture.findMany({ where: { ownerId, id: { in: ids } }, select: { id: true, width: true, height: true } });
  const sizes = new Map(rows.map(({ id, width, height }) => [id, { width, height }]));
  if (sizes.size !== ids.length) throw new UnknownPictureError();

  return Object.fromEntries(
    Object.entries(procedures).map(([field, list]) => [
      field,
      list.map((procedure) => ({
        ...procedure,
        steps: procedure.steps.map((step) => (step.picture ? { ...step, picture: { ...step.picture, ...sizes.get(step.picture.id) } } : step)),
      })),
    ]),
  );
};
