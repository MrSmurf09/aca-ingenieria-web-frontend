export type AvatarSize = 32 | 36 | 40 | 80;

export interface AvatarComponentProps {
  // Full name; the component shows its initials and uses it as the accessible label.
  name?: string | undefined;
  // Diameter in pixels; each size is a `avatar--size-<n>` modifier in avatar.component.scss.
  size?: AvatarSize;
  className?: string;
  // Photo to show instead of the initials (an object URL or any image URL). A missing or failing source keeps the
  // initials, at the same size, so nothing shifts.
  src?: string | undefined;
}
