export interface QrCodeComponentProps {
  // What the code encodes (e.g. an `otpauth://` URI). Never log it: it can be a secret.
  value: string;
  // Accessible name of the image: the code itself is not readable by assistive technology, so callers also show the
  // content as text next to it.
  label: string;
  // Side of the drawing in CSS pixels (the SVG's own `width`/`height` attributes, not a `style`). Default 176.
  size?: number;
  className?: string;
}
