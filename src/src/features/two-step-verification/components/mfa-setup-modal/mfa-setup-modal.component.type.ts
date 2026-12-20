export interface MfaSetupModalComponentProps {
  // Called when the modal is closed for good; the parent unmounts it, which drops the key and the recovery codes.
  onClose: () => void;
}

export type MfaSetupStep = 'password' | 'qr' | 'confirm' | 'codes';
