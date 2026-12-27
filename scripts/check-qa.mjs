import { readFileSync } from "node:fs";

const text = readFileSync("docs/clinova-qa.md", "utf8");
const ids = ["F01","F02","F03","F04","F05","F06","F07","F08","F09","F10","F11","F12","F13","F14","V01","V02","V03","V04","V05","V06","V07","V08","V09","V10","V11","V12","V13","M01","M02","M03","M04","M05","M06","M07","R01","R02","R03","R04","L01","L02","L03"];
const missing = ids.filter((id) => !new RegExp(`\\| ${id} \\|`).test(text));
const duplicated = ids.filter((id) => (text.match(new RegExp(`\\| ${id} \\|`, "g")) || []).length !== 1);
if (missing.length || duplicated.length) {
  console.error({ missing, duplicated });
  process.exit(1);
}
console.log("QA matrix contains each of the 41 IDs once.");
