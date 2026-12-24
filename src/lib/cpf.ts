// Validação de CPF/CNPJ (formato e dígitos verificadores). Desde julho de 2026 o CNPJ pode ter letras.
export function cleanDoc(v: string) {
  return v.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function maskDoc(v: string) {
  const d = cleanDoc(v).slice(0, 14);
  if (/^\d{0,11}$/.test(d)) return d.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  return d.replace(/^(\w{2})(\w)/, "$1.$2").replace(/^(\w{2})\.(\w{3})(\w)/, "$1.$2.$3").replace(/\.(\w{3})(\w)/, ".$1/$2").replace(/(\/\w{4})(\w)/, "$1-$2");
}

function cpfOk(d: string) {
  if (!/^\d{11}$/.test(d) || /^(\d)\1+$/.test(d)) return false;
  const calc = (n: number) => {
    let sum = 0;
    for (let i = 0; i < n; i++) sum += Number(d[i]) * (n + 1 - i);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return calc(9) === Number(d[9]) && calc(10) === Number(d[10]);
}

function cnpjOk(d: string) {
  if (!/^[A-Z0-9]{12}\d{2}$/.test(d) || /^(\d)\1+$/.test(d)) return false;
  const calc = (n: number) => {
    const w = n === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    let sum = 0;
    for (let i = 0; i < n; i++) sum += (d.charCodeAt(i) - 48) * w[i]!; // letra vale o código menos 48
    const r = sum % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return calc(12) === Number(d[12]) && calc(13) === Number(d[13]);
}

export function isValidCpfCnpj(v: string) {
  const d = cleanDoc(v);
  return cpfOk(d) || cnpjOk(d);
}
