export type TwoStepVerificationNotifier = (type: 'success' | 'error', description: string) => void;

export interface TwoStepVerificationSectionComponentProps {
  onNotify: TwoStepVerificationNotifier;
  // The second factor was turned off: the backend revoked every refresh token, so the page ends the session.
  onSessionEnded: () => void;
}

export type TwoStepVerificationModal = 'setup' | 'disable' | 'regenerate';
