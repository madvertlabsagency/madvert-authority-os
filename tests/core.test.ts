import assert from "node:assert/strict";
import { test } from "node:test";

import { render, forward, STAGE_ORDER } from "../src/lib/server/requests";
import { seal, open, newToken, hashToken } from "../src/lib/server/crypto";
import { coerce, getResource } from "../src/lib/server/resource-engine";
import { can, rankOf } from "../src/lib/roles";
import { AI_PROMPTS } from "../src/lib/prompts";
import { DIRECTORY, MADVERT_VERIFIED } from "../src/lib/directory";
import { DEFAULT_TEMPLATES } from "../src/lib/defaults";

test("render fills variables and keeps unknown placeholders visible for review", () => {
  assert.equal(render("Hi {{first_name}}, {{ missing }}!", { first_name: "Ali" }), "Hi Ali, {{ missing }}!");
  assert.equal(render("For {{service_name}}.", {}), "For .");
});

test("forward only advances and never leaves final stages", () => {
  assert.equal(forward("sent", "opened"), "opened");
  assert.equal(forward("visited", "opened"), "visited");
  assert.equal(forward("verified", "sent"), "verified");
  assert.equal(forward("opted_out", "visited"), "opted_out");
  assert.ok(STAGE_ORDER.indexOf("verified") > STAGE_ORDER.indexOf("platform_opened"));
});

test("platform_opened is not treated as a verified review", () => {
  assert.notEqual(forward("platform_opened", "awaiting_verification"), "verified");
});

test("seal/open round-trips and tampering fails", () => {
  const s = seal("secret-value");
  assert.notEqual(s, "secret-value");
  assert.equal(open(s), "secret-value");
  const bad = s.slice(0, -4) + (s.endsWith("AAAA") ? "BBBB" : "AAAA");
  assert.throws(() => open(bad));
});

test("tokens are random and hashed deterministically", () => {
  const a = newToken();
  const b = newToken();
  assert.notEqual(a.token, b.token);
  assert.ok(a.token.length >= 32);
  assert.equal(a.hash, hashToken(a.token));
  assert.notEqual(a.hash, a.token);
  assert.equal(a.hint, a.token.slice(-6));
});

test("coerce validates required fields and types", () => {
  const r = getResource("contacts");
  assert.throws(() => coerce(r, {}));
  const ok = coerce(r, { firstName: "Sara", email: "SARA@EXAMPLE.COM", tags: "a, b" });
  assert.equal(ok.firstName, "Sara");
});

test("role permissions are ordered", () => {
  assert.ok(can("owner", "workspace.manage"));
  assert.ok(!can("member", "workspace.manage"));
  assert.ok(can("viewer", "records.read"));
  assert.ok(!can("viewer", "records.write"));
  assert.ok(rankOf("super_admin") > rankOf("owner"));
});

test("exactly 100 unique AI prompts", () => {
  assert.equal(AI_PROMPTS.length, 100);
  assert.equal(new Set(AI_PROMPTS.map((p) => p.prompt.toLowerCase())).size, 100);
});

test("directory has 50+ platforms and only verified MADVERT profile URLs", () => {
  assert.ok(DIRECTORY.length >= 50);
  for (const [k, v] of Object.entries(MADVERT_VERIFIED)) {
    if (v.verification !== "verified") assert.ok(!v.profileUrl && !v.reviewUrl, `${k} has a URL but is not verified`);
  }
});

test("default templates never offer incentives or gate by rating", () => {
  for (const t of DEFAULT_TEMPLATES) {
    assert.doesNotMatch(t.body, /discount|gift|reward|coupon|only if|5[- ]star/i, t.name);
  }
});
