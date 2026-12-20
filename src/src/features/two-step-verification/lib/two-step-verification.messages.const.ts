export const CODE_REQUIRED_MESSAGE = 'Ingresa el código';
export const CODE_LENGTH_MESSAGE = 'El código debe tener 6 dígitos';
export const CODE_ACCEPTED_MESSAGE = 'Ingresa un código de 6 dígitos o un código de recuperación';
export const PASSWORD_REQUIRED_MESSAGE = 'Ingresa tu contraseña actual';

// Not user-facing copy: a stable code the services throw and the components translate through i18next. The backend
// answers `false` (not an HTTP error) for a wrong password, so it can count the failed attempt.
export const WRONG_PASSWORD_ERROR = 'WRONG_PASSWORD';
