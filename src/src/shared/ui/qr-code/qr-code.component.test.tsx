// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';

import { QrCodeComponent } from './qr-code.component';

describe('QrCodeComponent', () => {
  it('draws an SVG image with an accessible name', () => {
    render(<QrCodeComponent value="https://example.com" label="QR to scan" />);

    const image = screen.getByRole('img', { name: 'QR to scan' });
    expect(image.tagName.toLowerCase()).toBe('svg');
    expect(image.querySelector('path')).not.toBeNull();
  });

  it('takes the size as a prop and never writes an inline style', () => {
    const { container } = render(
      <QrCodeComponent value="https://example.com" label="QR" size={240} className="setup__qr" />
    );

    const image = screen.getByRole('img');
    expect(image).toHaveAttribute('width', '240');
    expect(image).toHaveAttribute('height', '240');
    expect(container.querySelector('[style]')).toBeNull();
    expect(container.firstElementChild).toHaveClass('qr-code', 'setup__qr');
  });

  it('encodes a different value into a different drawing', () => {
    const { rerender } = render(<QrCodeComponent value="first" label="QR" />);
    const first = screen.getByRole('img').innerHTML;

    rerender(<QrCodeComponent value="second value, longer" label="QR" />);

    expect(screen.getByRole('img').innerHTML).not.toBe(first);
  });
});
