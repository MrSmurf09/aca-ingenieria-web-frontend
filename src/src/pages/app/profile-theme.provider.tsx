// Analytics
import { setAnalyticsUser } from '@shared/lib/analytics/analytics';

// Features
import { useMyProfileQuery } from '@features/settings-profile';

// Providers
import { ThemeProvider } from '@app/providers/theme/theme.provider';

// Libraries
import { useEffect } from 'react';

// Types
import type { ReactNode } from 'react';

// Binds the theme to the signed-in account. app/ cannot import a feature, so the profile is read here.
// It reads the profile cache without fetching (enabled=false): the id exists once the profile has loaded, and
// the logout clears that cache, which sends the preference back to the anonymous one.
export const ProfileThemeProvider = (props: { children: ReactNode }) => {
  const { data: profile } = useMyProfileQuery(false);

  // Analytics follows the same account: no profile (anonymous or after logout) means nothing is sent.
  useEffect(() => {
    setAnalyticsUser(profile?.id);
  }, [profile?.id]);

  return <ThemeProvider userId={profile?.id}>{props.children}</ThemeProvider>;
};
