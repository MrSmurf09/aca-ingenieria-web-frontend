export interface PasswordRequirementItem {
  key: string;
  label: string;
  met: boolean;
}

export interface PasswordRequirementsComponentProps {
  title?: string;
  items: PasswordRequirementItem[];
  className?: string;
}
