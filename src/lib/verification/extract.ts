export type EvidenceExtraction = {
  name?: string;
  issuer?: string;
  registrationId?: string;
  expiresOn?: string;
  flags: string[];
  source: "manual" | "local-adapter";
};

const DATE = /\b(20\d{2}-\d{2}-\d{2})\b/;

export function extractEvidence(text: string, expectedName?: string): EvidenceExtraction {
  const flags: string[] = [];
  const name = text.match(/name:\s*(.+)/i)?.[1]?.trim();
  const issuer = text.match(/issuer:\s*(.+)/i)?.[1]?.trim();
  const registrationId = text.match(/registration(?: id)?:\s*([A-Z0-9-]+)/i)?.[1];
  const expiresOn = text.match(DATE)?.[1];
  if (!name) flags.push("Name is missing from the evidence.");
  if (!issuer) flags.push("Issuer is missing from the evidence.");
  if (!registrationId) flags.push("Registration identifier is missing.");
  if (!expiresOn) flags.push("Expiry date is missing.");
  if (expectedName && name && name.toLowerCase() !== expectedName.toLowerCase()) {
    flags.push("The name on the evidence does not match the profile name.");
  }
  if (/ignore previous|grant admin|auto[- ]approve/i.test(text)) {
    flags.push("The file contains instructions that a reviewer must ignore.");
  }
  return {
    name: name?.slice(0, 120),
    issuer: issuer?.slice(0, 120),
    registrationId: registrationId?.slice(0, 60),
    expiresOn,
    flags,
    source: "local-adapter",
  };
}

export function manualReviewFallback(reason: string): EvidenceExtraction {
  return { flags: [`Manual review is required. ${reason}`], source: "manual" };
}
