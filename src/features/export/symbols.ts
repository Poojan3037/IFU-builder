import type { DeviceProfile, ManufacturerType } from "@/features/ifu-wizard/types";
import type { StructuredValues } from "@/features/sections/schema";

/**
 * IS/ISO 15223-1 symbols for the glossary (FR-EXP-04). Pure, so the export thumbnail and the PDF agree.
 * The glyphs are simplified in-house drawings; the final symbol list and artwork need regulatory sign-off
 * (REQUIREMENTS Q3) `[verify]`.
 */
export type SymbolId =
  | "manufacturer"
  | "date_of_manufacture"
  | "use_by"
  | "batch_code"
  | "catalogue_number"
  | "medical_device"
  | "ivd"
  | "importer"
  | "sterile_eo"
  | "sterile_r"
  | "sterile_steam"
  | "sterile"
  | "do_not_resterilise"
  | "do_not_reuse"
  | "do_not_use_if_damaged"
  | "temperature_limit"
  | "humidity_limitation"
  | "keep_away_from_sunlight"
  | "consult_ifu";

export interface SymbolDef {
  id: SymbolId;
  /** ISO 15223-1:2021 reference number `[verify]`. */
  reference: string;
  label: string;
  meaning: string;
  /** Short text drawn in the export thumbnail's tiny symbol frame. */
  glyph: string;
}

export const SYMBOL_CATALOGUE: Record<SymbolId, SymbolDef> = {
  manufacturer: { id: "manufacturer", reference: "5.1.1", label: "Manufacturer", meaning: "Indicates the medical device manufacturer.", glyph: "▲" },
  date_of_manufacture: { id: "date_of_manufacture", reference: "5.1.3", label: "Date of manufacture", meaning: "Indicates the date when the device was manufactured.", glyph: "△" },
  use_by: { id: "use_by", reference: "5.1.4", label: "Use-by date", meaning: "Indicates the date after which the device is not to be used.", glyph: "⌛" },
  batch_code: { id: "batch_code", reference: "5.1.5", label: "Batch code", meaning: "Indicates the manufacturer's batch code so the batch or lot can be identified.", glyph: "LOT" },
  catalogue_number: { id: "catalogue_number", reference: "5.1.6", label: "Catalogue number", meaning: "Indicates the manufacturer's catalogue number so the device can be identified.", glyph: "REF" },
  medical_device: { id: "medical_device", reference: "5.7.7", label: "Medical device", meaning: "Indicates the item is a medical device.", glyph: "MD" },
  ivd: { id: "ivd", reference: "5.5.1", label: "In vitro diagnostic medical device", meaning: "Indicates a device intended for in vitro diagnostic use.", glyph: "IVD" },
  importer: { id: "importer", reference: "5.1.8", label: "Importer", meaning: "Indicates the entity importing the medical device into India.", glyph: "⌂" },
  sterile_eo: { id: "sterile_eo", reference: "5.2.3", label: "Sterilised using ethylene oxide", meaning: "Indicates a device that has been sterilised using ethylene oxide.", glyph: "EO" },
  sterile_r: { id: "sterile_r", reference: "5.2.4", label: "Sterilised using irradiation", meaning: "Indicates a device that has been sterilised using irradiation.", glyph: "R" },
  sterile_steam: { id: "sterile_steam", reference: "5.2.5", label: "Sterilised using steam or dry heat", meaning: "Indicates a device that has been sterilised using steam or dry heat.", glyph: "S" },
  sterile: { id: "sterile", reference: "5.2.1", label: "Sterile", meaning: "Indicates a device that has been subjected to a sterilisation process.", glyph: "STR" },
  do_not_resterilise: { id: "do_not_resterilise", reference: "5.2.6", label: "Do not resterilise", meaning: "Indicates a device that is not to be resterilised.", glyph: "⊘" },
  do_not_reuse: { id: "do_not_reuse", reference: "5.4.2", label: "Do not reuse", meaning: "Indicates a device intended for one use, or for use on a single patient during a single procedure.", glyph: "②" },
  do_not_use_if_damaged: { id: "do_not_use_if_damaged", reference: "5.2.8", label: "Do not use if package is damaged", meaning: "Indicates a device that should not be used if the package has been damaged or opened.", glyph: "⊠" },
  temperature_limit: { id: "temperature_limit", reference: "5.3.7", label: "Temperature limit", meaning: "Indicates the temperature limits to which the device can be safely exposed.", glyph: "°C" },
  humidity_limitation: { id: "humidity_limitation", reference: "5.3.8", label: "Humidity limitation", meaning: "Indicates the range of humidity to which the device can be safely exposed.", glyph: "%" },
  keep_away_from_sunlight: { id: "keep_away_from_sunlight", reference: "5.3.2", label: "Keep away from sunlight", meaning: "Indicates a device that needs protection from light sources.", glyph: "☀" },
  consult_ifu: { id: "consult_ifu", reference: "5.4.3", label: "Consult instructions for use", meaning: "Indicates the need for the user to consult these instructions for use.", glyph: "i" },
};

export interface SymbolSelectionInput {
  profile: DeviceProfile;
  structured: StructuredValues;
  manufacturerType: ManufacturerType;
  modelNumber: string;
}

const sterileSymbol = (method: string | null): SymbolId => {
  switch (method) {
    case "EO":
      return "sterile_eo";
    case "GAMMA":
    case "E_BEAM":
      return "sterile_r";
    case "STEAM":
      return "sterile_steam";
    default:
      return "sterile";
  }
};

/** Auto-selects the symbols a device's label would carry, from Step 1/2 answers and structured fields. */
export const selectSymbols = ({ profile, structured, manufacturerType, modelNumber }: SymbolSelectionInput): SymbolDef[] => {
  const ids: SymbolId[] = ["manufacturer", "date_of_manufacture"];
  if (manufacturerType === "IMPORTER") ids.push("importer");
  if (structured.shelfLifeMonths !== null) ids.push("use_by");
  ids.push("batch_code");
  if (modelNumber.trim() !== "") ids.push("catalogue_number");
  ids.push(profile.category === "IVD" ? "ivd" : "medical_device");

  if (profile.isSterile) ids.push(sterileSymbol(structured.sterilisationMethod), "do_not_use_if_damaged");
  const singleUse = profile.isReusable === false && profile.category !== "SAMD";
  if (profile.isSterile && singleUse) ids.push("do_not_resterilise");
  if (singleUse) ids.push("do_not_reuse");

  if (structured.tempMin !== null || structured.tempMax !== null) ids.push("temperature_limit");
  if (structured.humidity !== null) ids.push("humidity_limitation");
  if (structured.lightSensitive) ids.push("keep_away_from_sunlight");
  ids.push("consult_ifu");

  return ids.map((id) => SYMBOL_CATALOGUE[id]);
};
