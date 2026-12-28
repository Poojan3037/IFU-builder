import "server-only";

import { Circle, G, Line, Path, Polygon, Rect, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";
import type { ReactElement, ReactNode } from "react";

import type { SymbolId } from "@/features/export/symbols";

/**
 * Simplified, in-house drawings of IS/ISO 15223-1 symbols on a 24×24 grid. They follow the standard's shapes
 * but are not the official artwork; final artwork and licensing need sign-off (REQUIREMENTS Q3) `[verify]`.
 */

const INK = "#1f2937";
const SIZE = 26;

const styles = StyleSheet.create({
  // No fixed heights: react-pdf silently drops text inside a box whose height is fixed.
  boxed: { minWidth: SIZE, borderWidth: 1.2, borderColor: INK, paddingHorizontal: 3, paddingVertical: 2, alignItems: "center" },
  boxedText: { fontSize: 7, fontWeight: "bold", color: INK, letterSpacing: 0.3, lineHeight: 1.2 },
  sterile: { flexDirection: "row", borderWidth: 1.2, borderColor: INK },
  sterileCell: { paddingHorizontal: 2.5, paddingVertical: 2 },
  sterileDivider: { borderLeftWidth: 1.2, borderLeftColor: INK },
});

const Boxed = ({ text }: { text: string }) => (
  <View style={styles.boxed}>
    <Text style={styles.boxedText}>{text}</Text>
  </View>
);

const Sterile = ({ suffix }: { suffix?: string }) => (
  <View style={styles.sterile}>
    <View style={styles.sterileCell}>
      <Text style={styles.boxedText}>STERILE</Text>
    </View>
    {suffix && (
      <View style={[styles.sterileCell, styles.sterileDivider]}>
        <Text style={styles.boxedText}>{suffix}</Text>
      </View>
    )}
  </View>
);

const Icon = ({ children }: { children: ReactNode }) => (
  <Svg width={SIZE} height={SIZE} viewBox="0 0 24 24">
    <G stroke={INK} strokeWidth={1.4} fill="none" strokeLinejoin="round" strokeLinecap="round">
      {children}
    </G>
  </Svg>
);

const Factory = ({ filled }: { filled: boolean }) => (
  <Icon>
    <Path d="M3 20 V10 L8 13 V10 L13 13 V10 L18 13 V4 H21 V20 Z" fill={filled ? INK : "none"} />
  </Icon>
);

const Crossed = ({ children }: { children: ReactNode }) => (
  <Icon>
    <Circle cx="12" cy="12" r="9" />
    {children}
    <Line x1="5.6" y1="18.4" x2="18.4" y2="5.6" />
  </Icon>
);

const GLYPHS: Record<SymbolId, () => ReactElement> = {
  manufacturer: () => <Factory filled />,
  date_of_manufacture: () => <Factory filled={false} />,
  use_by: () => (
    <Icon>
      <Path d="M7 3 H17 M7 21 H17 M8 3 C8 9 16 9 16 12 C16 15 8 15 8 21 M16 3 C16 9 8 9 8 12 C8 15 16 15 16 21" />
    </Icon>
  ),
  batch_code: () => <Boxed text="LOT" />,
  catalogue_number: () => <Boxed text="REF" />,
  medical_device: () => <Boxed text="MD" />,
  ivd: () => <Boxed text="IVD" />,
  importer: () => (
    <Icon>
      <Path d="M3 11 L12 4 L21 11 V20 H3 Z" />
      <Path d="M8 15 H16 M13 12 L16 15 L13 18" />
    </Icon>
  ),
  sterile_eo: () => <Sterile suffix="EO" />,
  sterile_r: () => <Sterile suffix="R" />,
  sterile_steam: () => <Sterile suffix="S" />,
  sterile: () => <Sterile />,
  do_not_resterilise: () => (
    <Crossed>
      <Rect x="6" y="9.5" width="12" height="5" />
    </Crossed>
  ),
  do_not_reuse: () => (
    <Crossed>
      <Path d="M9.5 9.5 C9.5 7.5 14.5 7.5 14.5 10 C14.5 12 9.5 14 9.5 16 H14.5" />
    </Crossed>
  ),
  do_not_use_if_damaged: () => (
    <Icon>
      <Rect x="4" y="7" width="16" height="11" />
      <Path d="M4 7 L8 3 H20 L20 7 M12 7 V18" />
      <Line x1="3" y1="21" x2="21" y2="3" />
    </Icon>
  ),
  temperature_limit: () => (
    <Icon>
      <Path d="M5 4 H9 M5 4 V20 M5 20 H9 M12 6 V15" />
      <Circle cx="12" cy="17.5" r="2.5" />
      <Path d="M15 4 H19 M19 4 V20 M15 20 H19" />
    </Icon>
  ),
  humidity_limitation: () => (
    <Icon>
      <Path d="M5 4 H9 M5 4 V20 M5 20 H9 M15 4 H19 M19 4 V20 M15 20 H19" />
      <Path d="M12 6 C10 10 9.5 12 9.5 14 A2.5 2.5 0 0 0 14.5 14 C14.5 12 14 10 12 6 Z" />
    </Icon>
  ),
  keep_away_from_sunlight: () => (
    <Icon>
      <Circle cx="12" cy="13" r="4" />
      <Path d="M12 4 V6.5 M4 13 H6.5 M17.5 13 H20 M6.3 7.3 L8 9 M17.7 7.3 L16 9" />
      <Polygon points="3,21 21,21 21,19 3,19" fill={INK} />
    </Icon>
  ),
  consult_ifu: () => (
    <Icon>
      <Path d="M3 5 C6 4 9 4 12 6 C15 4 18 4 21 5 V19 C18 18 15 18 12 20 C9 18 6 18 3 19 Z M12 6 V20" />
      <Path d="M7 9 V9.2 M7 11 V15" />
    </Icon>
  ),
};

export const SymbolGlyph = ({ id }: { id: SymbolId }) => GLYPHS[id]();
