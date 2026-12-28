import "server-only";

import { Circle, Image, Path, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";

import { fitPicture } from "@/features/preview/step-weight";
import type { NumberedStep, ProcedureBlock, StepLabels } from "@/features/preview/types";

import { type PictureFiles, PictureUnavailableError } from "../pictures/load";
import { COLORS } from "./styles";

/** Points. Same proportions as the preview's picture box. */
const PICTURE_BOX = { width: 160, height: 130 } as const;

const styles = StyleSheet.create({
  name: { marginTop: 4, marginBottom: 2, fontSize: 11, fontWeight: "bold" },
  step: { flexDirection: "row", paddingVertical: 7, borderBottomWidth: 0.6, borderBottomColor: COLORS.rule },
  number: { width: 36, paddingRight: 10, fontSize: 18, fontWeight: "bold", lineHeight: 1, marginTop: -2, textAlign: "right", color: COLORS.accent },
  body: { flex: 1 },
  part: { marginBottom: 4 },
  strong: { fontWeight: "bold" },
  alert: { flexDirection: "row", marginBottom: 5, paddingVertical: 4, paddingHorizontal: 6, borderWidth: 0.8, borderLeftWidth: 3.5 },
  warning: { borderColor: "#b91c1c", backgroundColor: "#fef2f2" },
  caution: { borderColor: "#92400e", borderStyle: "dashed", borderLeftStyle: "solid", backgroundColor: "#fffbeb" },
  alertIcon: { marginTop: 1, marginRight: 6 },
  figure: { width: PICTURE_BOX.width, marginLeft: 12, alignItems: "center" },
  caption: { marginTop: 3, fontSize: 7, lineHeight: 1.3, textAlign: "center", color: "#4b5563" },
});

const AlertIcon = ({ kind }: { kind: "warning" | "caution" }) => (
  <Svg width={13} height={13} viewBox="0 0 24 24">
    {kind === "warning" ? (
      <Path d="M12 3 L22 21 H2 Z" fill="#fde047" stroke={COLORS.ink} strokeWidth={2} strokeLinejoin="round" />
    ) : (
      <Circle cx="12" cy="12" r="9.5" fill="none" stroke={COLORS.ink} strokeWidth={2} />
    )}
    <Path d={kind === "warning" ? "M12 9.5 V14.5 M12 17 V18" : "M12 6.5 V13 M12 16 V17"} stroke={COLORS.ink} strokeWidth={2.4} strokeLinecap="round" />
  </Svg>
);

/** Icon shape, word and border all differ, so the two alerts stay distinct in black and white. */
const Alert = ({ kind, label, text }: { kind: "warning" | "caution"; label: string; text: string }) => (
  <View style={[styles.alert, styles[kind]]}>
    <View style={styles.alertIcon}>
      <AlertIcon kind={kind} />
    </View>
    <Text style={styles.body}>
      <Text style={styles.strong}>{label}:</Text> {text.trim()}
    </Text>
  </View>
);

const Figure = ({ picture, files }: { picture: NonNullable<NumberedStep["picture"]>; files: PictureFiles }) => {
  const data = files.get(picture.id);
  // Stops the export rather than printing a Step without its picture.
  if (!data) throw new PictureUnavailableError();
  return (
    <View style={styles.figure}>
      {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf images have no alt; the description is printed below */}
      <Image src={{ data, format: "jpg" }} style={fitPicture(picture, PICTURE_BOX)} />
      <Text style={styles.caption}>{picture.alt}</Text>
    </View>
  );
};

/** `wrap={false}` keeps a Step, its alerts and its picture on one page. */
const StepRow = ({ step, labels, files }: { step: NumberedStep; labels: StepLabels; files: PictureFiles }) => (
  <View style={styles.step} wrap={false}>
    <Text style={styles.number}>{step.number}</Text>
    <View style={styles.body}>
      {step.warning.trim() !== "" && <Alert kind="warning" label={labels.warning} text={step.warning} />}
      {step.caution.trim() !== "" && <Alert kind="caution" label={labels.caution} text={step.caution} />}
      <Text style={styles.part}>{step.instruction.trim()}</Text>
      {step.expectedResult.trim() !== "" && (
        <Text>
          <Text style={styles.strong}>{labels.expectedResult}:</Text> {step.expectedResult.trim()}
        </Text>
      )}
    </View>
    {step.picture && <Figure picture={step.picture} files={files} />}
  </View>
);

export const ProcedureSteps = ({ block, files }: { block: ProcedureBlock; files: PictureFiles }) => (
  <>
    {block.name && (
      <Text style={styles.name} minPresenceAhead={60}>
        {block.name}
      </Text>
    )}
    {block.steps.map((step) => (
      <StepRow key={step.id} step={step} labels={block.stepLabels} files={files} />
    ))}
  </>
);
