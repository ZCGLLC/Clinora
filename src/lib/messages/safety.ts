const EMAIL = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const WHATSAPP = /\bwhats?\s*app\b/i;
const PAYMENT_LINK = /https?:\/\/\S*(?:pay|jazzcash|easypaisa|sadapay|nayapay)\S*/i;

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

function fold(text: string): string {
  return text
    .normalize("NFKC")
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF\u00AD]/g, "")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[هۃة]/g, "ہ")
    .replace(/[أإآ]/g, "ا")
    .replace(/[’‘`´]/g, "'")
    .toLowerCase();
}

export function normalizeMessage(text: string): string {
  return fold(text)
    .replace(/'/g, "")
    .replace(/[^\p{L}\p{N}@\s]/gu, " ")
    .replace(/\s+/g, " ")
    .replace(/(?:^| )((?:\p{L} ){2,}\p{L})(?= |$)/gu, (run) => ` ${run.replace(/ /g, "")}`)
    .trim();
}

const words = (list: string[]) => new RegExp(`(?:^| )(?:${list.map(fold).join("|")})(?= |$)`);

const CASH = words(["cash", "kaish", "kash", "nakad", "naqd", "naqad", "nakd", "نقد", "کیش", "کیشی", "نقدی"]);
const PAY = words([
  "pay", "pays", "paying", "paid", "payment", "payments", "settle", "settles", "settling", "settled", "settlement",
  "transfer", "send", "sending", "deposit", "money", "rent", "fee", "fees",
  "paise", "paisay", "pese", "paisa", "raqam", "adaigi", "adaegi", "ada", "hisaab", "hisab",
  "de doon", "de dun", "dedun", "dedo", "de do", "de dein", "de den", "dedein", "de dijiye", "de dena", "de denge",
  "de dunga", "de dungi", "dein", "dena", "bhej", "bhejo", "bhejein", "bhejna", "bhej do", "le lo", "le lein", "lein",
  "ادائیگی", "ادا", "پیسے", "پیسوں", "رقم", "فیس", "دیں", "دو", "دوں", "دینا", "دیجیے", "دیجئے", "بھیج", "بھیجیں", "بھیجو", "لیں", "لو", "حساب",
]);
const OUTSIDE = words([
  "outside", "off platform", "offplatform", "off app", "off the app", "off site", "offline", "directly", "direct", "personally",
  "privately", "between us", "among ourselves", "under the table", "in person", "on arrival", "when i arrive", "on the side", "on the spot",
  "at the clinic", "at reception", "instead of", "bypass", "bypassing", "skip clinova", "without clinova", "without the app",
  "without the platform", "not through clinova", "not via clinova", "rather than clinova", "rather than through clinova",
  "bahar", "baahar", "bahr", "seedha", "seedhe", "seedhi", "sidha", "sidhe", "aapas mein", "apas mein", "haath mein", "hath mein",
  "haathon haath", "hathon hath", "clinova ke baghair", "clinova ke bina", "app ke baghair", "app ke bina",
  "باہر", "براہ راست", "براہراست", "ڈائریکٹ", "ڈائرکٹ", "سیدھا", "سیدھے", "سیدھی", "اپس میں", "ہاتھ میں", "ہاتھوں ہاتھ",
  "کلینووا کے بغیر", "ایپ کے بغیر", "کلینک پر", "کلینک میں", "ذاتی طور پر", "بغیر کلینووا",
]);
const STRONG_OUTSIDE = words([
  "outside clinova", "outside the app", "outside the platform", "outside of clinova", "outside of the app", "outside of the platform",
  "off platform", "offplatform", "off app", "off the app", "without clinova", "without the app", "without the platform",
  "instead of clinova", "instead of through clinova", "instead of on clinova", "instead of using clinova", "rather than clinova",
  "rather than through clinova", "bypass clinova", "bypass the app", "bypass the platform", "under the table",
  "pay me directly", "pay you directly", "pay him directly", "pay her directly", "pay us directly", "pay them directly",
  "pay directly", "directly to me", "directly to you", "directly to the clinic", "directly to my account",
  "payment outside", "pay outside", "paying outside", "settle outside", "settle directly",
  "clinova ke bahar", "clinova ke baahar", "app ke bahar", "app ke baahar", "platform ke bahar", "clinova ke baghair", "clinova ke bina",
  "کلینووا کے باہر", "کلینووا سے باہر", "ایپ کے باہر", "ایپ سے باہر", "پلیٹ فارم کے باہر", "کلینووا کے بغیر", "ایپ کے بغیر",
]);
const FEE = words(["fee", "fees", "commission", "commision", "commissions", "charges", "deduction", "kamishan", "kamishon", "فیس", "کمیشن", "چارجز", "کٹوتی"]);
const AVOID = words([
  "skip", "skipping", "avoid", "avoiding", "save", "saving", "dodge", "bypass", "escape", "cut out", "get around", "get past",
  "without", "dont pay", "do not pay", "not pay", "wont pay", "waive", "drop", "minus", "bachane", "bachao", "bacha", "bachayein",
  "bach jaye", "bach jayegi", "bachenge", "bach jainge", "bachne", "bach", "bachain", "bachana", "bachane ke liye", "bachao ge",
  "بچانے", "بچا", "بچائیں", "بچ جائے", "بچ جائے گی", "بچانا", "بچنے", "بچ", "بغیر", "سے بچنے", "نہ دیں", "نہیں دیں گے",
]);
const WALLET = words([
  "jazzcash", "jazz cash", "easypaisa", "easy paisa", "sadapay", "sada pay", "nayapay", "naya pay", "raast", "iban",
  "bank transfer", "bank account", "account number", "personal account", "to my account", "to your account", "into my account", "into your account",
  "جیز کیش", "جیزکیش", "ایزی پیسہ", "ایزیپیسہ", "بینک ٹرانسفر", "بینک اکاؤنٹ", "اکاؤنٹ نمبر", "میرے اکاؤنٹ", "اپ کے اکاؤنٹ",
]);
const NEGATED = words([
  "do not", "dont", "never", "should not", "shouldnt", "must not", "mustnt", "will not", "wont", "cannot", "cant", "can not",
  "avoid paying", "refuse", "no cash", "not accept", "not allowed", "not permitted", "prohibited", "forbidden", "against the rules",
  "is not allowed", "isnt allowed", "not accepted", "isnt accepted", "i dont", "we dont", "please refrain", "refrain from",
  "mat", "na", "nahi", "nahin", "nhi", "naa", "mana", "manaa", "ijazat nahi",
  "نہ", "نہیں", "مت", "منع", "اجازت نہیں",
]);
const ON_PLATFORM = words([
  "on clinova", "through clinova", "via clinova", "in clinova", "inside clinova", "within clinova", "using clinova",
  "clinova par", "clinova pe", "clinova per", "clinova se hi", "کلینووا پر", "کلینووا کے ذریعے", "کلینووا میں",
]);

function clauses(text: string): string[] {
  return fold(text)
    .split(/[.!?;\n۔؟،؛]+|,(?!\d)| (?:but|however|lekin|magar|لیکن|مگر) /)
    .map(normalizeMessage)
    .filter(Boolean);
}

function feeAvoidance(text: string): boolean {
  if (!FEE.test(text) || !AVOID.test(text)) return false;
  const tokens = text.split(" ");
  const feeAt = tokens.map((t, i) => (FEE.test(t) ? i : -1)).filter((i) => i >= 0);
  return feeAt.some((i) => AVOID.test(tokens.slice(Math.max(0, i - 4), i + 5).join(" ")));
}

function isWarning(clause: string): boolean {
  // "so we don't pay the fee" states a motive, not a warning.
  const stripped = clause
    .replace(/(?:^| )why (?:dont|do not|cant|cannot|shouldnt|should not|not) (?:we|you|i)(?= |$)/g, "")
    .replace(/(?:^| )(?:kyun|kyon|kiun) (?:na|nahi|nahin)(?= |$)/g, "")
    .replace(/(?:^| )کیوں (?:نہ|نہیں)(?= |$)/g, "")
    .replace(/(?:dont|do not|not|wont|will not|never) (?:have to )?pay (?:the |any |a )?(?:platform |clinova )?(?:fees?|commission)/g, "")
    .replace(/(?:fees?|commission) (?:na|nahi|mat) (?:deni|dene|dein|do|lage|lagegi)/g, "")
    .replace(/(?:فیس|کمیشن) (?:نہ|نہیں|مت) \S+/g, "");
  return NEGATED.test(stripped);
}

function clauseRequestsOffPlatform(clause: string): boolean {
  const cash = CASH.test(clause);
  const pay = PAY.test(clause);
  const wallet = WALLET.test(clause);
  const outside = OUTSIDE.test(clause);
  const strong = STRONG_OUTSIDE.test(clause);
  const avoid = feeAvoidance(clause);
  if (!cash && !pay && !wallet && !strong) return false;
  if (isWarning(clause)) return false;
  if (wallet) return true;
  if (strong && (pay || cash)) return true;
  if (cash && (outside || avoid)) return true;
  if (cash && /(?:^| )(?:pay|paying|settle|settling|settlement|payment|transfer)(?: |$)/.test(clause) && !ON_PLATFORM.test(clause)) return true;
  if (cash && /(?:^| )(?:de doon|de dun|dedun|dedo|de do|de dein|de den|dedein|de dijiye|de dena|de denge|de dunga|de dungi|دے دیں|دے دو|دے دوں)(?= |$)/.test(clause)) return true;
  if (pay && /(?:^| )(?:money|payment|pay|settle)(?: \S+){0,3} (?:in person|privately|between us|on the side|offline)(?= |$)/.test(clause)) return true;
  if (pay && avoid && (outside || /(?:^| )(?:we|lets|let us|us|can|could|shall|should|kar|karein|karo|کریں)(?= |$)/.test(clause))) return true;
  if (pay && /(?:^| )(?:directly|direct|براہ راست|ڈائریکٹ|seedha|seedhe)(?= |$)/.test(clause) && !ON_PLATFORM.test(clause)) {
    return /(?:^| )(?:pay|payment|settle|transfer|paise|paisay|raqam|adaigi|ادائیگی|پیسے|رقم|ادا)(?= |$)/.test(clause);
  }
  return false;
}

export function isOffPlatformPaymentRequest(text: string): boolean {
  if (!text) return false;
  const folded = fold(text);
  if (PAYMENT_LINK.test(folded)) return true;
  const parts = clauses(text);
  if (parts.some(clauseRequestsOffPlatform)) return true;
  // A request can be split across neighbouring clauses.
  const open = parts.filter((part) => !isWarning(part) && !ON_PLATFORM.test(part));
  if (open.length < 2) return false;
  const joined = open.join(" ");
  return CASH.test(joined) && (STRONG_OUTSIDE.test(joined) || feeAvoidance(joined) || open.some((part, i) => CASH.test(part) && [open[i - 1], open[i + 1]].some((next) => next && feeAvoidance(next))));
}

export function anyOffPlatformPaymentRequest(...values: Array<string | string[] | undefined | null>): boolean {
  return values.flat().some((value) => typeof value === "string" && isOffPlatformPaymentRequest(value));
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
