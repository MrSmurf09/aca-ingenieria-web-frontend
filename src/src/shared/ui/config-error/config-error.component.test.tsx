// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';

import { ConfigErrorComponent } from './config-error.component';

describe('ConfigErrorComponent', () => {
  it('lists every problem and renders nothing of the app (AC4)', () => {
    render(
      <ConfigErrorComponent
        problems={['VITE_API_URL is required', 'VITE_SENTRY_DSN must be an absolute URL']}
      />
    );

    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'VITE_API_URL is required',
      'VITE_SENTRY_DSN must be an absolute URL',
    ]);
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('is announced to assistive technology as an alert', () => {
    render(<ConfigErrorComponent problems={['VITE_API_URL is required']} />);

    expect(screen.getByRole('alert')).toBeTruthy();
  });
});
