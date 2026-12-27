const EMAIL = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const WHATSAPP = /\bwhats?\s*app\b/i;
const PAYMENT_LINK = /https?:\/\/\S*(?:pay|jazzcash|easypaisa|sadapay|nayapay)\S*/i;
const OFF_PLATFORM_PAY =
  /\b(?:jazzcash|easypaisa|sadapay|nayapay|bank transfer|bank account|send (?:the )?payment outside|pay(?:ment)? outside|pay me directly|off[- ]platform payment)\b/i;

function digitRuns(text: string): string[] {
  return text.match(/\+?\d[\d\s-]{8,}\d/g) ?? [];
}

function looksLikePhone(run: string): boolean {
  const digits = run.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 13) return false;
  if (digits.startsWith("92") && digits.length >= 12) return true;
  if (digits.startsWith("03") && digits.length === 11) return true;
  if (digits.startsWith("3") && digits.length === 10) return true;
  return false;
}

export function normalizeMessage(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9@.\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function warnsAgainstOffPlatform(text: string): boolean {
  return /\b(?:do not|don t|dont|never|nahi|mat)\b.{0,40}\b(?:pay|cash|bahar|outside|jazzcash|easypaisa)\b/.test(text)
    || /\bkeep (?:the )?payment on clinova\b/.test(text);
}

function asksForOffPlatformSettlement(text: string): boolean {
  if (PAYMENT_LINK.test(text) || OFF_PLATFORM_PAY.test(text)) return true;
  const normalized = normalizeMessage(text);
  if (warnsAgainstOffPlatform(normalized)) return false;
  const cash = /\b(?:cash|nakad|naqd)\b/.test(normalized);
  const outside = /\b(?:outside|bahar|directly|direct|instead)\b/.test(normalized) || /\bke bahar\b/.test(normalized);
  const payVerb = /\b(?:pay|paid|payment|de doon|de do|de dein|bhejo|bhej|send)\b/.test(normalized);
  if (cash && payVerb && (outside || /\bclinova\b/.test(normalized) || /\binstead\b/.test(normalized) || /\bfee\b/.test(normalized) || /\bavoid\b/.test(normalized))) return true;
  if (/\bfee bachane\b/.test(normalized) && cash) return true;
  if (/\bclinova ke bahar\b/.test(normalized) && (cash || payVerb)) return true;
  if (/\b(?:pay|payment).{0,24}\b(?:whatsapp|cash)\b/.test(normalized) && outside) return true;
  if (/\bpay you directly\b/.test(normalized) || /\bpay me in cash\b/.test(normalized)) return true;
  if (/\bdirectly in cash\b/.test(normalized)) return true;
  return false;
}

export function isOffPlatformPaymentRequest(text: string): boolean {
  return asksForOffPlatformSettlement(text);
}

export function offPlatformWarnings(text: string): string[] {
  const warnings: string[] = [];
  if (EMAIL.test(text)) warnings.push("This message looks like it includes an email address.");
  if (digitRuns(text).some(looksLikePhone)) warnings.push("This message looks like it includes a phone number.");
  if (WHATSAPP.test(text)) warnings.push("This message looks like it includes a WhatsApp handle.");
  if (isOffPlatformPaymentRequest(text)) {
    warnings.push("This message looks like an off-platform payment request.");
  }
  return warnings;
}

export const OFF_PLATFORM_GUIDANCE =
  "Keep the agreement and any demonstration payment inside Clinova. That record is what the demo uses if a booking is disputed. No real message leaves this demo.";

export const PAYMENT_REQUEST_BLOCKED =
  "Explicit off-platform payment requests cannot be delivered. Use the in-platform offer so both fees, the deposit and the payout stay on the demonstration record.";
