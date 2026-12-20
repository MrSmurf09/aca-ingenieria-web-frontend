export type MfaPasswordCodeMode = 'disable' | 'regenerate';

export interface MfaPasswordCodeModalComponentProps {
  mode: MfaPasswordCodeMode;
  onClose: () => void;
  // Called once, after the second factor was turned off. The backend revokes every refresh token with it, so the page
  // ends the session instead of letting it die at the next refresh.
  onDisabled: () => void;
}
