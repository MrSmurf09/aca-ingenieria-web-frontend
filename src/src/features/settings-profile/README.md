# Feature: settings-profile

The signed-in user's own profile: read it, edit the basic data and change the
password. Used by the profile page at `/settings`
(`pages/settings/profile/profile-setting.page.tsx`) and by the navbar
(`app/layout/navbar-main/`), which shows the name and initials avatar from
the same query. Backend contract: `base-nestjs-ts` user-roles-permissions
spec, Flow 22 (`GET /user/me`) and Flow 23 (basic data only through
`PUT /user/update-user`).

## Structure

- `api/settings-profile.end-points.ts` — `MY_PROFILE` (`GET /user/me`),
  `UPDATE_MY_PROFILE` (`PUT /user/update-user`) and `CHANGE_MY_PASSWORD`
  (`POST /authentication/change-password`).
- `api/settings-profile.service.ts` — the fetchers. The password change
  sends both passwords base64-encoded in headers
  (`credential-before-auth` = current, `credential-auth` = new), as the
  backend expects. The backend answers `false` (not an error status) when
  the current password is wrong; the service turns that into
  `new Error(WRONG_CURRENT_PASSWORD_ERROR)` so callers can show it on the
  field.
- `api/settings-profile.queries.ts` — `useMyProfileQuery` (key
  `settingsProfileQueryKeys.myProfile`), `useUpdateMyProfileMutation`
  (invalidates the profile on success) and `useChangeMyPasswordMutation`.
  Components always go through these hooks, never the services.
- `lib/settings-profile.util.ts` — `validateProfileSchema` (the password
  block is only validated when one of its fields is filled, so the form can
  save the basic data alone), `getPasswordRuleStatus` (live checklist:
  10+ characters, a digit, an uppercase letter, a special character — the
  same rules the backend enforces), `isPasswordChangeRequested` and
  `getProfileChanges` (trimmed diff against the loaded profile, `null` when
  nothing changed).
- `lib/settings-profile.messages.const.ts` — the Spanish `yup` messages,
  one named export each (same pattern as
  `features/authentication/lib/authentication.messages.const.ts`), plus the
  `WRONG_CURRENT_PASSWORD_ERROR` marker.
- `types.ts` — `MyProfileDto`, `UpdateMyProfileDto`, `ChangeMyPasswordDto`,
  `ProfileFormValues`.
- `index.ts` — public API.

There is no Redux slice any more: the profile is server state and lives in
the TanStack Query cache. Logging out (navbar) and a successful password
change both call `queryClient.clear()`, so the next account never sees a
cached profile.

## Tests

- `api/settings-profile.service.test.ts` — MSW: the request shape of each
  endpoint, including the two credential headers, and the
  wrong-current-password mapping.
- `lib/settings-profile.util.test.ts` — schema, password rules and the diff.

## Dependency note

Import everything from `@features/settings-profile`; never reach into
`api/` or `lib/` directly.
