/**
 * Reads an image file as a data URL, scaled down so its longest side is at most `maxSide`.
 * PNG stays PNG (sharp diagrams, screenshots); photos become JPEG.
 */
export async function shrinkImage(file: File, maxSide = 1200): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("Зургийг уншиж чадсангүй."));
    r.readAsDataURL(file);
  });
  if (file.type === "image/svg+xml" || file.type === "image/gif") return dataUrl;
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Зургийг уншиж чадсангүй."));
    el.src = dataUrl;
  });
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  if (scale === 1 && dataUrl.length < 600_000) return dataUrl;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return dataUrl;
  const isPng = file.type === "image/png";
  if (!isPng) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL(isPng ? "image/png" : "image/jpeg", 0.85);
}
