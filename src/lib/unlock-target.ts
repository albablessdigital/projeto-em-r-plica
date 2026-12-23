import type { Plan } from "./payment-rules";

// Guarda qual fornecedor a pessoa queria ver, para voltar a ele depois do login e do Pix.
const KEY = "unlock-target";
const DAY = 24 * 60 * 60 * 1000;
let paidAt = 0;

export const unlockTarget = {
  set(id: string) {
    try {
      localStorage.setItem(KEY, JSON.stringify({ id, at: Date.now() }));
    } catch {
      /* sem armazenamento: depois do Pix cai na tela de conta liberada */
    }
  },
  get(): string | null {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as { id?: unknown; at?: unknown } | null;
      return typeof v?.id === "string" && typeof v.at === "number" && Date.now() - v.at < DAY ? v.id : null;
    } catch {
      return null;
    }
  },
  clear() {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* sem armazenamento */
    }
  },
};

// "Pagamento recebido" aparece só logo depois do pagamento.
export const markPaid = () => void (paidAt = Date.now());
export const justPaid = () => Date.now() - paidAt < 3 * 60 * 1000;

// Plano escolhido antes do login (acesso completo ou só o PDF).
const PLAN = "chosen-plan";
export const chosenPlan = {
  set(plan: Plan) {
    try {
      sessionStorage.setItem(PLAN, plan);
    } catch {
      /* sem armazenamento: vale o plano completo */
    }
  },
  get(): Plan | null {
    try {
      const v = sessionStorage.getItem(PLAN);
      return v === "pdf" || v === "acesso" ? v : null;
    } catch {
      return null;
    }
  },
  clear() {
    try {
      sessionStorage.removeItem(PLAN);
    } catch {
      /* sem armazenamento */
    }
  },
};
