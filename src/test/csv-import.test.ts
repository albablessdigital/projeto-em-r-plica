import { describe, expect, it } from "vitest";
import { csvToObjects, parseCsv } from "@/lib/csv";
import { buildImport } from "@/lib/supplier-import";
import { paymentList } from "@/lib/supplier-model";

const header = "id;name;category;categories;city;state;address;description;phones;cover_image_url;gallery_urls;payment_methods;instagram_url;maps_url;display_order;featured;conferir;ratings";

describe("CSV", () => {
  it("lê BOM, ';' e campos com várias linhas", () => {
    const rows = parseCsv('\uFEFFa;b\n"linha 1\nlinha 2";"com ""aspas"""\r\n');
    expect(rows).toEqual([["a", "b"], ["linha 1\nlinha 2", 'com "aspas"']]);
  });
});

describe("Importação", () => {
  const csv =
    "\uFEFF" + header + "\n" +
    'f1;Fornecedor 1;armacoes;["Metal"];SP;sp;Rua 1;"Desc\ncom linha";"[{""isWhatsApp"":true,""number"":""(11) 9999-0000""}]";https://x/a.jpg;["https://x/b.jpg"];"{""pix"":{""accepted"":true},""cash"":{""accepted"":false}}";;;3;true;foto ruim| telefone ;5\n' +
    "f2;;armacoes;;;;;;;;;;;;;;;\n" +
    "f3;Fornecedor 3;xyz;;;;;;;;;;;;;;;\n";
  const { items, errors } = buildImport(csvToObjects(csv));

  it("aceita linha válida e ignora colunas extras", () => {
    expect(items).toHaveLength(1);
    const f = items[0]!;
    expect(f.phones).toEqual([{ number: "1199990000", is_whatsapp: true }]);
    expect(f.pending).toEqual(["foto ruim", "telefone"]);
    expect(f.state).toBe("SP");
    expect(f.featured).toBe(true);
    expect(f.display_order).toBe(3);
    expect(f).not.toHaveProperty("ratings");
  });

  it("aponta erros de nome e categoria", () => {
    expect(errors.map((e) => e.line)).toEqual([3, 4]);
  });

  it("mostra só formas de pagamento aceitas", () => {
    expect(paymentList({ pix: { accepted: true }, cash: { accepted: false }, credit: { accepted: true, note: "até 3x" } })).toEqual(["Pix", "Cartão de crédito (até 3x)"]);
  });
});

import { toCategoryId } from "@/data/categories";

it("aceita as categorias da planilha limpa", () => {
  const nomes = ["Armações", "Solares", "Lentes", "Acessórios", "Gravação", "Equipamentos e laboratório", "Importação"];
  expect(nomes.filter((n) => !toCategoryId(n))).toEqual([]);
});
