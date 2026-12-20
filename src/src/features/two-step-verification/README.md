# Feature: two-step-verification

The profile side of the second factor: status, setup (QR plus text key), confirmation, recovery codes shown once,
regeneration and disabling. The login side (the code step after the password) belongs to `features/authentication`
(`MfaChallengeComponent`); this feature never imports it, and the profile page composes both through their `index.ts`.
Backend contract: `base-nestjs-ts` `.sdd/base-hardening-phase-5/design.md`.

## Structure

- `api/two-step-verification.service.ts` — the five calls (`GET /mfa/status`, `POST /mfa/setup`, `/mfa/confirm`,
  `/mfa/disable`, `/mfa/recovery-codes`). `getMfaStatusService` returns `null` when the backend answers 404: it has the
  feature off, and the profile shows nothing. The four `POST` routes send an `Idempotency-Key`; setup, disable and regenerate
  also send the current password base64 in `credential-auth` (setup answers a wrong password with 400 `AUTH-008`, which counts
  toward the lockout; confirm does not take the password). A wrong password is `false`, thrown as `WRONG_PASSWORD_ERROR`.
- `api/two-step-verification.queries.ts` — `useMfaStatusQuery` and the four mutations. They carry secrets, so they set
  `gcTime: 0` and nothing writes their answer to the query cache, Redux or storage.
- `lib/two-step-verification.const.ts` — the backend catalog codes the components translate (`AUTH-006`, `AUTH-007`,
  `AUTH-008`); `lib/two-step-verification.messages.const.ts` — the `yup` messages and the stable error code.
- `components/two-step-verification-section/` — the profile card (status, actions; nothing when the status is `null`).
  `mfa-setup-modal/` — four steps in one modal (the account password first, and nothing is sent to the API until it is
  submitted; QR from `shared/ui/qr-code` plus the text key in groups of four, which is always
  shown; the code; the recovery codes). `mfa-password-code-modal/` — disable and regenerate, both asking the current
  password and a code (an app code or a recovery code). `recovery-codes-panel/` — copy, download as `.txt` (a Blob and a
  link, no library) and the "I saved them" checkbox that enables the close button; the modal cannot be dismissed before.
  The key and the codes live in the state of the modal that got them, which the section unmounts on close.
- One `Idempotency-Key` UUID per opening of a modal. The backend releases a key whose request failed, so a corrected retry
  (a wrong setup password, for one) reuses it; "start again" after a replay goes back to the password step and takes a new one.
- Password lifetime in the setup modal: it lives only in the form state of the first step, is copied into the mutation call and
  is emptied after every submit (success or failure); closing the modal unmounts it. It never reaches storage, the store or a
  query cache entry (`gcTime: 0`). A wrong password shows the generic "password or code" message, a throttle or lockout (429) the
  `tooManyAttempts` one.
- Profile layout: the card is rendered by `pages/settings/profile` outside its `<form>`.
- `types.ts` — the DTOs. A replay of `setup`, `confirm` or `recovery-codes` answers `null` for the secrets (the backend
  redacts them from the stored answer): the UI treats that as "start again", never as a crash.

Texts: namespace `two-step-verification` (`shared/translations/locales/{es,en}/two-step-verification.json`).
