/** Shrinks a photo to cover size, so it fits in the book's own record (Firestore allows 1 MiB) and loads fast. */
export async function shrinkCover(file: Blob): Promise<string> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 480 / image.width, 720 / image.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff"; // JPEG has no transparency
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}
