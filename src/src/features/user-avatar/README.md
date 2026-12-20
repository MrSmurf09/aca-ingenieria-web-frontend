# Feature: user-avatar

The profile photo: choose, replace and remove it, and show it wherever a user appears. Backend contract:
`base-nestjs-ts` `.sdd/user-profile-photo/` (`PUT`/`DELETE /user-avatar/me`, `GET`/`DELETE /user-avatar/:userId`).

## Structure

- `lib/prepare-avatar-image.ts` — validates a picked file (png / jpeg / webp / gif, 5 MB, 40 MP), crops it to a centered square
  (`computeSquareCrop`), scales it down to 512 px and re-encodes it (WebP, PNG where the canvas cannot). No dependency. A GIF
  becomes a still frame. Throws `AvatarImageError` with the reason (a key of `problems.*` in the `user-avatar` locale).
- `api/user-avatar.service.ts` — the fetchers. The photo is read as a blob through the API client, because an `<img src>`
  cannot send the `Authorization` header.
- `api/user-avatar.queries.ts` — `useAvatarBlobQuery` (key includes the file id, so a replaced photo is requested again) and the
  three mutations, which refresh the profile and the admin lists.
- `lib/use-avatar-url.ts` — object URL of the photo, revoked when it changes or the component unmounts.
- `ui/` — `UserAvatarComponent` (avatar with the photo, initials as fallback), `ProfilePhotoComponent` (the block in `/settings`),
  `AdminRemovePhotoComponent` (moderation, shown only with `USERS_ADMINISTRATION.EDIT`) and the confirmation modal.

`shared/ui/avatar` only knows a `src`; it never fetches anything.
