/** O lado maior da foto enviada: o suficiente para ler um documento, sem pesar. */
const LADO_MAXIMO = 1600;

/**
 * A foto de um arquivo escolhido (por exemplo, a que chegou pelo WhatsApp) reduzida e em JPEG; `null` se o arquivo não é
 * uma imagem que o programa entende.
 */
export async function jpegDoArquivo(arquivo: File): Promise<Uint8Array | null> {
  try {
    const imagem = await createImageBitmap(arquivo);
    const escala = Math.min(1, LADO_MAXIMO / Math.max(imagem.width, imagem.height));
    const quadro = document.createElement('canvas');
    quadro.width = Math.max(1, Math.round(imagem.width * escala));
    quadro.height = Math.max(1, Math.round(imagem.height * escala));
    const contexto = quadro.getContext('2d');
    if (!contexto) return null;
    // Fundo branco: imagem com transparência não fica preta no JPEG.
    contexto.fillStyle = '#ffffff';
    contexto.fillRect(0, 0, quadro.width, quadro.height);
    contexto.drawImage(imagem, 0, 0, quadro.width, quadro.height);
    imagem.close();
    const jpeg = await new Promise<Blob | null>((pronto) =>
      quadro.toBlob(pronto, 'image/jpeg', 0.85),
    );
    return jpeg ? new Uint8Array(await jpeg.arrayBuffer()) : null;
  } catch {
    return null;
  }
}
