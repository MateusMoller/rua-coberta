import { randomBytes, scrypt as scryptCb, timingSafeEqual, type ScryptOptions } from "node:crypto";

// Hash de senha no formato "scrypt$<sal>$<hash>" (base64url).
const PARAMS: ScryptOptions = { N: 16384, r: 8, p: 1 };
const TAMANHO = 32;

function scrypt(senha: string, sal: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scryptCb(senha, sal, TAMANHO, PARAMS, (err, chave) => (err ? reject(err) : resolve(chave))),
  );
}

export async function gerarHashSenha(senha: string): Promise<string> {
  const sal = randomBytes(16);
  const hash = await scrypt(senha, sal);
  return `scrypt$${sal.toString("base64url")}$${hash.toString("base64url")}`;
}

export async function conferirSenha(senha: string, armazenado: string): Promise<boolean> {
  const [algo, salB64, hashB64] = armazenado.split("$");
  if (algo !== "scrypt" || !salB64 || !hashB64) return false;
  const esperado = Buffer.from(hashB64, "base64url");
  const obtido = await scrypt(senha, Buffer.from(salB64, "base64url"));
  return esperado.length === obtido.length && timingSafeEqual(esperado, obtido);
}
