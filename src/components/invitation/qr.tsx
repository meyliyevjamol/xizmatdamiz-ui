import QRCode from "qrcode";

/** Synchronous SVG QR code (works on server and client, crisp in PDF export). */
export function QrSvg({ value, color = "#000", bg = "transparent", className }: { value: string; color?: string; bg?: string; className?: string }) {
  const qr = QRCode.create(value, { errorCorrectionLevel: "M" });
  const size = qr.modules.size;
  const data = qr.modules.data;
  let d = "";
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (data[y * size + x]) d += `M${x} ${y}h1v1h-1z`;
    }
  }
  return (
    <svg viewBox={`-1 -1 ${size + 2} ${size + 2}`} className={className} shapeRendering="crispEdges" aria-label="QR kod">
      <rect x="-1" y="-1" width={size + 2} height={size + 2} fill={bg} />
      <path d={d} fill={color} />
    </svg>
  );
}
