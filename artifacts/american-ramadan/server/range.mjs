// Parse a single HTTP byte range ("bytes=0-99", "bytes=100-", "bytes=-50") against a file size.
// Returns null when there is no usable Range header (send the whole file),
// "invalid" when the range cannot be satisfied (answer 416), or { start, end } inclusive.
export function parseRange(header, size) {
  if (typeof header !== "string") return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match || (match[1] === "" && match[2] === "")) return null;
  let start;
  let end;
  if (match[1] === "") {
    const suffix = Number(match[2]);
    if (suffix === 0) return "invalid";
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(match[1]);
    end = match[2] === "" ? size - 1 : Math.min(Number(match[2]), size - 1);
  }
  if (size === 0 || start >= size || start > end) return "invalid";
  return { start, end };
}
