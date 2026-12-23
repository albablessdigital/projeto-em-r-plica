const TOLERANCE = 5 * 60; // segundos

// Confere se o aviso veio mesmo do Stripe: HMAC-SHA256 de "hora.corpo" com o segredo do webhook.
export async function validSignature(body: string, header: string | null, secret: string, now = Date.now()): Promise<boolean> {
  const parts = (header ?? "").split(",").map((p) => p.trim().split("="));
  const t = parts.find(([k]) => k === "t")?.[1] ?? "";
  if (!/^\d+$/.test(t) || Math.abs(now / 1000 - Number(t)) > TOLERANCE) return false;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  for (const [k, v = ""] of parts) {
    if (k !== "v1" || !/^[0-9a-f]{64}$/i.test(v)) continue;
    const sig = Uint8Array.from(v.match(/../g)!, (h) => parseInt(h, 16));
    if (await crypto.subtle.verify("HMAC", key, sig, enc.encode(`${t}.${body}`))) return true;
  }
  return false;
}
