import crypto from "node:crypto";

const SANDBOX_SECRET = process.env.PAY_SIGNING_SECRET || "reoship-sandbox-hmac-dev-key";

export async function initiatePayment({ requisitionId, referenceCode, amountCents, currency = "USD" }) {
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (stripeKey) {
    const params = new URLSearchParams({
      amount: String(amountCents),
      currency: currency.toLowerCase(),
      "metadata[requisitionId]": String(requisitionId),
      "metadata[referenceCode]": referenceCode,
    });
    const res = await fetch("https://api.stripe.com/v1/payment_intents", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error?.message || "Stripe payment initiation failed.");
    }
    const signature = crypto
      .createHmac("sha256", SANDBOX_SECRET)
      .update(`${requisitionId}:${data.id}:${amountCents}`)
      .digest("hex");
    return {
      provider: "stripe",
      providerRef: data.id,
      clientSecret: data.client_secret,
      signature,
      amountCents,
      currency,
    };
  }

  const providerRef = `sbx_pi_${crypto.randomBytes(8).toString("hex")}`;
  const signature = crypto
    .createHmac("sha256", SANDBOX_SECRET)
    .update(`${requisitionId}:${providerRef}:${amountCents}`)
    .digest("hex");

  return {
    provider: "sandbox",
    providerRef,
    clientSecret: null,
    signature,
    amountCents,
    currency,
  };
}

export async function verifyPayment({ requisitionId, provider, providerRef, signature, amountCents }) {
  const expectedSig = crypto
    .createHmac("sha256", SANDBOX_SECRET)
    .update(`${requisitionId}:${providerRef}:${amountCents}`)
    .digest("hex");

  const sigBuffer = Buffer.from(String(signature || ""), "hex");
  const expectedBuffer = Buffer.from(expectedSig, "hex");
  if (
    sigBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(sigBuffer, expectedBuffer)
  ) {
    return { verified: false, reason: "Invalid payment verification signature." };
  }

  if (provider === "stripe") {
    const stripeKey = process.env.STRIPE_SECRET_KEY;
    if (!stripeKey) {
      return { verified: false, reason: "Stripe key missing during verification." };
    }
    const res = await fetch(`https://api.stripe.com/v1/payment_intents/${encodeURIComponent(providerRef)}`, {
      headers: { Authorization: `Bearer ${stripeKey}` },
    });
    const data = await res.json();
    if (!res.ok || data.status !== "succeeded") {
      return {
        verified: false,
        reason: `Stripe PaymentIntent status is '${data?.status || "unknown"}', not 'succeeded'.`,
      };
    }
    return { verified: true };
  }

  if (provider === "sandbox") {
    return { verified: true };
  }

  return { verified: false, reason: "Unsupported payment provider." };
}
