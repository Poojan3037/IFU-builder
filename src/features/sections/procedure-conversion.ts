import { createStep, type Procedure } from "./procedures";
import { decodeEntities } from "./text";

/** Tags the rich-text sanitiser can have stored; everything else in a match is text. */
const TOKEN = /<(\/?)([a-z0-9]+)[^>]*>|([^<]+)/gi;

/** A typed marker: "1. ", "2) ", "१. ", "3.Drill" or "Step 4:". Never matches a quantity such as "2.5 mm" or "10 mm". */
const TYPED_NUMBER = /^(?:step\s*[\d०-९]{1,3}\s*[.):-]|[\d०-९]{1,3}[.)])(?:\s+|(?=\p{L}))/iu;

const cleanLine = (line: string) => line.replace(/[ \t\u00a0]+/g, " ").trim();

/** Each typed number starts a new instruction; other lines continue the current one. */
const splitTypedNumbers = (text: string): string[] => {
  const instructions: string[] = [];
  for (const line of text.split("\n").map(cleanLine).filter(Boolean)) {
    const withoutNumber = line.replace(TYPED_NUMBER, "");
    const isNumbered = withoutNumber !== line && withoutNumber !== "";
    if (isNumbered || instructions.length === 0) instructions.push(isNumbered ? withoutNumber : line);
    else instructions[instructions.length - 1] += `\n${line}`;
  }
  return instructions;
};

/** Splits legacy rich text into instructions: one per list item, paragraph or typed number. Only formatting is lost. */
export const splitIntoInstructions = (html: string): string[] => {
  const instructions: string[] = [];
  let buffer = "";
  let listItemDepth = 0;
  const flush = () => {
    instructions.push(...splitTypedNumbers(buffer));
    buffer = "";
  };

  for (const [, closing, rawTag, text] of html.matchAll(TOKEN)) {
    if (text !== undefined) {
      // Source line breaks are only whitespace in HTML; <br> is the real line break.
      buffer += decodeEntities(text.replace(/\s+/g, " "));
      continue;
    }
    const tag = rawTag.toLowerCase();
    if (tag === "br") buffer += "\n";
    else if (tag === "ul" || tag === "ol") flush();
    else if (tag === "li") {
      flush();
      listItemDepth = Math.max(0, listItemDepth + (closing ? -1 : 1));
    } else if (tag === "p") {
      if (listItemDepth > 0) buffer += "\n";
      else flush();
    }
  }
  flush();
  return instructions;
};

/** Legacy rich text → one Procedure. Ids are deterministic because this runs on every read until the author saves. */
export const convertLegacyProcedure = (fieldKey: string, html: string): Procedure[] => {
  const instructions = splitIntoInstructions(html);
  if (instructions.length === 0) return [];
  return [
    { id: `${fieldKey}-1`, name: "", steps: instructions.map((instruction, index) => createStep(`${fieldKey}-1-${index + 1}`, instruction)) },
  ];
};
