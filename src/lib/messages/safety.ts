const EMAIL = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const WHATSAPP = /\bwhats?\s*app\b/i;
const PAYMENT_LINK = /https?:\/\/\S*(?:pay|jazzcash|easypaisa|sadapay|nayapay)\S*/i;
const OFF_PLATFORM_PAY = /\b(?:jazzcash|easypaisa|sadapay|bank transfer|send (?:the )?payment outside|pay me directly)\b/i;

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

export function offPlatformWarnings(text: string): string[] {
  const warnings: string[] = [];
  if (EMAIL.test(text)) warnings.push("This message looks like it includes an email address.");
  if (digitRuns(text).some(looksLikePhone)) warnings.push("This message looks like it includes a phone number.");
  if (WHATSAPP.test(text)) warnings.push("This message looks like it includes a WhatsApp handle.");
  if (PAYMENT_LINK.test(text) || OFF_PLATFORM_PAY.test(text)) {
    warnings.push("This message looks like an off-platform payment request.");
  }
  return warnings;
}

export const OFF_PLATFORM_GUIDANCE =
  "Keep the agreement and any demonstration payment inside Clinova. That record is what the demo uses if a booking is disputed. No real message leaves this demo.";
