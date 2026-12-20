// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { useQueryClient } from '@tanstack/react-query';

// Providers
import { QueryProvider } from './query.provider';

const Probe = () => {
  const client = useQueryClient();
  return <p>{String(client.getDefaultOptions().queries?.staleTime)}</p>;
};

describe('QueryProvider', () => {
  it('gives its children the shared QueryClient with the 5 minute stale time', () => {
    render(
      <QueryProvider>
        <Probe />
      </QueryProvider>
    );

    expect(screen.getByText(String(5 * 60 * 1000))).toBeTruthy();
  });

  it('renders no devtools outside a development build', () => {
    const { container } = render(
      <QueryProvider>
        <span>content</span>
      </QueryProvider>
    );

    expect(container.innerHTML).toBe('<span>content</span>');
  });
});
