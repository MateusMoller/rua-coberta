// Conversão entre o texto que o restaurante digita ("52,00") e centavos (5200), sem usar float.

const LIMITE_CENTAVOS = 100_000_00; // R$ 100.000,00

// Aceita "52", "52,5", "52,50", "R$ 52,50", "1.200,00" e "52.50". Devolve null se não for um valor válido.
export function reaisParaCentavos(texto: string): number | null {
  const s = texto.replace(/R\$/gi, "").replace(/\s/g, "");
  if (!s) return null;

  let inteiro: string;
  let fracao = "";
  if (s.includes(",")) {
    const partes = s.split(",");
    if (partes.length !== 2) return null;
    inteiro = partes[0]!.replace(/\.(?=\d{3}(\.|$))/g, "");
    fracao = partes[1]!;
  } else if (/^\d+\.\d{1,2}$/.test(s)) {
    [inteiro, fracao] = s.split(".") as [string, string];
  } else {
    inteiro = s.replace(/\.(?=\d{3}(\.|$))/g, ""); // "1.200" = mil e duzentos
  }

  if (!/^\d+$/.test(inteiro) || !/^\d{0,2}$/.test(fracao)) return null;
  const centavos = Number(inteiro) * 100 + Number(fracao.padEnd(2, "0"));
  if (!Number.isSafeInteger(centavos) || centavos > LIMITE_CENTAVOS) return null;
  return centavos;
}

// Para preencher os campos do formulário: 5200 → "52,00".
export function centavosParaTexto(centavos: number): string {
  return `${Math.floor(centavos / 100)},${String(centavos % 100).padStart(2, "0")}`;
}
