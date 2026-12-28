"use client";

import type { StepPicture } from "../procedures";
import { useStepPictureUpload } from "./StepPicture.hooks";
import { StepPicturePresentation } from "./StepPicture.presentation";

interface StepPictureContainerProps {
  stepId: string;
  stepNumber: number;
  picture: StepPicture | null;
  /** Shown after "Mark Complete", e.g. a missing description. */
  error?: string;
  onChange: (picture: StepPicture | null) => void;
  onBlur: () => void;
}

export const StepPictureContainer = ({ stepId, stepNumber, picture, error, onChange, onBlur }: StepPictureContainerProps) => {
  const { isUploading, uploadError, upload, clearError } = useStepPictureUpload({ picture, onChange });

  return (
    <StepPicturePresentation
      stepId={stepId}
      stepNumber={stepNumber}
      picture={picture}
      isUploading={isUploading}
      uploadError={uploadError}
      altError={error}
      onSelect={(file) => void upload(file)}
      onAltChange={(alt) => picture && onChange({ ...picture, alt })}
      onRemove={() => {
        clearError();
        onChange(null);
      }}
      onBlur={onBlur}
    />
  );
};
