const VERSION_PATTERN = /^v(\d+)\.(\d+)$/;

/** v1.0 → v1.1 (WF-05). Unparseable versions restart at v1.1 rather than failing. */
export const bumpMinorVersion = (version: string): string => {
  const match = VERSION_PATTERN.exec(version);
  if (!match) return "v1.1";
  return `v${match[1]}.${Number(match[2]) + 1}`;
};
