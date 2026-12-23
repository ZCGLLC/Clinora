export function splitSelected(value?: string) {
  return (value || "")
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item && item.toLowerCase() !== "any");
}
