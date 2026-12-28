import "server-only";

import type { Prisma } from "@/generated/prisma/client";

/** Columns a duplicate copies: everything the user entered in Steps 1 and 2 (not status, version or timestamps). */
export const COPYABLE_SELECT = {
  deviceName: true,
  brandName: true,
  modelNumber: true,
  description: true,
  manufacturerType: true,
  manufacturerName: true,
  manufacturerAddress: true,
  manufacturerState: true,
  manufacturerPin: true,
  manufacturerCountry: true,
  licenceType: true,
  licenceNumber: true,
  importerName: true,
  importerAddress: true,
  importerState: true,
  importerPin: true,
  customerCarePhone: true,
  customerCareEmail: true,
  category: true,
  isSterile: true,
  isReusable: true,
  isActive: true,
  hasMeasuringFn: true,
  isLayUser: true,
  riskClass: true,
} as const satisfies Prisma.IfuDocumentSelect;

const COPY_SUFFIX = " (copy)";
const MAX_DEVICE_NAME = 120;

export const copyName = (name: string) => `${(name || "Untitled device").slice(0, MAX_DEVICE_NAME - COPY_SUFFIX.length)}${COPY_SUFFIX}`;
