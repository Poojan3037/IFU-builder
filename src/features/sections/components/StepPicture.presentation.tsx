"use client";

import { ImagePlus, Loader2, RefreshCw, Trash2 } from "lucide-react";
import Image from "next/image";
import { useRef } from "react";

import { Button } from "@/components/ui/button";
import { PICTURE_ACCEPT, pictureUrl } from "@/features/pictures/constants";

import { PROCEDURE_LIMITS, type StepPicture } from "../procedures";
import { StepTextArea } from "./StepTextArea";

interface StepPicturePresentationProps {
  stepId: string;
  stepNumber: number;
  picture: StepPicture | null;
  isUploading: boolean;
  uploadError?: string;
  altError?: string;
  onSelect: (file: File) => void;
  onAltChange: (alt: string) => void;
  onRemove: () => void;
  onBlur: () => void;
}

export const StepPicturePresentation = ({
  stepId,
  stepNumber,
  picture,
  isUploading,
  uploadError,
  altError,
  onSelect,
  onAltChange,
  onRemove,
  onBlur,
}: StepPicturePresentationProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const pickButtonRef = useRef<HTMLButtonElement>(null);
  const Icon = isUploading ? Loader2 : picture ? RefreshCw : ImagePlus;
  const idleLabel = picture ? "Replace picture" : "Add picture";

  return (
    <div className="flex flex-col gap-3">
      {picture && (
        <div className="flex flex-col gap-3 rounded-lg border bg-muted/30 p-3 sm:flex-row">
          <Image
            src={pictureUrl(picture.id)}
            alt={picture.alt || `Picture for step ${stepNumber}, not described yet`}
            width={picture.width}
            height={picture.height}
            // The private route needs the author's session, which the image optimiser doesn't have.
            unoptimized
            className="h-36 w-full shrink-0 rounded-md border bg-white object-contain sm:w-48"
          />
          <StepTextArea
            id={`step-${stepId}-alt`}
            label="Picture description (printed below it)"
            value={picture.alt}
            max={PROCEDURE_LIMITS.alt}
            placeholder="The power button on the front panel, pressed."
            error={altError}
            className="min-w-0 flex-1"
            onChange={onAltChange}
            onBlur={onBlur}
          />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept={PICTURE_ACCEPT.join(",")}
          tabIndex={-1}
          aria-hidden
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            // Lets the author pick the same file again after an error.
            event.target.value = "";
            if (file) onSelect(file);
          }}
        />
        <Button
          ref={pickButtonRef}
          type="button"
          variant="outline"
          size="sm"
          disabled={isUploading}
          aria-label={`${idleLabel} for step ${stepNumber}`}
          onClick={() => inputRef.current?.click()}
        >
          <Icon aria-hidden className={isUploading ? "animate-spin" : undefined} /> {isUploading ? "Uploading…" : idleLabel}
        </Button>
        {picture && !isUploading && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={`Remove picture from step ${stepNumber}`}
            onClick={() => {
              onRemove();
              pickButtonRef.current?.focus();
            }}
          >
            <Trash2 aria-hidden /> Remove
          </Button>
        )}
        {!picture && !isUploading && <span className="text-xs text-muted-foreground">JPG or PNG, up to 5 MB</span>}
      </div>
      <p role="status" className="text-xs font-medium text-destructive empty:hidden">
        {uploadError}
      </p>
    </div>
  );
};
