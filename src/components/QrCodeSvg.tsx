import React, { useMemo } from 'react';

interface QrCodeSvgProps {
  value: string;
  size?: number;
}

/**
 * Deterministic high-contrast QR-style matrix SVG for the 18th-Green QR Card.
 */
export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({ value, size = 188 }) => {
  const modules = useMemo(() => {
    const gridSize = 25;
    const grid: boolean[][] = Array.from({ length: gridSize }, () =>
      Array.from({ length: gridSize }, () => false)
    );

    const drawFinder = (ox: number, oy: number) => {
      for (let y = 0; y < 7; y++) {
        for (let x = 0; x < 7; x++) {
          const border = x === 0 || x === 6 || y === 0 || y === 6;
          const center = x >= 2 && x <= 4 && y >= 2 && y <= 4;
          grid[oy + y][ox + x] = border || center;
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(gridSize - 7, 0);
    drawFinder(0, gridSize - 7);

    // Deterministic hash fill for inner data modules
    let hash = 2166136261;
    for (let i = 0; i < value.length; i++) {
      hash ^= value.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    const isFinderZone = (x: number, y: number) =>
      (x < 8 && y < 8) ||
      (x >= gridSize - 8 && y < 8) ||
      (x < 8 && y >= gridSize - 8);

    const isCenterLogoZone = (x: number, y: number) =>
      x >= 10 && x <= 14 && y >= 10 && y <= 14;

    for (let y = 0; y < gridSize; y++) {
      for (let x = 0; x < gridSize; x++) {
        if (isFinderZone(x, y) || isCenterLogoZone(x, y)) continue;
        // Timing pattern
        if (x === 6 || y === 6) {
          grid[y][x] = (x + y) % 2 === 0;
          continue;
        }
        hash ^= (x * 73856093) ^ (y * 19349663);
        hash = Math.imul(hash, 16777619);
        grid[y][x] = (hash >>> 0) % 100 < 48;
      }
    }

    return grid;
  }, [value]);

  const cell = 8;
  const total = modules.length * cell;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${total} ${total}`}
      className="rounded-xl bg-white p-3 shadow-inner ring-1 ring-[#E2E8E4]"
      role="img"
      aria-label={`TeeBox QR code for ${value}`}
    >
      {modules.map((row, y) =>
        row.map((filled, x) =>
          filled ? (
            <rect
              key={`${x}-${y}`}
              x={x * cell}
              y={y * cell}
              width={cell - 0.6}
              height={cell - 0.6}
              rx={1.4}
              fill="#164234"
            />
          ) : null
        )
      )}
      {/* Centre TeeBox emblem */}
      <rect
        x={10 * cell - 2}
        y={10 * cell - 2}
        width={5 * cell + 4}
        height={5 * cell + 4}
        rx={8}
        fill="#FFFFFF"
      />
      <rect
        x={10 * cell + 2}
        y={10 * cell + 2}
        width={5 * cell - 4}
        height={5 * cell - 4}
        rx={6}
        fill="#164234"
      />
      <circle cx={12.5 * cell} cy={11.7 * cell} r={4.5} fill="#FFFFFF" />
      <path
        d={`M${11.6 * cell} ${12.8 * cell} H${13.4 * cell} L${12.8 * cell} ${14.3 * cell} H${12.2 * cell} Z`}
        fill="#D4A359"
      />
    </svg>
  );
};
