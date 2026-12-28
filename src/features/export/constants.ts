export const EXPORT_HISTORY_LIMIT = 10;

/** Progress labels shown while the server renders the PDF. */
export const GENERATION_STEPS = ["Rendering pages…", "Embedding fonts…", "Finalising…"] as const;

export const downloadUrl = (exportId: string) => `/api/exports/${encodeURIComponent(exportId)}/download`;
