import Image from "next/image";

import { pictureUrl } from "@/features/pictures/constants";
import { cn } from "@/lib/utils";

import { fitPicture, PICTURE_BOX_EM } from "../step-weight";
import type { NumberedStep, ProcedureBlock, StepLabels } from "../types";

interface AlertProps {
  kind: "warning" | "caution";
  label: string;
  text: string;
}

/** Icon shape, word and border all differ, so the two alerts stay distinct in black and white. */
const Alert = ({ kind, label, text }: AlertProps) => (
  <div
    className={cn(
      "flex gap-[0.6em] rounded-[0.2em] border border-l-[0.35em] px-[0.7em] py-[0.35em]",
      kind === "warning" ? "border-[#b91c1c] bg-[#fef2f2]" : "border-dashed border-[#92400e] [border-left-style:solid] bg-[#fffbeb]",
    )}
  >
    <svg aria-hidden viewBox="0 0 24 24" className="mt-[0.15em] size-[1.25em] shrink-0" fill="none" stroke="#1f2937" strokeWidth={2} strokeLinejoin="round">
      {kind === "warning" ? <path d="M12 3 L22 21 H2 Z" fill="#fde047" /> : <circle cx="12" cy="12" r="9.5" />}
      <path d={kind === "warning" ? "M12 9.5 V14.5 M12 17 V18" : "M12 6.5 V13 M12 16 V17"} strokeWidth={2.4} strokeLinecap="round" />
    </svg>
    <p className="min-w-0 flex-1 whitespace-pre-line">
      <strong className="font-sans">{label}:</strong> {text.trim()}
    </p>
  </div>
);

const StepRow = ({ step, labels }: { step: NumberedStep; labels: StepLabels }) => {
  const size = step.picture && fitPicture(step.picture, PICTURE_BOX_EM);
  return (
    <li className="flex break-inside-avoid gap-[0.9em] border-b border-[oklch(0.92_0.005_250)] py-[0.7em] last:border-b-0">
      <span className="w-[1.4em] shrink-0 text-right font-sans text-[1.7em] font-bold leading-none tabular-nums text-[oklch(0.5_0.1_210)]">{step.number}</span>
      <div className="flex min-w-0 flex-1 flex-col gap-[0.4em] leading-[1.55]">
        {step.warning.trim() !== "" && <Alert kind="warning" label={labels.warning} text={step.warning} />}
        {step.caution.trim() !== "" && <Alert kind="caution" label={labels.caution} text={step.caution} />}
        <p className="whitespace-pre-line">{step.instruction.trim()}</p>
        {step.expectedResult.trim() !== "" && (
          <p className="whitespace-pre-line">
            <strong className="font-sans">{labels.expectedResult}:</strong> {step.expectedResult.trim()}
          </p>
        )}
      </div>
      {step.picture && size && (
        <figure className="max-w-[45%] shrink-0" style={{ width: `${PICTURE_BOX_EM.width}em` }}>
          <Image
            src={pictureUrl(step.picture.id)}
            alt={step.picture.alt}
            width={step.picture.width}
            height={step.picture.height}
            // The private route needs the viewer's session, which the image optimiser doesn't have.
            unoptimized
            className="mx-auto h-auto max-w-full"
            style={{ width: `${size.width}em` }}
          />
          <figcaption aria-hidden className="mt-[0.4em] text-center font-sans text-[0.75em] leading-snug text-[oklch(0.45_0.02_250)]">
            {step.picture.alt}
          </figcaption>
        </figure>
      )}
    </li>
  );
};

export const ProcedureSteps = ({ block }: { block: ProcedureBlock }) => (
  <div>
    {block.name && <h4 className="mt-[0.4em] font-sans text-[1.05em] font-semibold">{block.name}</h4>}
    <ol start={block.steps[0]?.number} className="list-none">
      {block.steps.map((step) => (
        <StepRow key={step.id} step={step} labels={block.stepLabels} />
      ))}
    </ol>
  </div>
);
