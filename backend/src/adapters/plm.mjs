export function getPlmStatus() {
  const configured = Boolean(process.env.PLM_API_URL && process.env.PLM_API_TOKEN);
  return {
    configured,
    provider: configured ? "external_plm" : "unconfigured",
  };
}

export async function fetchPlmBom({ assemblyId, useSandboxSample = false }) {
  const apiUrl = process.env.PLM_API_URL;
  const apiToken = process.env.PLM_API_TOKEN;

  if (apiUrl && apiToken) {
    const res = await fetch(`${apiUrl.replace(/\/$/, "")}/boms/${encodeURIComponent(assemblyId)}`, {
      headers: { Authorization: `Bearer ${apiToken}` },
    });
    if (!res.ok) {
      throw new Error(`PLM API returned ${res.status}`);
    }
    return await res.json();
  }

  if (!useSandboxSample) {
    const err = new Error(
      "PLM integration is not configured (set PLM_API_URL and PLM_API_TOKEN), or pass useSandboxSample=true for sandbox data.",
    );
    err.code = "PLM_NOT_CONFIGURED";
    throw err;
  }

  return {
    source: "sandbox_plm",
    assemblyId: assemblyId || "PLM-DECK-2026",
    items: [
      {
        partNumber: "IMPA-590812",
        description: "Hydraulic filter kit",
        quantity: 12,
        unit: "pcs",
        specs: "High-pressure marine grade",
      },
      {
        partNumber: "IMPA-331044",
        description: "Deck safety harnesses",
        quantity: 8,
        unit: "pcs",
        specs: "EN 361 certified",
      },
      {
        partNumber: "IMPA-210408",
        description: "Mooring rope coil (220m)",
        quantity: 2,
        unit: "coils",
        specs: "48mm polypropylene",
      },
    ],
  };
}
