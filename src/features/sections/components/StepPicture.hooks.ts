"use client";

import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { uploadPictureAction } from "@/features/pictures/actions";
import { PictureFileError, shrinkPicture } from "@/features/pictures/shrink";

import type { StepPicture } from "../procedures";
import { useSectionsStore } from "./SectionsStore.context";

interface UseStepPictureUploadOptions {
  picture: StepPicture | null;
  onChange: (picture: StepPicture) => void;
}

const UPLOAD_FAILED = "Couldn't upload the picture. Check your connection and try again.";

/** Shrinks the chosen file in the browser, uploads it and attaches it to the Step. */
export const useStepPictureUpload = ({ picture, onChange }: UseStepPictureUploadOptions) => {
  const { id: documentId } = useParams<{ id: string }>();
  const { trackUpload } = useSectionsStore();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string>();
  const isMounted = useRef(true);
  const latest = useRef({ alt: picture?.alt ?? "", onChange });

  // An upload outlives the render that started it: keep the newest description and callback for when it finishes.
  useEffect(() => {
    latest.current = { alt: picture?.alt ?? "", onChange };
  });
  // Knows whether the Step is still on screen when the upload finishes.
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const upload = async (file: File) => {
    setUploadError(undefined);
    setIsUploading(true);
    trackUpload(1);
    try {
      const formData = new FormData();
      formData.set("documentId", documentId);
      formData.set("file", await shrinkPicture(file));
      const result = await uploadPictureAction(formData);
      if (!result.success) setUploadError(result.error.message);
      else if (isMounted.current) latest.current.onChange({ ...result.data, alt: latest.current.alt });
      else toast.info("A picture finished uploading after you left the step, so it wasn't added. Please add it again.");
    } catch (error) {
      setUploadError(error instanceof PictureFileError ? error.message : UPLOAD_FAILED);
    } finally {
      setIsUploading(false);
      trackUpload(-1);
    }
  };

  return { isUploading, uploadError, upload, clearError: () => setUploadError(undefined) };
};
