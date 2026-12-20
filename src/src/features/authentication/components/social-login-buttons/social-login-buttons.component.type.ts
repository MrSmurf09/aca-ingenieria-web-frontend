// Libraries
import type { ReactNode } from 'react';

export interface SocialProvider {
  // Stable id of the provider (e.g. "google"); also the React key.
  key: string;
  // Key of the translated button text in the `authentication` namespace (e.g. "login.social.google"); it is also the
  // button's accessible name. A project adds the text to both locales when it wires a provider.
  labelKey: string;
  icon: ReactNode;
  // Starts the provider's own flow (e.g. redirects to its authorization page). The way back from that redirect ends in
  // the same `mfaRequired` handling as the password login.
  onSelect: () => void;
}

export interface SocialLoginButtonsComponentProps {
  // Empty by default: the base wires no provider, and with none the component renders nothing.
  providers?: SocialProvider[];
}
