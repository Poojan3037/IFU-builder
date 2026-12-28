import "server-only";

import { Document, Page, Text, View } from "@react-pdf/renderer";

import type { SymbolDef } from "@/features/export/symbols";
import { buildPreviewSections, type DocumentSource } from "@/features/preview/build-document";
import { type DocumentLocale, getDocumentStrings } from "@/features/preview/document-strings";
import type { PreviewSection } from "@/features/preview/types";
import { formatDate } from "@/lib/dates";

import type { PictureFiles } from "../pictures/load";
import { CoverPageBody, GlossaryBody, PageChrome, Watermark } from "./page-parts";
import { ProcedureSteps } from "./procedure-steps";
import { RichText } from "./rich-text";
import { pdfStyles, scriptOverrides } from "./styles";

export interface PdfOptions {
  coverPage: boolean;
  symbolGlossary: boolean;
  watermark: boolean;
  locale: DocumentLocale;
}

interface IfuPdfDocumentProps {
  source: DocumentSource;
  options: PdfOptions;
  symbols: SymbolDef[];
  pictures: PictureFiles;
}

const SectionBlock = ({ section, locale, pictures }: { section: PreviewSection; locale: DocumentLocale; pictures: PictureFiles }) => (
  <View style={pdfStyles.section}>
    {/* Keep a heading with at least the start of its content instead of stranding it at a page bottom. */}
    <View style={pdfStyles.sectionHeading} minPresenceAhead={48}>
      <Text style={pdfStyles.sectionNumber}>{section.number}.</Text>
      <Text style={{ flex: 1 }}>{section.title}</Text>
    </View>
    {section.blocks.map((block, index) => (
      <View key={`${block.label}-${index}`}>
        {block.label && (
          <Text style={[pdfStyles.blockLabel, scriptOverrides(locale)]} minPresenceAhead={block.kind === "procedure" ? 60 : 24}>
            {block.label}
          </Text>
        )}
        {block.kind === "procedure" ? <ProcedureSteps block={block} files={pictures} /> : <RichText html={block.html} />}
      </View>
    ))}
  </View>
);

/**
 * The IFU PDF (FR-EXP-03…06): A4, embedded fonts, selectable text, metadata, running header with version and
 * date of issue, "Page X of Y" footer. Section content comes from the same builder the on-screen preview uses
 * (FR-PRV-01), so numbering, order and wording match; react-pdf does the real pagination.
 */
export const IfuPdfDocument = ({ source, options, symbols, pictures }: IfuPdfDocumentProps) => {
  const strings = getDocumentStrings(options.locale);
  const issueDate = formatDate(source.issueDate);
  const sections = buildPreviewSections(source, options.locale);
  const title = `${source.deviceName} — ${strings.instructionsForUse}`;
  const chrome = (
    <>
      <PageChrome strings={strings} locale={options.locale} deviceName={source.deviceName} version={source.version} issueDate={issueDate} />
      {options.watermark && <Watermark text={strings.draft} locale={options.locale} />}
    </>
  );

  return (
    <Document
      title={title}
      author={source.manufacturerName}
      subject={`${strings.instructionsForUse} ${source.version}`}
      keywords={["IFU", "MDR 2017", source.deviceName, source.modelNumber].filter(Boolean).join(", ")}
      creator="Smart IFU Builder"
      producer="Smart IFU Builder"
      language={strings.htmlLang}
    >
      {options.coverPage && (
        <Page size="A4" style={pdfStyles.page}>
          {chrome}
          <CoverPageBody source={source} strings={strings} issueDate={issueDate} locale={options.locale} />
        </Page>
      )}

      <Page size="A4" style={pdfStyles.page} wrap>
        {chrome}
        <View style={pdfStyles.titleBlock}>
          <Text style={pdfStyles.eyebrow}>{source.manufacturerName}</Text>
          <Text style={pdfStyles.title}>{strings.instructionsForUse}</Text>
          <Text style={pdfStyles.subtitle}>
            {source.deviceName}
            {source.modelNumber ? ` — ${strings.modelPrefix} ${source.modelNumber}` : ""}
          </Text>
          <Text style={pdfStyles.note}>{strings.readCarefully}</Text>
        </View>
        {sections.map((section) => (
          <SectionBlock key={section.key} section={section} locale={options.locale} pictures={pictures} />
        ))}
      </Page>

      {options.symbolGlossary && symbols.length > 0 && (
        <Page size="A4" style={pdfStyles.page} wrap>
          {chrome}
          <GlossaryBody symbols={symbols} strings={strings} />
        </Page>
      )}
    </Document>
  );
};
