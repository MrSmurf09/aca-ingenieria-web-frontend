// Libraries
import type { SocialProvider } from '../components/social-login-buttons/social-login-buttons.component.type';

// The social sign-in providers the login page offers. Empty on purpose: the base ships the extension point, not a
// provider (no OAuth dependency, no route). A project that wires one adds an entry here, plus its label under
// `login.social.<key>` in both `authentication.json` files, for example:
//
//   { key: 'google', labelKey: 'login.social.google', icon: <FcGoogle />, onSelect: startGoogleSignIn }
//
// `startGoogleSignIn` is the project's own code: it sends the user to the provider (authorization code flow) and, on the way back, hands the
// result to the same `mfaRequired` handling the password login uses. The backend recipe is in base-nestjs-ts' docs.
export const SOCIAL_PROVIDERS: SocialProvider[] = [];
