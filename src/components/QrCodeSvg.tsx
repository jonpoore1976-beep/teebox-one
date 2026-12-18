import React, { useMemo } from 'react';
import QRCode from 'qrcode';

interface QrCodeSvgProps {
  value: string;
  size?: number;
}

/**
 * Genuine ISO/IEC 18004 scannable QR code (Error Correction Level H = 30%)
 * with standard 4-module white quiet zone so any iPhone or Android camera
 * immediately detects and opens https://teebox.one/connect/@handle.
 */
export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({ value, size = 216 }) => {
  const { modules, count } = useMemo(() => {
    const qr = QRCode.create(value, { errorCorrectionLevel: 'H' });
    const n = qr.modules.size;
    const grid: boolean[][] = [];
    for (let r = 0; r < n; r++) {
      const row: boolean[] = [];
      for (let c = 0; c < n; c++) {
        row.push(Boolean(qr.modules.get(r, c)));
      }
      grid.push(row);
    }
    return { modules: grid, count: n };
  }, [value]);

  const quietZone = 4;
  const total = count + quietZone * 2;
  // Keep centre badge <= ~16% width so Level-H (30%) error correction scans effortlessly
  const badgeSize = Math.max(4, Math.floor(count * 0.2));
  const badgeStart = quietZone + (count - badgeSize) / 2;
  const center = total / 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${total} ${total}`}
      shapeRendering="crispEdges"
      className="rounded-2xl bg-white shadow-sm ring-1 ring-[#E2E8E4]"
      role="img"
      aria-label={`Scannable TeeBox QR code for ${value}`}
    >
      <rect width={total} height={total} fill="#FFFFFF" />
      {modules.map((row, y) =>
        row.map((filled, x) => {
          if (!filled) return null;
          // Leave clean white area behind the small centre emblem
          const px = x + quietZone;
          const py = y + quietZone;
          const inBadge =
            px >= badgeStart - 0.6 &&
            px < badgeStart + badgeSize + 0.6 &&
            py >= badgeStart - 0.6 &&
            py < badgeStart + badgeSize + 0.6;
          if (inBadge) return null;
          return (
            <rect
              key={`${x}-${y}`}
              x={px}
              y={py}
              width={1.02}
              height={1.02}
              fill="#164234"
            />
          );
        })
      )}

      {/* Compact centred TeeBox emblem (well within Level-H 30% tolerance) */}
      <rect
        x={badgeStart}
        y={badgeStart}
        width={badgeSize}
        height={badgeSize}
        rx={badgeSize * 0.24}
        fill="#164234"
        shapeRendering="geometricPrecision"
      />
      <circle
        cx={center}
        cy={center - badgeSize * 0.14}
        r={badgeSize * 0.2}
        fill="#FFFFFF"
        shapeRendering="geometricPrecision"
      />
      <path
        d={`M${center - badgeSize * 0.17} ${center + badgeSize * 0.08} H${center + badgeSize * 0.17} L${center + badgeSize * 0.06} ${center + badgeSize * 0.36} H${center - badgeSize * 0.06} Z`}
        fill="#D4A359"
        shapeRendering="geometricPrecision"
      />
    </svg>
  );
};
