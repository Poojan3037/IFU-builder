import "server-only";

import { StyleSheet, Text, View } from "@react-pdf/renderer";

import type { SymbolDef } from "@/features/export/symbols";
import type { DocumentSource } from "@/features/preview/build-document";
import { formatImporterAddress, formatManufacturerAddress } from "@/features/preview/build-document";
import type { DocumentLocale, DocumentStrings } from "@/features/preview/document-strings";

import { pdfStyles, scriptOverrides } from "./styles";
import { SymbolGlyph } from "./symbol-glyphs";

interface ChromeProps {
  strings: DocumentStrings;
  locale: DocumentLocale;
  deviceName: string;
  version: string;
  issueDate: string;
}

/** Running header and footer, repeated on every page: version and date of issue, page X of Y. */
export const PageChrome = ({ strings, locale, deviceName, version, issueDate }: ChromeProps) => (
  <>
    <View style={pdfStyles.header} fixed>
      <Text style={[pdfStyles.logo, scriptOverrides(locale)]}>{strings.logo}</Text>
      <Text>{strings.documentIssued(version, issueDate)}</Text>
    </View>
    <View style={pdfStyles.footer} fixed>
      <Text>
        {deviceName} · {version}
      </Text>
      <Text render={({ pageNumber, totalPages }) => strings.pageOf(pageNumber, totalPages)} />
    </View>
  </>
);

export const Watermark = ({ text, locale }: { text: string; locale: DocumentLocale }) => (
  <View style={pdfStyles.watermark} fixed>
    <Text style={[pdfStyles.watermarkText, scriptOverrides(locale)]}>{text}</Text>
  </View>
);

const coverStyles = StyleSheet.create({
  body: { flex: 1, justifyContent: "center" },
  title: { fontSize: 32, fontWeight: "bold", lineHeight: 1.15 },
  device: { marginTop: 10, fontSize: 18, color: "#374151" },
  badge: { marginTop: 14, fontSize: 9, color: "#0e7490", fontWeight: "bold", letterSpacing: 1 },
  details: { marginTop: 40, borderTopWidth: 1.5, borderTopColor: "#0e7490", paddingTop: 16 },
  row: { flexDirection: "row", marginBottom: 10 },
  label: { width: 150, fontSize: 8, fontWeight: "bold", letterSpacing: 1, textTransform: "uppercase", color: "#4b5563" },
  value: { flex: 1, fontSize: 10 },
});

interface CoverPageBodyProps {
  source: DocumentSource;
  strings: DocumentStrings;
  issueDate: string;
  locale: DocumentLocale;
}

/** Title page: device, manufacturer, licence number, version and date (FR-EXP-03). */
export const CoverPageBody = ({ source, strings, issueDate, locale }: CoverPageBodyProps) => {
  const rows: [string, string][] = [
    [strings.cover.manufacturer, `${source.manufacturerName}\n${formatManufacturerAddress(source)}`],
    ...(source.manufacturerType === "IMPORTER"
      ? ([[strings.cover.importer, `${source.importerName}\n${formatImporterAddress(source)}`]] as [string, string][])
      : []),
    [strings.licenceNumberLabels[source.licenceType], source.licenceNumber || "—"],
    [strings.cover.version, source.version],
    [strings.cover.issueDate, issueDate],
  ];
  return (
    <View style={coverStyles.body}>
      <Text style={pdfStyles.eyebrow}>{source.manufacturerName}</Text>
      <Text style={coverStyles.title}>{strings.instructionsForUse}</Text>
      <Text style={coverStyles.device}>
        {source.deviceName}
        {source.modelNumber ? ` — ${strings.modelPrefix} ${source.modelNumber}` : ""}
      </Text>
      {source.profile.riskClass && <Text style={[coverStyles.badge, scriptOverrides(locale)]}>{strings.cover.riskClass(source.profile.riskClass)}</Text>}
      <View style={coverStyles.details}>
        {rows.map(([label, value]) => (
          <View key={label} style={coverStyles.row}>
            <Text style={[coverStyles.label, scriptOverrides(locale)]}>{label}</Text>
            <Text style={coverStyles.value}>{value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const glossaryStyles = StyleSheet.create({
  intro: { marginBottom: 14, color: "#4b5563" },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 7, borderBottomWidth: 0.6, borderBottomColor: "#e5e7eb" },
  glyph: { width: 64, alignItems: "flex-start" },
  text: { flex: 1 },
  label: { fontWeight: "bold" },
  meaning: { fontSize: 9, color: "#4b5563" },
  reference: { width: 50, fontSize: 8, color: "#6b7280", textAlign: "right" },
});

interface GlossaryBodyProps {
  symbols: SymbolDef[];
  strings: DocumentStrings;
}

/** Symbol glossary page: the auto-selected IS/ISO 15223-1 symbols (FR-EXP-04). */
export const GlossaryBody = ({ symbols, strings }: GlossaryBodyProps) => (
  <View>
    <Text style={pdfStyles.title}>{strings.glossary.title}</Text>
    <Text style={[pdfStyles.note, glossaryStyles.intro]}>{strings.glossary.intro}</Text>
    {symbols.map((symbol) => {
      const translated = strings.glossary.symbols[symbol.id];
      return (
        <View key={symbol.id} style={glossaryStyles.row} wrap={false}>
          <View style={glossaryStyles.glyph}>
            <SymbolGlyph id={symbol.id} />
          </View>
          <View style={glossaryStyles.text}>
            <Text style={glossaryStyles.label}>{translated?.label ?? symbol.label}</Text>
            <Text style={glossaryStyles.meaning}>{translated?.meaning ?? symbol.meaning}</Text>
          </View>
          <Text style={glossaryStyles.reference}>ISO {symbol.reference}</Text>
        </View>
      );
    })}
  </View>
);
