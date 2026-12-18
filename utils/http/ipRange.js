function ipv4Bytes(text) {
  const parts = text.split(".");
  if (parts.length !== 4) return null;

  const out = new Uint8Array(4);
  for (let i = 0; i < 4; i += 1) {
    const part = parts[i];
    if (!/^\d{1,3}$/.test(part)) return null;
    const value = Number(part);
    if (value > 255 || String(value) !== part) return null;
    out[i] = value;
  }
  return out;
}

function readGroups(part, allowIpv4) {
  if (part === "") return [];

  const chunks = part.split(":");
  const groups = [];

  for (let i = 0; i < chunks.length; i += 1) {
    const chunk = chunks[i];

    if (chunk.includes(".")) {
      if (!allowIpv4 || i !== chunks.length - 1) return null;
      const four = ipv4Bytes(chunk);
      if (!four) return null;
      groups.push((four[0] << 8) | four[1], (four[2] << 8) | four[3]);
      continue;
    }

    if (!/^[0-9a-f]{1,4}$/.test(chunk)) return null;
    groups.push(parseInt(chunk, 16));
  }

  return groups;
}

function ipv6Bytes(text) {
  if (!text.includes(":")) return null;

  const halves = text.split("::");
  if (halves.length > 2) return null;

  const head = readGroups(halves[0], halves.length === 1);
  const tail = halves.length === 2 ? readGroups(halves[1], true) : [];
  if (head === null || tail === null) return null;

  let groups;
  if (halves.length === 2) {
    const gap = 8 - head.length - tail.length;
    if (gap < 1) return null;
    groups = [...head, ...new Array(gap).fill(0), ...tail];
  } else {
    groups = head;
  }

  if (groups.length !== 8) return null;

  const out = new Uint8Array(16);
  groups.forEach((group, i) => {
    out[i * 2] = group >> 8;
    out[i * 2 + 1] = group & 255;
  });
  return out;
}

function toBytes(text) {
  const value = String(text ?? "").trim();
  if (!value) return null;
  return ipv4Bytes(value) ?? ipv6Bytes(value);
}

function parseEntry(text) {
  const value = String(text ?? "").trim();
  const slash = value.indexOf("/");

  if (slash === -1) {
    const bytes = toBytes(value);
    if (!bytes) throw new Error(`"${value}" is not an address`);
    return { bytes, bits: bytes.length * 8 };
  }

  const bytes = toBytes(value.slice(0, slash));
  if (!bytes) throw new Error(`"${value}" is not an address and a prefix length`);

  const prefix = value.slice(slash + 1);
  const bits = Number(prefix);
  if (!/^\d+$/.test(prefix) || bits > bytes.length * 8) {
    throw new Error(
      `"${value}" has a prefix length that is not a whole number of bits between 0 and ${
        bytes.length * 8
      }`
    );
  }

  return { bytes: mask(bytes, bits), bits };
}

function mask(bytes, bits) {
  const out = new Uint8Array(bytes);
  for (let i = 0; i < out.length; i += 1) {
    const kept = Math.min(8, Math.max(0, bits - i * 8));
    out[i] &= kept === 0 ? 0 : (0xff << (8 - kept)) & 0xff;
  }
  return out;
}

function inRange(entry, bytes) {
  if (!bytes || bytes.length !== entry.bytes.length) return false;

  const whole = entry.bits >> 3;
  for (let i = 0; i < whole; i += 1) {
    if (bytes[i] !== entry.bytes[i]) return false;
  }

  const spare = entry.bits & 7;
  if (spare === 0) return true;

  const keep = (0xff << (8 - spare)) & 0xff;
  return (bytes[whole] & keep) === entry.bytes[whole];
}

function matchesAny(entries, ip) {
  if (!entries.length) return false;
  const bytes = toBytes(ip);
  return entries.some((entry) => inRange(entry, bytes));
}

function normalizeIp(value) {
  const text = String(value ?? "")
    .trim()
    .toLowerCase();
  return text.startsWith("::ffff:") ? text.slice(7) : text;
}

function parseAllowedIps(raw) {
  if (!raw) return [];

  return raw
    .split(",")
    .map((entry) =>
      entry.includes("/") ? entry.trim().toLowerCase() : normalizeIp(entry)
    )
    .filter(Boolean)
    .map((entry) => {
      let parsed;
      try {
        parsed = parseEntry(entry);
      } catch (error) {
        throw new Error(`ADMIN_ALLOWED_IPS: ${error.message}`);
      }
      if (!entry.includes("/")) return entry;
      if (isMappedIpv4(parsed)) {
        return `${textOf(parsed.bytes.subarray(12))}/${parsed.bits - 96}`;
      }
      return `${textOf(parsed.bytes)}/${parsed.bits}`;
    });
}

function isMappedIpv4(entry) {
  if (entry.bytes.length !== 16 || entry.bits < 96) return false;
  const { bytes } = entry;
  const zeros = bytes.subarray(0, 10).every((byte) => byte === 0);
  return zeros && bytes[10] === 0xff && bytes[11] === 0xff;
}

function textOf(bytes) {
  if (bytes.length === 4) return bytes.join(".");

  const groups = [];
  for (let i = 0; i < 16; i += 2)
    groups.push(((bytes[i] << 8) | bytes[i + 1]).toString(16));

  let bestAt = -1;
  let bestLength = 0;
  let runAt = -1;
  for (let i = 0; i <= groups.length; i += 1) {
    if (i < groups.length && groups[i] === "0") {
      if (runAt === -1) runAt = i;
      continue;
    }
    if (runAt !== -1 && i - runAt > bestLength) {
      bestAt = runAt;
      bestLength = i - runAt;
    }
    runAt = -1;
  }

  if (bestLength < 2) return groups.join(":");
  return `${groups.slice(0, bestAt).join(":")}::${groups.slice(bestAt + bestLength).join(":")}`;
}

module.exports = {
  toBytes,
  parseEntry,
  inRange,
  matchesAny,
  normalizeIp,
  parseAllowedIps,
};
