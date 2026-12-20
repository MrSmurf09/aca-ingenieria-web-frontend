// The caller's own profile, as returned by GET /user/me.
export interface MyProfileDto {
  id: number;
  name: string;
  nickName: string;
  email: string;
  isState: boolean;
  roleKey: string | null;
  roleLabel: string | null;
  // Id of the profile photo's file, null when there is none.
  avatarFileId: number | null;
}

export interface UpdateMyProfileDto {
  name?: string;
  nickName?: string;
  email?: string;
}

export interface ChangeMyPasswordDto {
  currentPassword: string;
  newPassword: string;
}

export interface ProfileFormValues {
  name: string;
  nickName: string;
  email: string;
  currentPassword: string;
  newPassword: string;
  newPasswordConfirmation: string;
}
