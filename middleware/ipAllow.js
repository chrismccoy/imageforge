/**
 * IP gate
 *
 * Localhost is always allowed. Any other client IP has to be in the allow list
 */

"use strict";

const { env } = require("../config/env");
const { respond } = require("../utils/http/http");
const { denied } = require("../utils/http/pages");
const { normalizeIp, parseEntry, matchesAny } = require("../utils/http/ipRange");

function isLocalhost(ip) {
  return ip === "::1" || ip === "127.0.0.1" || ip.startsWith("127.");
}

function toEntry(text) {
  const value = String(text ?? "").trim();
  return parseEntry(value.includes("/") ? value.toLowerCase() : normalizeIp(value));
}

function createIpAllow({ allowedIps = env.ADMIN_ALLOWED_IPS } = {}) {
  const entries = allowedIps.map(toEntry);

  return function ipAllow(req, res, next) {
    const ip = normalizeIp(req.ip);
    if (isLocalhost(ip) || matchesAny(entries, ip)) {
      return next();
    }
    res.set("Cache-Control", "no-store");
    res.set("X-Robots-Tag", "noindex");
    return respond(req, res, {
      status: 403,
      message: "Access denied.",
      html: () => denied(res),
    });
  };
}

module.exports = { createIpAllow };
