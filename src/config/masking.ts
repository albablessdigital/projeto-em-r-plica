// Mascaramento da vitrine (pedido do Bruno, 14/12/2026):
// quem não pagou não vê nome, foto real, cidade nem descrição do fornecedor —
// só a categoria, com a ilustração genérica dela, e as condições comerciais.
// Categorias nesta lista ficam abertas de graça, como isca.
// Para liberar outra categoria, é só acrescentar o id aqui (e no SQL
// docs/sql/mascaramento-1-trava.sql, que fecha a leitura direta no banco).
export const FREE_CATEGORY_IDS: readonly string[] = ["importacao"];

export function isFreeCategory(category: string) {
  return FREE_CATEGORY_IDS.includes(category);
}

// Título genérico do cartão mascarado. Nunca usar dado do fornecedor aqui.
export function maskedTitle(categoryLabel: string | undefined) {
  return categoryLabel ? `Fornecedor de ${categoryLabel}` : "Fornecedor";
}
