# Page: profile settings

`pages/settings/profile/profile-setting.page.tsx`, route `/settings`
(reachable from the navbar's user menu, "My profile").

Layout taken from a previous front-end's profile page (structure only,
mapped onto this template's tokens — user-roles-permissions spec, D9/D10):

- Breadcrumb (Home → My profile).
- Left banner card: initials avatar (`shared/ui/avatar`), name, role label
  (or "no role assigned") and email.
- Form card: "Personal information" (name, nickname, email) in a two-column
  grid, then a "Password" section (current, new, confirmation) with a live
  requirements checklist, and a footer with Back (`/home`) and Save.

`ProfileSettingPage` loads `useMyProfileQuery` and shows a loader or an
error with a retry button; the inner `ProfileForm` mounts only once the
profile is there, so Formik starts from real data. On save it sends only the
changed basic fields (`getProfileChanges`), then the password change when
one was requested. A wrong current password is shown on that field; a
successful password change ends the session (the backend revokes every
refresh token) and sends the user to `/login`.

Below the form, outside it (its modals have forms of their own and a submit bubbles through React portals), sits the
"Two-step verification" card from `features/two-step-verification`: status, setup (QR and text key, code, recovery codes shown
once), new recovery codes and disabling. It renders nothing when the backend has the feature off. Turning it off ends the
session like a password change does (the backend revokes every refresh token).

Business logic lives in `features/settings-profile` and `features/two-step-verification` — see their READMEs.
