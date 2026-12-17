import crypto from "node:crypto";

export async function createShipmentDispatch({ referenceCode, carrier, destinationPort }) {
  const apiUrl = process.env.SHIPPING_API_URL;
  const apiKey = process.env.SHIPPING_API_KEY;

  if (apiUrl && apiKey) {
    const res = await fetch(`${apiUrl.replace(/\/$/, "")}/shipments`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ referenceCode, carrier, destinationPort }),
    });
    if (!res.ok) {
      throw new Error(`Shipping carrier API failed (${res.status})`);
    }
    const data = await res.json();
    return {
      provider: "carrier_api",
      carrier: data.carrier || carrier,
      trackingNumber: data.trackingNumber,
    };
  }

  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return {
    provider: "sandbox",
    carrier: carrier || "Reoship Port Launch",
    trackingNumber: `RS-${referenceCode}-${suffix}`,
  };
}
