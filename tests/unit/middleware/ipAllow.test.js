"use strict";

process.env.ADMIN_ALLOWED_IPS = "";
process.env.TRUST_PROXY = "";

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { spawnSync } = require("child_process");
const { createIpAllow } = require("../../../middleware/ipAllow");

const ROOT = path.join(__dirname, "..", "..", "..");

function run(ipAllow, ip) {
  const headers = {};
  let status = null;
  let passed = false;
  const res = {
    set(name, value) {
      headers[name] = value;
      return this;
    },
    status(code) {
      status = code;
      return this;
    },
    json() {
      return this;
    },
  };
  ipAllow(
    {
      ip,
      originalUrl: "/api/x",
      headers: { accept: "application/json" },
      accepts: () => "json",
      xhr: true,
    },
    res,
    () => {
      passed = true;
    }
  );
  return { passed, status, headers };
}

function loadConfig(env) {
  return spawnSync(process.execPath, ["-e", 'require("./config/env")'], {
    cwd: ROOT,
    encoding: "utf8",
    env: { ...process.env, ...env },
  });
}

test("an empty list lets in localhost only", () => {
  const ipAllow = createIpAllow({ allowedIps: [] });
  assert.equal(run(ipAllow, "127.0.0.1").passed, true);
  assert.equal(run(ipAllow, "::1").passed, true);
  assert.equal(run(ipAllow, "::ffff:127.0.0.1").passed, true);
  assert.equal(run(ipAllow, "203.0.113.4").passed, false);
});

test("CIDR ranges match IPv4 and IPv6 addresses inside them", () => {
  const ipAllow = createIpAllow({
    allowedIps: ["198.51.100.0/24", "2001:DB8::/32"],
  });
  assert.equal(run(ipAllow, "198.51.100.200").passed, true);
  assert.equal(run(ipAllow, "::ffff:198.51.100.7").passed, true);
  assert.equal(run(ipAllow, "198.51.101.1").passed, false);
  assert.equal(run(ipAllow, "2001:db8:1234::9").passed, true);
  assert.equal(run(ipAllow, "2001:db9::1").passed, false);
});

test("a refused address gets no-store and noindex", () => {
  const ipAllow = createIpAllow({ allowedIps: ["203.0.113.4"] });
  const refused = run(ipAllow, "8.8.8.8");
  assert.equal(refused.passed, false);
  assert.equal(refused.status, 403);
  assert.equal(refused.headers["Cache-Control"], "no-store");
  assert.equal(refused.headers["X-Robots-Tag"], "noindex");
});

test("ADMIN_ALLOWED_IPS without TRUST_PROXY stops the app at startup", () => {
  const result = loadConfig({ ADMIN_ALLOWED_IPS: "203.0.113.4", TRUST_PROXY: "" });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /ADMIN_ALLOWED_IPS needs TRUST_PROXY/);
});

test("a bad ADMIN_ALLOWED_IPS entry stops the app at startup", () => {
  const result = loadConfig({
    ADMIN_ALLOWED_IPS: "not-an-ip",
    TRUST_PROXY: "true",
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /ADMIN_ALLOWED_IPS: "not-an-ip" is not an address/);
});

test("ADMIN_ALLOWED_IPS with TRUST_PROXY loads", () => {
  const result = loadConfig({
    ADMIN_ALLOWED_IPS: "203.0.113.4, 10.0.0.0/8, ::1",
    TRUST_PROXY: "true",
  });
  assert.equal(result.status, 0, result.stderr);
});
