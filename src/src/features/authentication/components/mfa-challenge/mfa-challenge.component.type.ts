// Types
import type { LoginResponseDto } from '../../types';

export interface MfaChallengeComponentProps {
  // Opaque credential from login (or the verification code), valid a few minutes. Component state only: never put it
  // in storage, the URL or the store.
  challengeToken: string;
  // Store the session the answer carries (default). The password recovery turns it off: that session only authorizes
  // the password reset and must not start a login.
  persistSession?: boolean;
  // The code was accepted: the page continues the flow it was in.
  onVerified: (session: LoginResponseDto) => void | Promise<void>;
  // The challenge is gone (401): the page returns to its first step.
  onExpired: () => void;
  // The user gave up: the page returns to its first step.
  onBack: () => void;
}
