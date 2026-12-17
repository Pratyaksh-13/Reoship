export function parseBomText(text) {
  const lines = String(text || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const items = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (i === 0 && /part|item|desc|qty|quantity/i.test(line)) {
      continue;
    }

    if (line.includes(",")) {
      const cols = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
      if (cols.length >= 2) {
        const hasPartCol = cols.length >= 3 && /^[A-Z0-9-]{3,}$/i.test(cols[0]);
        const partNumber = hasPartCol ? cols[0] : "";
        const description = hasPartCol ? cols[1] : cols[0];
        const qtyRaw = hasPartCol ? cols[2] : cols[1];
        const qty = Number.parseFloat(qtyRaw);
        const unit = (hasPartCol ? cols[3] : cols[2]) || "pcs";
        const specs = (hasPartCol ? cols[4] : cols[3]) || "";
        if (description) {
          items.push({
            partNumber,
            description,
            quantity: Number.isFinite(qty) ? qty : 1,
            unit,
            specs,
          });
          continue;
        }
      }
    }

    const qtyMatch = line.match(/^(\d+(?:\.\d+)?)\s*(pcs|coils|sets|kg|liters|units|boxes)?\s+(?:of\s+)?(.+)$/i);
    if (qtyMatch) {
      items.push({
        partNumber: "",
        description: qtyMatch[3].trim(),
        quantity: Number.parseFloat(qtyMatch[1]),
        unit: qtyMatch[2] || "pcs",
        specs: "",
      });
    } else {
      items.push({
        partNumber: "",
        description: line,
        quantity: 1,
        unit: "pcs",
        specs: "",
      });
    }
  }

  return items;
}
