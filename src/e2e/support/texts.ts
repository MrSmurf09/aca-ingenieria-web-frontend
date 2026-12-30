// Libraries
import { readFileSync } from 'node:fs';
import path from 'node:path';

// The suite drives the real Spanish UI (playwright.config.ts fixes the browser locale to es-ES), so the texts it
// looks for come from the app's own Spanish translations instead of being retyped here: a reworded label changes
// in one place, and a removed key fails loudly. Paths are relative to `src/`, where Playwright runs.
const LOCALES_DIR = path.resolve('src/shared/translations/locales/es');
const bundles = new Map<string, unknown>();

function bundle(namespace: string): unknown {
  if (!bundles.has(namespace)) {
    bundles.set(
      namespace,
      JSON.parse(readFileSync(path.join(LOCALES_DIR, `${namespace}.json`), 'utf8'))
    );
  }
  return bundles.get(namespace);
}

// The Spanish text of `key` (dotted path, as `t()` takes it) in a locale namespace such as `navbar`.
export function spanishText(namespace: string, key: string): string {
  const value = key
    .split('.')
    .reduce<unknown>(
      (node, part) =>
        typeof node === 'object' && node !== null
          ? (node as Record<string, unknown>)[part]
          : undefined,
      bundle(namespace)
    );
  if (typeof value !== 'string') throw new Error(`Missing Spanish text ${namespace}:${key}`);
  return value;
}

// Same, with the `{{name}}` placeholders of the translation filled in (labels such as "Edit tower {{tower}}").
export function t(namespace: string, key: string, values: Record<string, string> = {}): string {
  return Object.entries(values).reduce(
    (text, [name, value]) => text.replaceAll(`{{${name}}}`, value),
    spanishText(namespace, key)
  );
}

export const TEXTS = {
  login: {
    emailLabel: spanishText('authentication', 'login.emailLabel'),
    passwordPlaceholder: spanishText('authentication', 'login.passwordPlaceholder'),
    submitButton: spanishText('authentication', 'login.submitButton'),
    recoverLink: spanishText('authentication', 'login.recoverLink'),
  },
  recovery: {
    submitButton: spanishText('authentication', 'recoveryPassword.submitButton'),
    newPasswordPlaceholder: spanishText('authentication', 'newPassword.passwordPlaceholder'),
    confirmPasswordPlaceholder: spanishText(
      'authentication',
      'newPassword.confirmPasswordPlaceholder'
    ),
    changeButton: spanishText('authentication', 'newPassword.submitButton'),
  },
  mfaLogin: {
    appCodeLabel: spanishText('authentication', 'login.mfa.appCodeLabel'),
    recoveryCodeLabel: spanishText('authentication', 'login.mfa.recoveryCodeLabel'),
    useRecovery: spanishText('authentication', 'login.mfa.useRecovery'),
    submitButton: spanishText('authentication', 'login.mfa.submitButton'),
    invalidCodeError: spanishText('authentication', 'login.mfa.invalidCodeError'),
  },
  twoStep: {
    sectionTitle: spanishText('two-step-verification', 'section.title'),
    enableButton: spanishText('two-step-verification', 'section.enableButton'),
    setupPasswordLabel: spanishText('two-step-verification', 'setup.password.label'),
    setupPasswordError: spanishText('two-step-verification', 'errors.invalidPasswordOrCode'),
    setupPasswordSubmit: spanishText('two-step-verification', 'setup.password.submit'),
    disableButton: spanishText('two-step-verification', 'section.disableButton'),
    statusEnabled: spanishText('two-step-verification', 'section.statusEnabled'),
    qrLabel: spanishText('two-step-verification', 'setup.qrLabel'),
    next: spanishText('two-step-verification', 'setup.next'),
    setupCodeLabel: spanishText('two-step-verification', 'setup.codeLabel'),
    confirmButton: spanishText('two-step-verification', 'setup.confirmButton'),
    codesTitle: spanishText('two-step-verification', 'codes.title'),
    savedCheckbox: spanishText('two-step-verification', 'codes.savedCheckbox'),
    done: spanishText('two-step-verification', 'codes.done'),
    passwordLabel: spanishText('two-step-verification', 'passwordCode.passwordLabel'),
    codeLabel: spanishText('two-step-verification', 'passwordCode.codeLabel'),
    disableSubmit: spanishText('two-step-verification', 'disable.submit'),
  },
  navbar: {
    userMenu: spanishText('navbar', 'userMenu'),
    logout: spanishText('navbar', 'logout'),
  },
  // The sidebar shows the backend's seeded workspace labels; they are worded like these translations.
  menu: {
    home: spanishText('settings-profile', 'breadcrumbHome'),
    users: spanishText('user-administration', 'detail.breadcrumbList'),
    permissions: spanishText('user-administration', 'catalog.tabs.permissions'),
  },
  usersList: {
    title: spanishText('user-administration', 'list.title'),
    searchPlaceholder: spanishText('user-administration', 'list.searchPlaceholder'),
  },
  userCrud: {
    createButton: spanishText('user-administration', 'create.button'),
    createTitle: spanishText('user-administration', 'create.title'),
    namePlaceholder: spanishText('user-administration', 'create.namePlaceholder'),
    nickNamePlaceholder: spanishText('user-administration', 'create.nickNamePlaceholder'),
    emailPlaceholder: spanishText('user-administration', 'create.emailPlaceholder'),
    submit: spanishText('user-administration', 'create.submit'),
    successTitle: spanishText('user-administration', 'create.successTitle'),
    sentText: spanishText('user-administration', 'invitation.sentText'),
    generatePassword: spanishText('user-administration', 'invitation.generatePassword'),
    resend: spanishText('user-administration', 'invitation.resend'),
    pendingTag: spanishText('user-administration', 'invitation.pendingTag'),
    showPassword: spanishText('user-administration', 'invitation.showPassword'),
    done: spanishText('user-administration', 'create.done'),
    deleteAction: spanishText('user-administration', 'delete.action'),
    deleteConfirm: spanishText('user-administration', 'delete.confirm'),
    deleteTitle: spanishText('user-administration', 'delete.title'),
    noResults: spanishText('user-administration', 'list.noResults'),
  },
  activate: {
    title: spanishText('authentication', 'activate.title'),
    submit: spanishText('authentication', 'activate.submitButton'),
    successTitle: spanishText('authentication', 'activate.successTitle'),
    goToLogin: spanishText('authentication', 'activate.goToLogin'),
    invalidTitle: spanishText('authentication', 'activate.invalidTitle'),
  },
  passwordChange: {
    title: spanishText('authentication', 'passwordChangeRequired.title'),
    currentPlaceholder: spanishText('authentication', 'passwordChangeRequired.currentPlaceholder'),
    newPlaceholder: spanishText('authentication', 'newPassword.passwordPlaceholder'),
    confirmPlaceholder: spanishText('authentication', 'newPassword.confirmPasswordPlaceholder'),
    submit: spanishText('authentication', 'newPassword.submitButton'),
    invalidCredentials: spanishText('authentication', 'login.invalidCredentialsError'),
  },
  settingsProfile: {
    personalInfoTitle: spanishText('settings-profile', 'personalInfoTitle'),
  },
  userAvatar: {
    removeButton: spanishText('user-avatar', 'removeButton'),
    confirmButton: spanishText('user-avatar', 'confirmButton'),
  },
  catalog: {
    title: spanishText('user-administration', 'catalog.title'),
    nameLabel: spanishText('user-administration', 'catalog.common.label'),
    edit: spanishText('user-administration', 'catalog.common.edit'),
    save: spanishText('user-administration', 'catalog.common.save'),
  },
} as const;
