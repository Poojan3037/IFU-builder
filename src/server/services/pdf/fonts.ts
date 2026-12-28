import "server-only";

import path from "node:path";

import { Font } from "@react-pdf/renderer";

/**
 * Embedded fonts (PDF content requirement): Noto Sans for Latin text, Noto Sans Devanagari for Hindi.
 * Both are SIL OFL 1.1 (see public/fonts/OFL.txt). Every text style uses the fallback stack, so Latin and
 * Devanagari mix freely in one line.
 */
export const FONT_STACK = ["IfuSans", "IfuDevanagari"];

const fontFile = (name: string) => path.join(process.cwd(), "public", "fonts", name);

let registered = false;

export const registerFonts = () => {
  if (registered) return;
  Font.register({
    family: "IfuSans",
    fonts: [
      { src: fontFile("NotoSans-Regular.ttf") },
      { src: fontFile("NotoSans-Bold.ttf"), fontWeight: "bold" },
      { src: fontFile("NotoSans-Italic.ttf"), fontStyle: "italic" },
      { src: fontFile("NotoSans-BoldItalic.ttf"), fontWeight: "bold", fontStyle: "italic" },
    ],
  });
  // Devanagari has no italic cut; italic runs fall back to the upright faces.
  Font.register({
    family: "IfuDevanagari",
    fonts: [
      { src: fontFile("NotoSansDevanagari-Regular.ttf") },
      { src: fontFile("NotoSansDevanagari-Bold.ttf"), fontWeight: "bold" },
      { src: fontFile("NotoSansDevanagari-Regular.ttf"), fontStyle: "italic" },
      { src: fontFile("NotoSansDevanagari-Bold.ttf"), fontWeight: "bold", fontStyle: "italic" },
    ],
  });
  // Words are never hyphenated: hyphenating regulatory statements or Devanagari text would change meaning.
  Font.registerHyphenationCallback((word) => [word]);
  registered = true;
};
