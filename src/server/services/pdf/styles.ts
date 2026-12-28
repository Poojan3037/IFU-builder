import "server-only";

import { StyleSheet } from "@react-pdf/renderer";

import type { DocumentLocale } from "@/features/preview/document-strings";

import { FONT_STACK } from "./fonts";

export const COLORS = {
  ink: "#1f2937",
  muted: "#6b7280",
  rule: "#e5e7eb",
  accent: "#0e7490",
  watermark: "#dc2626",
} as const;

/** A4 in points; margins leave room for the fixed header and footer on every page. */
/** A4 height in points. */
const A4_HEIGHT = 841.89;

export const PAGE_MARGIN = { top: 78, bottom: 64, x: 54 } as const;

export const pdfStyles = StyleSheet.create({
  page: {
    fontFamily: FONT_STACK,
    fontSize: 10,
    lineHeight: 1.45,
    color: COLORS.ink,
    paddingTop: PAGE_MARGIN.top,
    paddingBottom: PAGE_MARGIN.bottom,
    paddingHorizontal: PAGE_MARGIN.x,
  },
  header: {
    position: "absolute",
    top: 30,
    left: PAGE_MARGIN.x,
    right: PAGE_MARGIN.x,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 8,
    borderBottomWidth: 0.6,
    borderBottomColor: COLORS.rule,
    fontSize: 8,
    color: COLORS.muted,
  },
  logo: {
    borderWidth: 0.6,
    borderStyle: "dashed",
    borderColor: COLORS.muted,
    paddingHorizontal: 10,
    paddingVertical: 3,
    fontSize: 7,
    letterSpacing: 1.5,
    textTransform: "uppercase",
  },
  footer: {
    position: "absolute",
    // Anchored from the top: react-pdf drops `bottom`-anchored fixed elements on wrapped pages.
    top: A4_HEIGHT - 52,
    left: PAGE_MARGIN.x,
    right: PAGE_MARGIN.x,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 8,
    borderTopWidth: 0.6,
    borderTopColor: COLORS.rule,
    fontSize: 8,
    color: COLORS.muted,
  },
  watermark: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  watermarkText: {
    fontSize: 110,
    fontWeight: "bold",
    color: COLORS.watermark,
    opacity: 0.12,
    letterSpacing: 12,
    transform: "rotate(-40deg)",
  },
  titleBlock: { marginBottom: 22, paddingBottom: 14, borderBottomWidth: 1.5, borderBottomColor: COLORS.accent },
  eyebrow: { fontSize: 8, fontWeight: "bold", letterSpacing: 1.6, textTransform: "uppercase", color: COLORS.accent },
  title: { marginTop: 4, fontSize: 24, fontWeight: "bold", lineHeight: 1.15 },
  subtitle: { marginTop: 4, fontSize: 13, color: "#374151" },
  note: { marginTop: 8, fontSize: 8, color: COLORS.muted },
  section: { marginBottom: 16 },
  sectionHeading: { flexDirection: "row", marginBottom: 6, fontSize: 13, fontWeight: "bold" },
  sectionNumber: { width: 22, color: COLORS.accent },
  blockLabel: { marginTop: 4, marginBottom: 2, fontSize: 7.5, fontWeight: "bold", letterSpacing: 1, textTransform: "uppercase", color: "#4b5563" },
});

/**
 * Letter-spacing and upper-casing break Devanagari conjuncts and are meaningless for the script, so
 * Hindi output drops them from labels and the watermark.
 */
export const scriptOverrides = (locale: DocumentLocale) =>
  locale === "hi" ? { letterSpacing: 0, textTransform: "none" as const } : {};
