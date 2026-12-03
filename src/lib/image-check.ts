/** Browser-side: read an image file's pixel size (null if the browser cannot decode it). */
export function imageSize(file: File): Promise<{ w: number; h: number } | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ w: img.naturalWidth, h: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      resolve(null);
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
}

/** Catalog photos are shown large — a 150×150 Instagram avatar looks blurry next to real photos. */
export const MIN_VENDOR_PHOTO = 600;

/** Returns an error text when the photo is too small for the catalog, otherwise null. */
export async function vendorPhotoProblem(file: File) {
  const s = await imageSize(file);
  if (!s) return null;
  if (Math.min(s.w, s.h) < MIN_VENDOR_PHOTO) return `“${file.name}” juda kichik (${s.w}×${s.h}) — katalogda xira ko‘rinadi. Kamida ${MIN_VENDOR_PHOTO}px li asl rasmni yuklang (Instagram profil rasmi emas).`;
  return null;
}
