// Libraries
import { FiMoon, FiSun } from 'react-icons/fi';

// Styles
import './theme-toggle.component.scss';

interface ThemeToggleComponentProps {
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}

// Light / dark theme as one icon button. It is still a switch for assistive technology and tests (role, checked state and
// name); the sun and the moon swap with a short turn instead of a sliding knob.
export const ThemeToggleComponent = ({ checked, label, onChange }: ThemeToggleComponentProps) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    title={label}
    className={`theme-toggle${checked ? ' theme-toggle--dark' : ''}`}
    onClick={() => onChange(!checked)}
  >
    <FiSun className="theme-toggle__icon theme-toggle__icon--sun" aria-hidden="true" />
    <FiMoon className="theme-toggle__icon theme-toggle__icon--moon" aria-hidden="true" />
  </button>
);
