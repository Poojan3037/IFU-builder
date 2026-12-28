import type { ProcedureStep } from "@/features/sections/procedures";

/** Estimated height of Steps in the "characters" unit pagination uses (see `PAGE_CAPACITY`): about 57 lines per page. */
const LINE_WEIGHT = 56;
/** Space around a Step's row, and the padding of an alert box, in lines. */
const STEP_GAP_LINES = 1.4;
const ALERT_PADDING_LINES = 0.9;
/** Characters per line beside a picture, and without one. Low estimates: Devanagari and capitals run wider. */
const CHARS_PER_LINE = { full: 95, besidePicture: 58 } as const;
const CAPTION_CHARS_PER_LINE = 40;
const EM_PER_LINE = 1.55;

/** The picture's box, in em of the preview's base font. The PDF uses the same proportions. */
export const PICTURE_BOX_EM = { width: 21, height: 17 } as const;

export const NAME_WEIGHT = 2 * LINE_WEIGHT;

/** Largest size that fits the box without distortion; small pictures are not enlarged past it either. */
export const fitPicture = (picture: { width: number; height: number }, box: { width: number; height: number }) => {
  const scale = Math.min(box.width / picture.width, box.height / picture.height);
  return { width: picture.width * scale, height: picture.height * scale };
};

const countLines = (text: string, charsPerLine: number) =>
  text.trim() === "" ? 0 : text.trim().split("\n").reduce((total, line) => total + Math.max(1, Math.ceil(line.length / charsPerLine)), 0);

export const getStepWeight = (step: ProcedureStep): number => {
  const chars = step.picture ? CHARS_PER_LINE.besidePicture : CHARS_PER_LINE.full;
  const alerts = [step.warning, step.caution].map((text) => countLines(text, chars)).filter((lines) => lines > 0);
  const textLines =
    alerts.reduce((total, lines) => total + lines + ALERT_PADDING_LINES, 0) + countLines(step.instruction, chars) + countLines(step.expectedResult, chars);
  const pictureLines = step.picture
    ? fitPicture(step.picture, PICTURE_BOX_EM).height / EM_PER_LINE + countLines(step.picture.alt, CAPTION_CHARS_PER_LINE)
    : 0;
  return Math.ceil((Math.max(textLines, pictureLines, 1.5) + STEP_GAP_LINES) * LINE_WEIGHT);
};
