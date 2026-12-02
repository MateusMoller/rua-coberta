// Receptor mínimo do webhook da Rua Coberta para fornecedores de PDV.
// Node 18+, sem dependências. Uso: WEBHOOK_SECRET=... node receptor-pdv.js
// Valida a assinatura, rejeita entregas velhas e ignora entregas repetidas.

const http = require("node:http");
const crypto = require("node:crypto");

const SECRET = process.env.WEBHOOK_SECRET;
const PORT = process.env.PORT || 4000;
const vistos = new Set(); // em produção: guardar X-RC-Delivery no banco do PDV

if (!SECRET) { console.error("Defina WEBHOOK_SECRET"); process.exit(1); }

function assinaturaValida(timestamp, corpo, recebida) {
  const esperada = "sha256=" + crypto.createHmac("sha256", SECRET).update(`${timestamp}.${corpo}`).digest("hex");
  const a = Buffer.from(esperada), b = Buffer.from(recebida || "");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

http.createServer((req, res) => {
  if (req.method !== "POST") { res.writeHead(405).end(); return; }
  let corpo = "";
  req.on("data", (c) => { corpo += c; });
  req.on("end", () => {
    const ts = req.headers["x-rc-timestamp"];
    const sig = req.headers["x-rc-signature"];
    const delivery = req.headers["x-rc-delivery"];

    if (!ts || Math.abs(Date.now() / 1000 - Number(ts)) > 300) { res.writeHead(401).end("timestamp"); return; }
    if (!assinaturaValida(ts, corpo, sig)) { res.writeHead(401).end("assinatura"); return; }
    if (vistos.has(delivery)) { res.writeHead(200).end("repetido"); return; }
    vistos.add(delivery);

    const pedido = JSON.parse(corpo);
    console.log(`Mesa ${pedido.mesa} · pedido ${pedido.pedido_numero}`);
    for (const i of pedido.itens) console.log(`  ${i.qtd}x ${i.nome} ${i.opcoes.map((o) => o.nome).join(", ")} ${i.obs || ""}`);
    // Aqui o PDV cria o pedido no próprio sistema. Responder 2xx em até 10 s.
    res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ ok: true }));
  });
}).listen(PORT, () => console.log(`Receptor ouvindo na porta ${PORT}`));
