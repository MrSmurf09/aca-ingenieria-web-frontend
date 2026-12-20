export const EMAIL_INVALID_MESSAGE = 'Correo electrónico no válido';
export const REQUIRED_MESSAGE = 'Requerido';
export const PASSWORD_MIN_LENGTH_MESSAGE = 'La contraseña debe tener al menos 10 caracteres';
export const CODE_MIN_LENGTH_MESSAGE = 'El código debe tener 6 dígitos';
export const PASSWORD_CONFIRMATION_REQUIRED_MESSAGE = 'Debe confirmar la contraseña';
export const PASSWORD_MISMATCH_MESSAGE = 'Las contraseñas no coinciden';
export const TOKEN_NOT_PROVIDED_MESSAGE = 'Token no proporcionado';

// Not user-facing copy: stable codes the services throw and the pages translate through i18next. The backend
// answers `false` (not an HTTP error) for a wrong password or code, so it can count the failed attempt.
export const INVALID_CREDENTIALS_ERROR = 'INVALID_CREDENTIALS';
export const INVALID_CODE_ERROR = 'INVALID_CODE';
export const INVALID_MFA_CODE_ERROR = 'INVALID_MFA_CODE';
