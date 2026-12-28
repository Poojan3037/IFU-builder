import type { DeviceProfile, LicenceType, ManufacturerType, SectionKey } from "@/features/ifu-wizard/types";
import { SECTION_CATALOGUE } from "@/features/sections/catalogue";
import type { StructuredValues } from "@/features/sections/schema";
import { isStepEmpty, type Procedure } from "@/features/sections/procedures";
import type { SectionContentMap } from "@/features/sections/stored";
import { htmlToPlainText, isHtmlEmpty, textToHtml } from "@/features/sections/text";
import { isProcedureField, type SectionStructuredKind } from "@/features/sections/types";
import { formatDate } from "@/lib/dates";

import { BLOCK_WEIGHT, HEADING_WEIGHT, PAGE_CAPACITY } from "./constants";
import { type DocumentLocale, type DocumentStrings, getDocumentStrings } from "./document-strings";
import { getStepWeight, NAME_WEIGHT } from "./step-weight";
import type { PreviewBlock, PreviewMeta, PreviewPage, PreviewSection, ProcedureBlock, RichTextBlock } from "./types";

/** Everything the document template needs. The preview and the PDF template consume the same shape. */
export interface DocumentSource {
  deviceName: string;
  modelNumber: string;
  version: string;
  issueDate: string | Date;
  manufacturerType: ManufacturerType;
  manufacturerName: string;
  manufacturerAddress: string;
  manufacturerState: string;
  manufacturerPin: string;
  manufacturerCountry: string;
  licenceType: LicenceType;
  licenceNumber: string;
  importerName: string;
  importerAddress: string;
  importerState: string;
  importerPin: string;
  customerCarePhone: string;
  customerCareEmail: string;
  profile: DeviceProfile;
  applicable: SectionKey[];
  content: SectionContentMap;
  structured: StructuredValues;
}

const joinAddress = (...parts: string[]) => parts.filter(Boolean).join(", ");

export const formatManufacturerAddress = (doc: DocumentSource) =>
  joinAddress(doc.manufacturerAddress, [doc.manufacturerState, doc.manufacturerPin].filter(Boolean).join(" "), doc.manufacturerCountry);

export const formatImporterAddress = (doc: DocumentSource) =>
  joinAddress(doc.importerAddress, [doc.importerState, doc.importerPin].filter(Boolean).join(" "), "India");

const textBlock = (label: string, text: string): RichTextBlock => ({ kind: "richText", label, html: textToHtml(text) });

const manufacturerBlocks = (doc: DocumentSource, strings: DocumentStrings): PreviewBlock[] => {
  const blocks: PreviewBlock[] = [
    { label: strings.manufacturer, text: `${doc.manufacturerName}\n${formatManufacturerAddress(doc)}` },
    { label: strings.licenceNumberLabels[doc.licenceType], text: doc.licenceNumber || "—" },
    { label: strings.customerCare, text: [doc.customerCarePhone, doc.customerCareEmail].filter(Boolean).join(" · ") },
  ].map(({ label, text }) => textBlock(label, text));

  if (doc.manufacturerType === "IMPORTER") {
    blocks.splice(1, 0, textBlock(strings.importer, `${doc.importerName}\n${formatImporterAddress(doc)}`));
  }
  return blocks;
};

/** Structured values render into the IFU text automatically (FR-S3-05), in the document's language. */
const structuredBlocks = (kinds: SectionStructuredKind[] = [], values: StructuredValues, strings: DocumentStrings): PreviewBlock[] => {
  const s = strings.structured;
  const blocks: { label: string; text: string }[] = [];

  if (kinds.includes("sterilisation") && values.sterilisationMethod) {
    const phrase = s.methodPhrases[values.sterilisationMethod];
    blocks.push({ label: s.sterilisationMethodLabel, text: phrase ? s.sterilisedUsing(phrase) : s.validatedMethod });
  }

  if (kinds.includes("storage")) {
    const parts: string[] = [];
    if (values.tempMin !== null && values.tempMax !== null) parts.push(s.storeBetween(values.tempMin, values.tempMax));
    else if (values.tempMax !== null) parts.push(s.storeAtOrBelow(values.tempMax));
    else if (values.tempMin !== null) parts.push(s.storeAtOrAbove(values.tempMin));
    if (values.humidity !== null) parts.push(s.humidity(values.humidity));
    if (values.lightSensitive) parts.push(s.protectFromLight);
    if (parts.length > 0) blocks.push({ label: s.storageLabel, text: parts.join(" ") });
  }

  if (kinds.includes("shelfLife") && values.shelfLifeMonths !== null) {
    blocks.push({ label: s.shelfLifeLabel, text: s.shelfLife(values.shelfLifeMonths) });
  }

  return blocks.map(({ label, text }) => textBlock(label, text));
};

/** One block per Procedure; only the first carries the field's label. */
const procedureBlocks = (label: string, procedures: Procedure[], strings: DocumentStrings): ProcedureBlock[] =>
  procedures
    .map((procedure) => ({ name: procedure.name.trim(), steps: procedure.steps.filter((step) => !isStepEmpty(step)) }))
    .filter((procedure) => procedure.steps.length > 0)
    .map(({ name, steps }, index) => ({
      kind: "procedure",
      label: index === 0 ? label : "",
      name,
      steps: steps.map((step, stepIndex) => ({ ...step, number: stepIndex + 1 })),
      stepLabels: strings.procedure,
    }));

const sectionBlocks = (doc: DocumentSource, key: SectionKey, strings: DocumentStrings): PreviewBlock[] => {
  if (key === "manufacturer_licence") return manufacturerBlocks(doc, strings);
  const definition = SECTION_CATALOGUE[key];
  const content = doc.content[key];
  const written = definition.fields.flatMap<PreviewBlock>((field) => {
    const label = strings.fieldLabels[`${key}.${field.key}`] ?? field.label;
    const html = content?.fields[field.key] ?? "";
    // A procedure field holds rich text only in a Released Version from before Steps existed (ADR-0001).
    if (isProcedureField(field) && isHtmlEmpty(html)) return procedureBlocks(label, content?.procedures[field.key] ?? [], strings);
    return isHtmlEmpty(html) ? [] : [{ kind: "richText", label, html }];
  });
  return [...structuredBlocks(definition.structured, doc.structured, strings), ...written];
};

/** Same section order and numbering the PDF template uses (FR-PRV-01). */
export const buildPreviewSections = (doc: DocumentSource, locale: DocumentLocale = "en"): PreviewSection[] => {
  const strings = getDocumentStrings(locale);
  return doc.applicable.map((key, index) => ({
    number: index + 1,
    key,
    title: strings.sectionTitles[key],
    blocks: sectionBlocks(doc, key, strings),
  }));
};

/** Sanitised content only has top-level paragraphs and lists, so those are the natural split points. */
const TOP_LEVEL_ELEMENTS = /<(p|ul|ol)>[\s\S]*?<\/\1>/g;

const splitRichText = (block: RichTextBlock, maxWeight: number): RichTextBlock[] => {
  if (htmlToPlainText(block.html).length <= maxWeight) return [block];
  const elements = block.html.match(TOP_LEVEL_ELEMENTS) ?? [block.html];
  const chunks: string[] = [];
  let current = "";
  for (const element of elements) {
    if (current !== "" && htmlToPlainText(current + element).length > maxWeight) {
      chunks.push(current);
      current = "";
    }
    current += element;
  }
  if (current !== "") chunks.push(current);
  return chunks.map((html, index) => ({ ...block, label: index === 0 ? block.label : "", html }));
};

/** One block per Step, so pages can break between Steps but never inside one. `joinSteps` merges them again. */
const splitProcedure = (block: ProcedureBlock): ProcedureBlock[] =>
  block.steps.map((step, index) => ({ ...block, label: index === 0 ? block.label : "", name: index === 0 ? block.name : "", steps: [step] }));

const splitBlock = (block: PreviewBlock, maxWeight: number): PreviewBlock[] =>
  block.kind === "procedure" ? splitProcedure(block) : splitRichText(block, maxWeight);

const getBlockWeight = (block: PreviewBlock): number => {
  if (block.kind === "richText") return htmlToPlainText(block.html).length + BLOCK_WEIGHT;
  const steps = block.steps.reduce((total, step) => total + getStepWeight(step), 0);
  return steps + (block.label ? BLOCK_WEIGHT : 0) + (block.name ? NAME_WEIGHT : 0);
};

/** Puts a page's Steps of the same Procedure back into one list. */
const joinSteps = (blocks: PreviewBlock[]): PreviewBlock[] => {
  const joined: PreviewBlock[] = [];
  for (const block of blocks) {
    const previous = joined.at(-1);
    const continues = block.kind === "procedure" && previous?.kind === "procedure" && block.steps[0].number > 1;
    if (continues) joined[joined.length - 1] = { ...previous, steps: [...previous.steps, ...block.steps] };
    else joined.push(block);
  }
  return joined;
};

/**
 * Deterministic pagination by content weight. Blocks (and oversized blocks, by paragraph or list) flow onto the
 * next page when the current one is full, so long sections continue instead of being clipped in Print Layout.
 */
export const paginate = (sections: PreviewSection[]): PreviewPage[] => {
  const pages: PreviewPage[] = [{ index: 0, hasTitle: true, sections: [] }];
  let used = 0;
  const capacityOf = (page: PreviewPage) => (page.hasTitle ? PAGE_CAPACITY.first : PAGE_CAPACITY.rest);
  const current = () => pages[pages.length - 1];
  const startPage = () => {
    pages.push({ index: pages.length, hasTitle: false, sections: [] });
    used = 0;
  };

  for (const section of sections) {
    let fragment: PreviewSection | null = null;
    let hasPlacedBlock = false;
    const place = (block: PreviewBlock) => {
      const weight = getBlockWeight(block);
      const headingCost = fragment ? 0 : HEADING_WEIGHT;
      if (used > 0 && used + weight + headingCost > capacityOf(current())) {
        startPage();
        fragment = null;
      }
      if (!fragment) {
        fragment = { ...section, blocks: [], continued: hasPlacedBlock || undefined };
        current().sections.push(fragment);
        used += HEADING_WEIGHT;
      }
      fragment.blocks.push(block);
      hasPlacedBlock = true;
      used += weight;
    };

    if (section.blocks.length === 0) {
      // A heading alone still takes space and must land somewhere.
      if (used + HEADING_WEIGHT > capacityOf(current())) startPage();
      current().sections.push({ ...section });
      used += HEADING_WEIGHT;
      continue;
    }
    for (const block of section.blocks.flatMap((b) => splitBlock(b, PAGE_CAPACITY.rest - HEADING_WEIGHT - BLOCK_WEIGHT))) place(block);
  }
  return pages.map((page) => ({ ...page, sections: page.sections.map((item) => ({ ...item, blocks: joinSteps(item.blocks) })) }));
};

export const buildPreviewMeta = (doc: DocumentSource): PreviewMeta => ({
  deviceName: doc.deviceName,
  modelNumber: doc.modelNumber,
  manufacturerName: doc.manufacturerName,
  version: doc.version,
  issueDate: formatDate(doc.issueDate),
});
