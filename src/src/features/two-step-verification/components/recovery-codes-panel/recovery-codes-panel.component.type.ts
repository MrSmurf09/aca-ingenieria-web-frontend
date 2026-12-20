export interface RecoveryCodesPanelComponentProps {
  // `null` when the answer was an idempotent replay (the backend does not keep the codes).
  codes: string[] | null;
  // The user confirmed they stored the codes; the modal enables its close button with it.
  saved: boolean;
  onSavedChange: (saved: boolean) => void;
}
