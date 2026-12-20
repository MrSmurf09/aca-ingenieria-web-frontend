// Libraries
import { QRCodeSVG } from 'qrcode.react';

// Styles
import './qr-code.component.scss';

// Types
import type { QrCodeComponentProps } from './qr-code.component.type';

const DEFAULT_SIZE = 176;
// The QR specification asks for a quiet zone of 4 modules around the code; scanners need it on a light background.
const QUIET_ZONE_MODULES = 4;

// A vector QR code (SVG, so no canvas and no `style` attribute, and nothing for the Content-Security-Policy to allow).
// Dark on light in both themes on purpose: scanners read a dark code on a light background, so the wrapper keeps the
// palette white instead of following the theme's surface.
export const QrCodeComponent = ({
  value,
  label,
  size = DEFAULT_SIZE,
  className,
}: QrCodeComponentProps) => (
  <div className={className ? `qr-code ${className}` : 'qr-code'}>
    <QRCodeSVG
      className="qr-code__image"
      value={value}
      size={size}
      level="M"
      marginSize={QUIET_ZONE_MODULES}
      role="img"
      aria-label={label}
    />
  </div>
);
