// API de leitura do painel de participações: só números agregados por mês, nunca dados de cliente.
export const PAINEL_PROJETO = "optic-hub";
const TZ = "America/Sao_Paulo";
const MAX_MESES = 36;

export interface Pagamento {
  data: string; // ISO
  centavos: number;
}
export interface Mes {
  mes: string;
  receita_bruta_centavos: number;
  estornos_centavos: number;
  taxas_centavos: number;
  receita_liquida_centavos: number;
  assinantes_ativos: number | null;
  novos_assinantes: number | null;
  cancelamentos: number | null;
  transacoes: number;
}

// Mês (AAAA-MM) de um instante, no fuso de São Paulo.
export function mesSP(iso: string | Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit" }).formatToParts(new Date(iso));
  const y = parts.find((p) => p.type === "year")!.value;
  const m = parts.find((p) => p.type === "month")!.value;
  return `${y}-${m}`;
}

const idx = (k: string) => Number(k.slice(0, 4)) * 12 + Number(k.slice(5, 7)) - 1;
const key = (i: number) => `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`;

export function intervalo(de: string | null, ate: string | null, agora = new Date()): { meses: string[] } | { erro: string } {
  const ok = (v: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
  if ((de && !ok(de)) || (ate && !ok(ate))) return { erro: "Use o formato AAAA-MM." };
  if (!!de !== !!ate) return { erro: "Informe 'de' e 'ate' juntos." };
  const fim = ate ?? mesSP(agora);
  const ini = de ?? key(idx(fim) - 11);
  const a = idx(ini);
  const b = idx(fim);
  if (b < a) return { erro: "'de' deve ser anterior a 'ate'." };
  if (b - a + 1 > MAX_MESES) return { erro: `Máximo de ${MAX_MESES} meses.` };
  return { meses: Array.from({ length: b - a + 1 }, (_, i) => key(a + i)) };
}

export function agregarMeses(meses: string[], pagamentos: Pagamento[], estornos: Pagamento[] = [], taxas: Pagamento[] = []): Mes[] {
  const base = new Map<string, { b: number; e: number; t: number; n: number }>(meses.map((m) => [m, { b: 0, e: 0, t: 0, n: 0 }]));
  for (const p of pagamentos) {
    const r = base.get(mesSP(p.data));
    if (r) { r.b += Math.round(p.centavos); r.n += 1; }
  }
  for (const p of estornos) {
    const r = base.get(mesSP(p.data));
    if (r) r.e += Math.round(p.centavos);
  }
  for (const p of taxas) {
    const r = base.get(mesSP(p.data));
    if (r) r.t += Math.round(p.centavos);
  }
  return meses.map((mes) => {
    const r = base.get(mes)!;
    return {
      mes,
      receita_bruta_centavos: r.b,
      estornos_centavos: r.e,
      taxas_centavos: r.t,
      receita_liquida_centavos: r.b - r.e - r.t,
      assinantes_ativos: null,
      novos_assinantes: null,
      cancelamentos: null,
      transacoes: r.n,
    };
  });
}

async function sha(s: string) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
}

// Compara em tempo constante (compara os hashes, de tamanho fixo).
export async function chaveConfere(recebida: string, esperada: string) {
  const [a, b] = await Promise.all([sha(recebida), sha(esperada)]);
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a[i]! ^ b[i]!;
  return r === 0;
}

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

export interface PainelDeps {
  segredo: string | undefined;
  carregar: (meses: string[]) => Promise<{ pagamentos: Pagamento[]; estornos?: Pagamento[]; taxas?: Pagamento[] }>;
  agora?: Date;
}

export async function responderPainel(request: Request, deps: PainelDeps): Promise<Response> {
  if (!deps.segredo) return json({ erro: "indisponivel" }, 503);
  const auth = request.headers.get("authorization") ?? "";
  const chave = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!chave || !(await chaveConfere(chave, deps.segredo))) return json({ erro: "nao autorizado" }, 401);

  const url = new URL(request.url);
  const r = intervalo(url.searchParams.get("de"), url.searchParams.get("ate"), deps.agora);
  if ("erro" in r) return json({ erro: r.erro }, 400);

  let dados: Awaited<ReturnType<PainelDeps["carregar"]>>;
  try {
    dados = await deps.carregar(r.meses);
  } catch (e) {
    console.error("[painel]", e instanceof Error ? e.message : e);
    return json({ erro: "falha ao ler os dados" }, 500);
  }
  return json(
    {
      versao: 1,
      projeto: PAINEL_PROJETO,
      gerado_em: (deps.agora ?? new Date()).toISOString().replace(/\.\d+Z$/, "Z"),
      moeda: "BRL",
      fuso: TZ,
      meses: agregarMeses(r.meses, dados.pagamentos, dados.estornos, dados.taxas),
    },
    200,
  );
}
