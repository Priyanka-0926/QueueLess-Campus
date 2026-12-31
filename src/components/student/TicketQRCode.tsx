import React, { useMemo } from 'react';
import QRCode from 'qrcode';

interface TicketQRCodeProps {
  ticketNumber: string;
  serviceName: string;
  issuedAt?: string;
  size?: number;
  className?: string;
}

/**
 * Generates a crisp, scannable vector SVG QR code encoding ticket ID,
 * service name, and timestamp without using raw HTML injection.
 */
export const TicketQRCode: React.FC<TicketQRCodeProps> = ({
  ticketNumber,
  serviceName,
  issuedAt,
  size = 96,
  className = '',
}) => {
  const { moduleCount, pathData } = useMemo(() => {
    const payload = JSON.stringify({
      ticket: ticketNumber,
      service: serviceName,
      ts: issuedAt || new Date().toISOString(),
    });

    const qr = QRCode.create(payload, { errorCorrectionLevel: 'M' });
    const count = qr.modules.size;
    const data = qr.modules.data;

    let d = '';
    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count; col++) {
        if (data[row * count + col]) {
          d += `M${col},${row}h1v1h-1z`;
        }
      }
    }

    return { moduleCount: count, pathData: d };
  }, [ticketNumber, serviceName, issuedAt]);

  const quietZone = 2;
  const viewBoxSize = moduleCount + quietZone * 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`${-quietZone} ${-quietZone} ${viewBoxSize} ${viewBoxSize}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={`QR code for ticket ${ticketNumber} at ${serviceName}`}
      className={`block bg-white ${className}`}
    >
      <rect
        x={-quietZone}
        y={-quietZone}
        width={viewBoxSize}
        height={viewBoxSize}
        fill="#FFFFFF"
      />
      <path d={pathData} fill="#0F172A" />
    </svg>
  );
};
