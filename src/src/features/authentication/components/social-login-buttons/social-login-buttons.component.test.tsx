// @vitest-environment jsdom
// @vitest-environment-options { "url": "http://localhost:3001" }
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FiGlobe } from 'react-icons/fi';

import { i18n } from '@shared/translations/i18n';
import { accessibilityViolations, renderPage } from '../../../../test/render-page';
import { SOCIAL_PROVIDERS } from '../../lib/social-providers.const';
import { SocialLoginButtonsComponent } from './social-login-buttons.component';

const FAKE_LABEL = 'Continue with Test Provider';

beforeAll(async () => {
  // A project adds its provider's label to its own copy of the locale; the test registers one.
  await renderPage(<span />);
  i18n.addResource('es', 'authentication', 'login.social.fakeProvider', FAKE_LABEL);
  i18n.addResource('es', 'authentication', 'login.social.otherProvider', 'Continue with Other');
});

const fakeProviders = (onSelect = vi.fn()) => [
  {
    key: 'fake',
    labelKey: 'login.social.fakeProvider',
    icon: <FiGlobe />,
    onSelect,
  },
  {
    key: 'other',
    labelKey: 'login.social.otherProvider',
    icon: <FiGlobe />,
    onSelect: vi.fn(),
  },
];

describe('SocialLoginButtonsComponent (AC9)', () => {
  it('renders nothing without providers', async () => {
    const { container } = await renderPage(<SocialLoginButtonsComponent providers={[]} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing when no list is given', async () => {
    const { container } = await renderPage(<SocialLoginButtonsComponent />);

    expect(container).toBeEmptyDOMElement();
  });

  it('is empty by default in the project: no provider is wired', () => {
    expect(SOCIAL_PROVIDERS).toEqual([]);
  });

  it('renders one accessible button per provider, named by its label', async () => {
    await renderPage(<SocialLoginButtonsComponent providers={fakeProviders()} />);

    expect(screen.getByRole('button', { name: FAKE_LABEL })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continue with Other' })).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(2);
  });

  it('never submits the surrounding form: the buttons are plain buttons', async () => {
    await renderPage(<SocialLoginButtonsComponent providers={fakeProviders()} />);

    expect(screen.getByRole('button', { name: FAKE_LABEL })).toHaveAttribute('type', 'button');
  });

  it('calls the provider handler when its button is pressed', async () => {
    const onSelect = vi.fn();
    await renderPage(<SocialLoginButtonsComponent providers={fakeProviders(onSelect)} />);

    await userEvent.setup().click(screen.getByRole('button', { name: FAKE_LABEL }));

    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('has no axe violations with providers', async () => {
    const { container } = await renderPage(
      <SocialLoginButtonsComponent providers={fakeProviders()} />
    );

    expect(await accessibilityViolations(container)).toEqual([]);
  });
});
