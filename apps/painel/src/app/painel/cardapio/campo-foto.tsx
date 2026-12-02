"use client";

import Image from "next/image";
import { useRef, useState, type ReactNode } from "react";
import { FOTO_LADO_MAX, FOTO_MAX_BYTES } from "@/lib/cardapio/foto";
import { enviarFotoAcao } from "./actions";

// Reduz a foto no navegador (lado maior até 1280 px, WebP) antes de enviar:
// foto de celular de 5 MB vira algo em torno de 200 KB, e a orientação da câmera é respeitada.
async function reduzir(arquivo: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
  } catch {
    throw new Error("Não consegui abrir essa imagem. Use uma foto JPG, PNG ou WebP.");
  }
  const escala = Math.min(1, FOTO_LADO_MAX / Math.max(bitmap.width, bitmap.height));
  const largura = Math.max(1, Math.round(bitmap.width * escala));
  const altura = Math.max(1, Math.round(bitmap.height * escala));
  const canvas = document.createElement("canvas");
  canvas.width = largura;
  canvas.height = altura;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Seu navegador não conseguiu preparar a foto.");
  ctx.fillStyle = "#ffffff"; // fundo branco para PNG transparente
  ctx.fillRect(0, 0, largura, altura);
  ctx.drawImage(bitmap, 0, 0, largura, altura);
  bitmap.close();

  const gerar = (tipo: string, qualidade: number) =>
    new Promise<Blob | null>((ok) => canvas.toBlob(ok, tipo, qualidade));
  const webp = await gerar("image/webp", 0.82);
  if (webp && webp.type === "image/webp") return webp;
  const jpg = await gerar("image/jpeg", 0.85); // navegador sem WebP
  if (!jpg) throw new Error("Seu navegador não conseguiu preparar a foto.");
  return jpg;
}

export function CampoFoto({
  fotoUrl,
  nomeItem,
  onMudar,
  onEnviando,
  rotulo,
  quadrada = false,
}: {
  fotoUrl: string | null;
  nomeItem: string;
  // Usado também no logo do box (Configurações): título próprio e moldura quadrada.
  rotulo?: ReactNode;
  quadrada?: boolean;
  onMudar: (url: string | null) => void;
  onEnviando: (v: boolean) => void;
}) {
  const entrada = useRef<HTMLInputElement>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [arrastando, setArrastando] = useState(false);

  async function enviar(arquivo: File | undefined) {
    if (!arquivo) return;
    setErro(null);
    if (!arquivo.type.startsWith("image/")) {
      setErro("Esse arquivo não é uma imagem.");
      return;
    }
    setEnviando(true);
    onEnviando(true);
    try {
      const reduzida = await reduzir(arquivo);
      if (reduzida.size > FOTO_MAX_BYTES)
        throw new Error("A foto ficou grande demais mesmo reduzida. Tente outra.");
      const dados = new FormData();
      dados.append("foto", reduzida, reduzida.type === "image/webp" ? "foto.webp" : "foto.jpg");
      const r = await enviarFotoAcao(dados);
      if (r.ok) onMudar(r.fotoUrl);
      else setErro(r.erro);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível enviar a foto.");
    } finally {
      setEnviando(false);
      onEnviando(false);
      if (entrada.current) entrada.current.value = "";
    }
  }

  return (
    <div>
      <p className="block text-sm font-semibold">
        {rotulo ?? (
          <>
            Foto{" "}
            <span className="font-normal text-apagado">
              (opcional; aparece no cardápio e pode ir no WhatsApp)
            </span>
          </>
        )}
      </p>
      <div className="mt-1.5 flex flex-wrap items-start gap-4">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setArrastando(true);
          }}
          onDragLeave={() => setArrastando(false)}
          onDrop={(e) => {
            e.preventDefault();
            setArrastando(false);
            void enviar(e.dataTransfer.files[0]);
          }}
          className={`relative flex ${quadrada ? "aspect-square w-32" : "aspect-[4/3] w-44"} shrink-0 items-center justify-center overflow-hidden rounded-lg border-2 ${
            arrastando
              ? "border-placa bg-placa-claro"
              : fotoUrl
                ? "border-concreto"
                : "border-dashed border-concreto bg-white"
          }`}
        >
          {fotoUrl ? (
            <Image
              src={fotoUrl}
              alt={nomeItem ? `Foto de ${nomeItem}` : "Foto do item"}
              fill
              sizes="176px"
              unoptimized
              className="object-cover"
            />
          ) : (
            <span className="px-3 text-center text-xs text-apagado">
              {arrastando ? "Solte a foto aqui" : "Arraste uma foto para cá"}
            </span>
          )}
          {enviando && (
            <span className="absolute inset-0 flex items-center justify-center bg-asfalto/60 text-sm font-semibold text-esmalte">
              Enviando…
            </span>
          )}
        </div>

        <div className="flex flex-col items-start gap-2">
          <input
            ref={entrada}
            type="file"
            accept="image/*"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => void enviar(e.target.files?.[0])}
          />
          <button
            type="button"
            disabled={enviando}
            onClick={() => entrada.current?.click()}
            className="rounded-md border-2 border-concreto bg-white px-3 py-1.5 text-sm font-semibold hover:border-asfalto disabled:opacity-60"
          >
            {fotoUrl ? "Trocar foto" : "Escolher foto"}
          </button>
          {fotoUrl && (
            <button
              type="button"
              disabled={enviando}
              onClick={() => onMudar(null)}
              className="rounded-md px-1 py-1 text-sm font-semibold text-alerta hover:underline disabled:opacity-60"
            >
              Remover foto
            </button>
          )}
          <p className="max-w-52 text-xs text-apagado">
            JPG, PNG ou WebP. A foto é reduzida antes de enviar.
          </p>
        </div>
      </div>
      {erro && (
        <p role="alert" className="mt-1.5 text-sm text-alerta">
          {erro}
        </p>
      )}
    </div>
  );
}
