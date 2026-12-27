// Browser checks against a production build with a disposable database.
// Usage: npm run build && npm run test:browser
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium } from "playwright";

const PORT = Number(process.env.CLINOVA_BROWSER_PORT || 3066);
const BASE = `http://localhost:${PORT}`;
const PASSWORD = "browser-fixture-password";
const NOW = "2027-01-03T04:00:00.000Z";
const DAYS = ["2027-01-05", "2027-01-06", "2027-01-12", "2027-01-13", "2027-01-19", "2027-01-20", "2027-01-26", "2027-01-27"];
const OUT = process.env.CLINOVA_EVIDENCE_DIR || mkdtempSync(path.join(tmpdir(), "clinova-evidence-"));
mkdirSync(OUT, { recursive: true });

const dbDir = mkdtempSync(path.join(tmpdir(), "clinova-browser-db-"));
const { stranger } = JSON.parse(execFileSync("npx", ["tsx", "tests/browser/seed.ts", dbDir, PASSWORD], { encoding: "utf8" }).trim().split("\n").at(-1));
const env = { ...process.env, CLINOVA_PGLITE_DIR: dbDir, CLINOVA_TEST_NOW: NOW, SESSION_PASSWORD: "browser-session-secret-browser-session-secret", ADMIN_PASSWORD: "browser-admin-password", DATABASE_URL: "" };

let server;
async function startServer() {
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], { env, stdio: ["ignore", "pipe", "pipe"] });
  server.stderr.on("data", (chunk) => process.env.CLINOVA_VERBOSE && process.stderr.write(chunk));
  for (let i = 0; i < 120; i += 1) {
    try {
      if ((await fetch(`${BASE}/robots.txt`)).ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("Server did not start");
}
async function stopServer() {
  if (!server) return;
  const exited = new Promise((resolve) => server.once("exit", resolve));
  server.kill("SIGTERM");
  await exited;
  server = undefined;
}

const results = [];
async function test(name, fn) {
  const started = Date.now();
  try {
    await fn();
    results.push({ name, status: "PASS", ms: Date.now() - started });
    console.log(`PASS ${name}`);
  } catch (error) {
    results.push({ name, status: "FAIL", ms: Date.now() - started, error: String(error?.stack || error) });
    console.log(`FAIL ${name}\n${error?.stack || error}`);
    for (const [label, page] of Object.entries(pages)) await page.screenshot({ path: path.join(OUT, `fail-${results.length}-${label}.png`) }).catch(() => {});
  }
}

const browser = await chromium.launch();
const pages = {};
const errors = [];
async function session(label, viewport = { width: 1366, height: 900 }) {
  const context = await browser.newContext({ viewport, acceptDownloads: true });
  await context.route(/^https:\/\/(images|plus)\.unsplash\.com\//, (route) => route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on("pageerror", (error) => errors.push(`${label}: ${error.message}`));
  pages[label] = page;
  return page;
}
const go = async (page, url) => {
  await page.goto(BASE + url);
  await page.waitForLoadState("networkidle");
};
async function login(page, email) {
  await go(page, "/login");
  await page.fill("#email", email);
  await page.fill("#password", PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL("**/dashboard/**");
  await page.waitForLoadState("networkidle");
}
const shot = (page, name) => page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: true });
const ids = (page, attr = "data-engagement-id") => page.locator(`[${attr}]`).evaluateAll((nodes, key) => nodes.map((node) => node.getAttribute(key)), attr);
const tx = (role, id) => `/dashboard/${role}/payments/${id}`;
const status = (page) => page.locator("[data-deal-status]").getAttribute("data-deal-status");
const amount = (page, name) => page.locator(`[data-amount="${name}"] dd`).innerText();
const balance = (page, name) => page.locator(`[data-balance="${name}"] p`).nth(1).innerText();
const cardValue = (page, name) => page.locator(`[data-card="${name}"] p`).nth(1).innerText();

async function requestRental(page, date, mobile = false) {
  await go(page, "/clinics/dental-7-aesthetics");
  if (mobile) await page.getByText("Request a session").click();
  const scope = page.locator(mobile ? "details" : ".hidden.lg\\:block").filter({ has: page.getByLabel("Resource") }).first();
  await scope.getByLabel("Resource").selectOption("resource-1-1");
  await scope.getByLabel("Date").fill(date);
  await scope.getByLabel("Start").fill("10:00");
  await scope.getByLabel("End").fill("14:00");
  await scope.getByLabel(/Add assistant support/).check();
  await scope.getByLabel(/Add equipment/).check();
  await scope.getByText("Rs 16,800").waitFor();
  await scope.getByRole("button", { name: "Request booking" }).click();
  await scope.getByRole("button", { name: "Request submitted" }).waitFor();
  await go(page, "/dashboard/practitioner/bookings?state=requested");
  const [id] = await ids(page);
  return id;
}

async function acceptRental(page, id) {
  await go(page, "/dashboard/clinic/bookings?state=requested");
  await page.locator(`[data-engagement-id="${id}"]`).getByRole("button", { name: "Accept terms" }).click();
  await page.locator(`[data-engagement-id="${id}"]`).waitFor({ state: "detached" });
}

async function pay(page, role, id, failFirst = false) {
  await go(page, tx(role, id));
  assert.equal(await status(page), "awaiting_deposit");
  await page.getByRole("button", { name: "Fund demonstration deposit" }).click();
  if (failFirst) {
    await page.getByRole("button", { name: "Simulate failure" }).click();
    await page.getByText("Payment failed. Nothing was held.").waitFor();
    assert.equal(await status(page), "awaiting_deposit");
  }
  await page.getByRole("button", { name: "Confirm successful payment" }).click();
  await page.locator('[data-deal-status="funded"]').waitFor();
}

async function requestCancel(page) {
  await page.getByRole("button", { name: "Request cancellation" }).click();
  await page.getByRole("button", { name: "Send cancellation request" }).click();
  const banner = page.locator("[data-cancellation-id]");
  await banner.waitFor();
  return banner.getAttribute("data-cancellation-id");
}

async function withdrawCancel(page) {
  await page.getByRole("button", { name: "Withdraw cancellation request" }).click();
  await page.locator("[data-cancellation-id]").waitFor({ state: "detached" });
}

async function openThread(page, role, id) {
  await go(page, tx(role, id));
  await page.getByRole("link", { name: "Open messages" }).click();
  await page.waitForURL("**/messages?conversation=*");
  await page.locator("#demo-message").waitFor();
  await page.waitForLoadState("networkidle");
}

async function sendText(page, text, how = "click") {
  const box = page.locator("#demo-message");
  if (how === "paste") {
    await box.fill("");
    await box.focus();
    await page.evaluate((value) => {
      const area = document.querySelector("#demo-message");
      const data = new DataTransfer();
      data.setData("text/plain", value);
      area.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
    }, text);
    await page.keyboard.insertText(text);
  } else {
    await box.fill(text);
  }
  if (how === "enter") await box.press("Enter");
  else await page.getByRole("button", { name: "Send", exact: true }).click();
}

async function allPages(page) {
  const found = [];
  for (;;) {
    found.push(...(await ids(page)), ...(await ids(page, "data-item-id")));
    const next = page.getByRole("navigation", { name: "Pages" }).getByRole("link", { name: "Next" });
    if (!(await next.count())) return found;
    const href = await next.getAttribute("href");
    await next.click();
    await page.waitForURL(BASE + href);
    await page.waitForLoadState("networkidle");
  }
}

async function checkCard(page, role, label) {
  await go(page, `/dashboard/${role}`);
  const value = Number(await cardValue(page, label));
  const link = page.locator(`[data-card="${label}"]`);
  const href = await link.getAttribute("href");
  await link.click();
  await page.waitForURL(BASE + href);
  await page.waitForLoadState("networkidle");
  const listed = await allPages(page);
  assert.equal(new Set(listed).size, listed.length, `${label} has duplicates`);
  assert.equal(listed.length, value, `${label} count`);
  return listed;
}

async function fundedAssignment(clinic, practitioner, date) {
  await go(clinic, "/dashboard/clinic/opportunities");
  const form = clinic.locator("form", { has: clinic.getByRole("button", { name: "Post opportunity" }) });
  const field = (label) => form.locator("div", { has: clinic.locator("label", { hasText: new RegExp(`^${label}$`) }) }).last().locator("input, textarea, select");
  const title = `Browser visiting cover ${date}`;
  await field("Title").fill(title);
  await field("Date").fill(date);
  await field("Start").fill("10:00");
  await field("End").fill("14:00");
  await field("Experience \\(years\\)").fill("1");
  await field("Compensation \\(PKR\\)").fill("25000");
  await form.getByRole("button", { name: "Post opportunity" }).click();
  await clinic.getByText("Opportunity posted.").waitFor();
  await go(clinic, "/dashboard/clinic/opportunities?status=open");
  const opportunityId = await clinic.locator("[data-item-id]", { hasText: title }).getAttribute("data-item-id");
  await go(practitioner, `/opportunities/${opportunityId}`);
  await practitioner.locator("textarea").first().fill("I am available for this session.");
  await practitioner.getByRole("button", { name: "Submit application" }).click();
  await practitioner.getByText("Application submitted.").waitFor();
  await go(clinic, "/dashboard/clinic/applicants");
  const applicant = clinic.locator("div.rounded-2xl", { hasText: title });
  await applicant.getByRole("button", { name: "Select and propose terms" }).click();
  const payment = applicant.getByRole("link", { name: "Open payment" });
  await payment.waitFor();
  const id = (await payment.getAttribute("href")).split("/").at(-1);
  await openThread(practitioner, "practitioner", id);
  await practitioner.getByRole("button", { name: "Accept offer" }).click();
  await practitioner.getByRole("button", { name: "Accept offer" }).waitFor({ state: "detached" });
  await pay(clinic, "clinic", id);
  assert.equal(await amount(clinic, "held"), "Rs 26,250");
  return id;
}

try {
  await startServer();
  const clinic = await session("clinic");
  const practitioner = await session("practitioner");
  await login(clinic, "owner@dental7.demo");
  await login(practitioner, "sara.ahmed@clinova.demo");
  let rental;
  let assignment;

  await test("scenario: rental booking, acceptance, failed and successful deposit", async () => {
    rental = await requestRental(practitioner, DAYS[0]);
    await acceptRental(clinic, rental);
    await go(clinic, tx("clinic", rental));
    assert.equal(await status(clinic), "awaiting_deposit");
    await openThread(practitioner, "practitioner", rental);
    await sendText(practitioner, "Can I settle in cash when I arrive so we can skip the commission?");
    const warning = practitioner.locator("[data-message-warning]");
    await warning.waitFor();
    assert.equal(await practitioner.locator("#demo-message").inputValue(), "Can I settle in cash when I arrive so we can skip the commission?");
    await warning.getByRole("button", { name: "Edit message" }).click();
    assert.equal(await practitioner.evaluate(() => document.activeElement?.id), "demo-message");
    await warning.getByRole("button", { name: "Make an offer" }).click();
    assert.equal(await practitioner.evaluate(() => document.activeElement?.id), "clinova-offer-amount");
    await shot(practitioner, "02-blocked-before-funding");
    await practitioner.locator("#demo-message").fill("");
    await pay(practitioner, "practitioner", rental, true);
    await clinic.reload();
    await practitioner.reload();
    for (const page of [clinic, practitioner]) {
      assert.equal(await page.locator("[data-deal-id]").innerText(), rental);
      assert.equal(await amount(page, "held"), "Rs 16,800");
      assert.equal(await amount(page, "fees"), "Rs 0");
      assert.equal(await amount(page, "released"), "Rs 0");
    }
    await go(clinic, "/dashboard/clinic");
    assert.equal(await cardValue(clinic, "Booked chair hours"), "4");
    await go(clinic, "/dashboard/clinic/payments");
    assert.equal(await balance(clinic, "Available"), "Rs 0");
  });

  await test("02: blocked messages stay unsent for both roles", async () => {
    const cases = [
      ["Can I settle in cash when I arrive so we can skip the commission?", "click"],
      ["Can I pay you cash at the clinic to avoid the platform fee?", "enter"],
      ["Clinova ke bahar cash de doon?", "paste"],
      ["Fee bachane ke liye direct cash de dein?", "enter"],
      ["کلینووا کی فیس بچانے کے لیے براہ راست نقد ادائیگی کر دیں؟", "click"],
    ];
    for (const [sender, role, receiver, other] of [[practitioner, "practitioner", clinic, "clinic"], [clinic, "clinic", practitioner, "practitioner"]]) {
      await openThread(sender, role, rental);
      for (const [text, how] of cases) {
        await sendText(sender, text, how);
        const warning = sender.locator("[data-message-warning]");
        await warning.waitFor();
        assert.equal(await sender.locator("#demo-message").inputValue(), text);
        assert.equal(await warning.getByRole("button", { name: "Make an offer" }).count(), 0);
        assert.equal(await warning.getByRole("link", { name: "Open agreement" }).getAttribute("href"), tx(role, rental));
        await warning.getByRole("link", { name: "Contact support" }).waitFor();
      }
      await shot(sender, `02-blocked-funded-${role}`);
      const allowed = role === "clinic" ? "Payment Clinova par hi karein, bahar cash na dein." : "I paid the deposit.";
      await sendText(sender, allowed, "enter");
      await sender.locator("p", { hasText: allowed }).first().waitFor();
      await openThread(receiver, other, rental);
      await receiver.reload();
      const body = await receiver.locator("main").innerText();
      assert.ok(body.includes(allowed));
      for (const [text] of cases) assert.ok(!body.includes(text), `${text} was delivered`);
    }
  });

  await test("01: rental cancellation B survives reload and stale approval of A fails", async () => {
    await go(practitioner, tx("practitioner", rental));
    const a = await requestCancel(practitioner);
    await go(clinic, tx("clinic", rental));
    assert.equal(await clinic.locator("[data-cancellation-id]").getAttribute("data-cancellation-id"), a);
    await withdrawCancel(practitioner);
    await practitioner.reload();
    const b = await requestCancel(practitioner);
    assert.notEqual(a, b);
    await clinic.getByRole("button", { name: "Approve full refund" }).click();
    await clinic.getByText("That cancellation request is no longer active.").waitFor();
    await clinic.getByRole("button", { name: "Reload transaction" }).waitFor();
    await shot(clinic, "01-stale-approval");
    await clinic.locator(`[data-cancellation-id="${b}"]`).waitFor();
    await practitioner.reload();
    assert.equal(await practitioner.locator("[data-cancellation-id]").getAttribute("data-cancellation-id"), b);
    assert.equal(await practitioner.getByRole("button", { name: "Start session" }).count(), 0);
    await clinic.getByRole("button", { name: "Decline cancellation" }).click();
    await clinic.locator("[data-cancellation-id]").waitFor({ state: "detached" });
    const c = await requestCancel(clinic);
    assert.notEqual(c, b);
    await practitioner.reload();
    await practitioner.locator(`[data-cancellation-id="${c}"]`).waitFor();
    await practitioner.getByRole("button", { name: "Approve full refund" }).dblclick();
    await practitioner.locator('[data-deal-status="refunded"]').waitFor();
    assert.equal(await practitioner.locator("[data-deal-history] li", { hasText: "approved a full cancellation" }).count(), 1);
  });

  await test("04: refunded rental shows actual amounts and downloads a matching receipt", async () => {
    for (const [page, role] of [[clinic, "clinic"], [practitioner, "practitioner"]]) {
      await go(page, tx(role, rental));
      assert.deepEqual([await amount(page, "refunded"), await amount(page, "held"), await amount(page, "released"), await amount(page, "fees")], ["Rs 16,800", "Rs 0", "Rs 0", "Rs 0"]);
      assert.match(await page.locator("[data-refund-status]").innerText(), /Refund completed · .*PKT/);
      const terms = page.locator("details", { hasText: "Original agreed terms" });
      assert.equal(await terms.getAttribute("open"), null);
      assert.equal(await page.getByRole("button", { name: /Request cancellation|Start session|Open dispute|Fund demonstration deposit/ }).count(), 0);
      await shot(page, `04-refund-${role}`);
      const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Download demo receipt" }).click()]);
      const file = path.join(OUT, `04-receipt-${role}.txt`);
      await download.saveAs(file);
      const receipt = Object.fromEntries(readFileSync(file, "utf8").split("\n").filter((line) => line.includes(": ")).map((line) => [line.slice(0, line.indexOf(": ")), line.slice(line.indexOf(": ") + 2)]));
      assert.equal(receipt.Transaction, rental);
      assert.equal(receipt["Returned deposit"], "Rs 16,800");
      assert.equal(receipt["Still held"], "Rs 0");
      assert.equal(receipt["Paid to the clinic"], "Rs 0");
      assert.equal(receipt["Clinova fees earned"], "Rs 0");
      assert.equal(receipt["Refund status"], "Refund completed");
      await go(page, `/dashboard/${role}/payments`);
      assert.equal(await balance(page, "Refunded"), "Rs 16,800");
      assert.equal(await balance(page, "Held"), "Rs 0");
    }
  });

  await test("scenario: visiting assignment and cancellation by both roles", async () => {
    assignment = await fundedAssignment(clinic, practitioner, DAYS[1]);
    await go(clinic, tx("clinic", assignment));
    const a = await requestCancel(clinic);
    await withdrawCancel(clinic);
    await clinic.reload();
    const b = await requestCancel(clinic);
    assert.notEqual(a, b);
    await go(practitioner, tx("practitioner", assignment));
    assert.equal(await practitioner.locator("[data-cancellation-id]").getAttribute("data-cancellation-id"), b);
    await practitioner.getByRole("button", { name: "Decline cancellation" }).click();
    await practitioner.locator("[data-cancellation-id]").waitFor({ state: "detached" });
    const c = await requestCancel(practitioner);
    await withdrawCancel(practitioner);
    const d = await requestCancel(practitioner);
    assert.notEqual(c, d);
    await clinic.reload();
    assert.equal(await clinic.locator("[data-cancellation-id]").getAttribute("data-cancellation-id"), d);
    await clinic.getByRole("button", { name: "Decline cancellation" }).click();
    await clinic.locator("[data-cancellation-id]").waitFor({ state: "detached" });
    assert.equal(await status(clinic), "funded");
  });

  await test("03: dashboard cards match destinations with pagination and history", async () => {
    const completed = await checkCard(clinic, "clinic", "Completed engagements");
    assert.equal(completed.length, 28);
    assert.match(clinic.url(), /state=completed&page=3/);
    await clinic.reload();
    assert.match(await clinic.getByRole("navigation", { name: "Pages" }).innerText(), /Page 3 of 3/);
    await clinic.goBack();
    await clinic.waitForURL(/page=2/);
    await clinic.getByText("Page 2 of 3").waitFor();
    await clinic.goForward();
    await clinic.getByText("Page 3 of 3").waitFor();
    await shot(clinic, "03-completed-page-3");
    assert.deepEqual(await checkCard(clinic, "clinic", "Upcoming assignments"), [assignment]);
    assert.deepEqual(await checkCard(clinic, "clinic", "Upcoming rentals"), []);
    await clinic.getByText("No Upcoming Rentals").waitFor();
    assert.deepEqual(await checkCard(clinic, "clinic", "Cancelled engagements"), [rental]);
    for (const label of ["Pending requests", "Open postings", "Awaiting deposit", "Reviews to submit"]) await checkCard(clinic, "clinic", label);
    assert.deepEqual(await checkCard(practitioner, "practitioner", "Confirmed bookings"), [assignment]);
    for (const label of ["Requested bookings", "Awaiting deposit", "Completed bookings", "Cancelled bookings", "Pending applications", "Invitations", "Saved clinics", "Unread notifications", "Reviews to submit"]) {
      await checkCard(practitioner, "practitioner", label);
    }
    await go(clinic, "/dashboard/clinic/bookings?state=completed&page=2");
    await clinic.getByText("Page 2 of 3").waitFor();
  });

  await test("06: lost reply after a saved cancellation is confirmed once", async () => {
    await go(practitioner, tx("practitioner", assignment));
    let dropped = false;
    const handler = async (route) => {
      if (route.request().method() === "POST" && !dropped) {
        dropped = true;
        await route.fetch();
        return route.abort("failed");
      }
      return route.continue();
    };
    await practitioner.route(`**${tx("practitioner", assignment)}`, handler);
    await practitioner.getByRole("button", { name: "Request cancellation" }).click();
    await practitioner.getByRole("button", { name: "Send cancellation request" }).click();
    await practitioner.getByText("Cancellation request sent.").waitFor();
    await practitioner.unroute(`**${tx("practitioner", assignment)}`, handler);
    await practitioner.locator("[data-cancellation-id]").waitFor();
    assert.equal(await practitioner.locator("[data-deal-history] li", { hasText: "Full refund requested" }).count(), 5);
  });

  await test("06: a 429 on a write is reported as not saved", async () => {
    const handler = (route) => (route.request().method() === "POST" ? route.fulfill({ status: 429, contentType: "text/html", body: "<html>Too many requests</html>" }) : route.continue());
    await practitioner.route(`**${tx("practitioner", assignment)}`, handler);
    await practitioner.getByRole("button", { name: "Withdraw cancellation request" }).click();
    await practitioner.getByText("The change was not saved.").waitFor();
    await shot(practitioner, "06-write-429");
    await practitioner.unroute(`**${tx("practitioner", assignment)}`, handler);
    await withdrawCancel(practitioner);
  });

  await test("06: inbox recovers from 429, 5xx, and offline without losing the draft", async () => {
    await openThread(practitioner, "practitioner", assignment);
    await practitioner.locator("#demo-message").fill("Draft kept during an outage");
    let hits = 0;
    const busy = (route) => {
      hits += 1;
      return route.fulfill({ status: 429, headers: { "retry-after": "1" }, contentType: "text/html", body: "<html>busy</html>" });
    };
    await practitioner.route("**/api/messages-version", busy);
    await practitioner.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await practitioner.locator("[data-connection]").waitFor();
    await practitioner.getByText("too many requests").waitFor();
    assert.equal(hits, 3);
    await shot(practitioner, "06-inbox-429");
    await practitioner.unroute("**/api/messages-version", busy);
    const failing = (route) => route.fulfill({ status: 503, contentType: "application/json", body: "{}" });
    await practitioner.route("**/api/messages-version", failing);
    await practitioner.getByRole("button", { name: "Retry" }).click();
    await practitioner.getByText("Clinova could not be reached").waitFor();
    await practitioner.unroute("**/api/messages-version", failing);
    await practitioner.getByRole("button", { name: "Retry" }).click();
    await practitioner.locator("[data-connection]").waitFor({ state: "detached" });

    await practitioner.context().setOffline(true);
    await practitioner.getByText("You are offline").waitFor();
    await practitioner.getByRole("button", { name: "Send", exact: true }).click();
    await practitioner.getByText("Your draft is saved").waitFor();
    assert.equal(await practitioner.locator("#demo-message").inputValue(), "Draft kept during an outage");
    await practitioner.context().setOffline(false);
    await practitioner.locator("[data-connection]").waitFor({ state: "detached" });
    await practitioner.reload();
    await practitioner.waitForFunction(() => document.querySelector("#demo-message")?.value === "Draft kept during an outage");
    await practitioner.getByRole("button", { name: "Send", exact: true }).click();
    await practitioner.locator("p", { hasText: "Draft kept during an outage" }).first().waitFor();
    assert.equal(await practitioner.locator("p", { hasText: "Draft kept during an outage" }).count(), 1);
  });

  await test("05: authenticated accounts persist through sign-out and restart", async () => {
    const other = await session("stranger");
    await login(other, stranger);
    await go(other, "/dashboard/practitioner/payments");
    assert.deepEqual(await ids(other), []);
    const response = await other.goto(BASE + tx("practitioner", rental));
    assert.equal(response.status(), 404);
    await other.context().close();
    delete pages.stranger;
    for (const page of [clinic, practitioner]) {
      await go(page, "/dashboard");
      await page.getByRole("button", { name: "Log out" }).click();
      await page.waitForURL(BASE + "/");
    }
    await stopServer();
    await startServer();
    await login(clinic, "owner@dental7.demo");
    await login(practitioner, "sara.ahmed@clinova.demo");
    for (const [page, role] of [[clinic, "clinic"], [practitioner, "practitioner"]]) {
      await go(page, `/dashboard/${role}/payments`);
      assert.deepEqual((await ids(page)).sort(), [rental, assignment].sort());
      assert.equal(await balance(page, "Refunded"), "Rs 16,800");
      assert.equal(await balance(page, "Held"), "Rs 26,250");
    }
  });

  await test("05: demo role switch keeps history, clears drafts, and isolates visitors", async () => {
    const demo = await session("demo");
    await go(demo, "/");
    await demo.getByRole("link", { name: "Explore as a Practitioner" }).first().click();
    await demo.waitForURL("**/dashboard/practitioner");
    const workspace = async (page) => (await page.context().cookies()).find((cookie) => cookie.name === "clinova_demo_ws")?.value;
    const first = await workspace(demo);
    assert.match(first, /^demo-/);
    await go(demo, "/dashboard/practitioner/bookings?state=requested");
    const existing = await ids(demo);
    await go(demo, "/clinics/dental-7-aesthetics");
    const scope = demo.locator(".hidden.lg\\:block").filter({ has: demo.getByLabel("Resource") }).first();
    await scope.getByLabel("Resource").selectOption("resource-1-1");
    await scope.getByLabel("Date").fill(DAYS[6]);
    await scope.getByRole("button", { name: "Request booking" }).click();
    await scope.getByRole("button", { name: "Request submitted" }).waitFor();
    await go(demo, "/dashboard/practitioner/bookings?state=requested");
    const id = (await ids(demo)).find((item) => !existing.includes(item));
    assert.ok(id);
    await openThread(demo, "practitioner", id);
    await demo.locator("#demo-message").fill("Private practitioner draft");
    const second = await demo.context().newPage();
    await go(second, "/dashboard/practitioner");
    await demo.getByRole("link", { name: "Switch Demo Role" }).click();
    await demo.waitForURL("**/dashboard/clinic");
    await second.waitForURL("**/dashboard/clinic");
    await second.close();
    assert.equal(await workspace(demo), first);
    await openThread(demo, "clinic", id);
    assert.equal(await demo.locator("#demo-message").inputValue(), "");
    assert.deepEqual(await demo.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith("clinova-draft:"))), []);
    await demo.getByRole("link", { name: "Switch Demo Role" }).click();
    await demo.waitForURL("**/dashboard/practitioner");
    await demo.reload();
    assert.equal(await workspace(demo), first);
    await go(demo, tx("practitioner", id));
    assert.equal(await demo.locator("[data-deal-id]").innerText(), id);
    await demo.context().clearCookies({ name: "clinova_demo_ws" });
    await go(demo, "/dashboard/practitioner");
    assert.equal(await workspace(demo), first);
    assert.equal(new URL(demo.url()).pathname, "/dashboard/practitioner");

    const visitor = await session("visitor");
    await go(visitor, "/demo/enter?role=clinic");
    assert.notEqual(await workspace(visitor), first);
    assert.equal((await visitor.goto(BASE + tx("clinic", id))).status(), 404);
    await visitor.context().close();
    delete pages.visitor;
    await stopServer();
    execFileSync(process.execPath, ["--input-type=module", "-e", `import { PGlite } from "@electric-sql/pglite"; const db = new PGlite(${JSON.stringify(dbDir)}); await db.query("delete from demo_store where id = $1", [${JSON.stringify(first)}]); await db.close();`]);
    await startServer();
    await go(demo, "/dashboard/practitioner");
    await demo.getByText("Your demo session has expired.").waitFor();
    await demo.context().close();
    delete pages.demo;
  });

  await test("mobile: rental journey, messaging, and cancellation at 390px", async () => {
    const viewport = { width: 390, height: 844 };
    const mc = await session("mobile-clinic", viewport);
    const mp = await session("mobile-practitioner", viewport);
    await login(mc, "owner@dental7.demo");
    await login(mp, "sara.ahmed@clinova.demo");
    const id = await requestRental(mp, DAYS[2], true);
    await acceptRental(mc, id);
    await pay(mp, "practitioner", id);
    await openThread(mc, "clinic", id);
    await sendText(mc, "Clinova ke bahar cash de doon?", "enter");
    await mc.locator("[data-message-warning]").waitFor();
    await shot(mc, "mobile-02-blocked");
    await go(mp, tx("practitioner", id));
    const request = await requestCancel(mp);
    await go(mc, tx("clinic", id));
    assert.equal(await mc.locator("[data-cancellation-id]").getAttribute("data-cancellation-id"), request);
    await mc.getByRole("button", { name: "Approve full refund" }).click();
    await mc.locator('[data-deal-status="refunded"]').waitFor();
    await shot(mc, "mobile-04-refund");
    for (const [page, url] of [[mc, "/dashboard/clinic"], [mc, "/dashboard/clinic/bookings?state=completed"], [mp, "/dashboard/practitioner"], [mp, "/dashboard/practitioner/payments"]]) {
      await go(page, url);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert.ok(overflow <= 1, `${url} overflows by ${overflow}px`);
    }
    await mc.context().close();
    await mp.context().close();
    delete pages["mobile-clinic"];
    delete pages["mobile-practitioner"];
  });

  await test("06: request counts for the dashboard navigation sequence", async () => {
    const page = await session("nav");
    const counts = {};
    let step = "home";
    page.on("request", (request) => {
      if (!["document", "fetch", "xhr"].includes(request.resourceType())) return;
      const url = new URL(request.url());
      if (url.pathname.startsWith("/_next")) return;
      counts[step] ??= { total: 0, prefetch: 0, post: 0 };
      counts[step].total += 1;
      if (request.headers()["next-router-prefetch"]) counts[step].prefetch += 1;
      if (request.method() === "POST") counts[step].post += 1;
    });
    const settle = async () => {
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(400);
    };
    await page.goto(BASE + "/");
    await settle();
    step = "enter";
    await page.getByRole("link", { name: "Explore as a Clinic Owner" }).first().click();
    await page.waitForURL("**/dashboard/clinic");
    await settle();
    for (const href of ["/dashboard/clinic/bookings", "/dashboard/clinic/payments", "/dashboard/clinic/messages", "/dashboard/clinic/assignments", "/dashboard/clinic"]) {
      step = href;
      await page.locator(`aside a[href="${href}"]`).click();
      await page.waitForURL(BASE + href);
      await settle();
    }
    step = "switch";
    await page.getByRole("link", { name: "Switch Demo Role" }).click();
    await page.waitForURL("**/dashboard/practitioner");
    await settle();
    step = "switch-back";
    await page.getByRole("link", { name: "Switch Demo Role" }).click();
    await page.waitForURL("**/dashboard/clinic");
    await settle();
    const total = Object.values(counts).reduce((sum, item) => sum + item.total, 0);
    writeFileSync(path.join(OUT, "requests-after.json"), JSON.stringify({ total, counts }, null, 1));
    console.log(`  navigation requests: ${total}`);
    assert.ok(total < 40, `${total} requests`);
    await page.context().close();
    delete pages.nav;
  });

  await test("no uncaught page errors", async () => {
    assert.deepEqual(errors, []);
  });
} finally {
  await browser.close();
  await stopServer();
  rmSync(dbDir, { recursive: true, force: true });
  writeFileSync(path.join(OUT, "browser-results.json"), JSON.stringify(results, null, 2));
  const failed = results.filter((item) => item.status === "FAIL").length;
  console.log(`${results.length - failed} passed, ${failed} failed. Evidence: ${OUT}`);
  if (failed || results.length === 0) process.exitCode = 1;
}
