// Libraries
import {
  FiActivity,
  FiAlertTriangle,
  FiBookOpen,
  FiCalendar,
  FiCheckSquare,
  FiFileText,
  FiGrid,
  FiHome,
  FiLayers,
  FiPlayCircle,
  FiSettings,
  FiShield,
  FiShoppingBag,
  FiSliders,
  FiUserCheck,
  FiUsers,
} from 'react-icons/fi';

// Curated, explicit map from the backend catalog's `icon` column (a react-icons/fi export name, e.g.
// "FiHome") to the actual imported component — never a dynamic import by string, so an unknown or
// missing key just falls through to NAV_ICON_FALLBACK instead of breaking the build.
export const NAV_ICONS = {
  FiHome,
  FiAlertTriangle,
  FiLayers,
  FiSettings,
  FiShoppingBag,
  FiActivity,
  FiPlayCircle,
  FiFileText,
  FiUserCheck,
  FiUsers,
  FiShield,
  FiSliders,
  FiBookOpen,
  FiCalendar,
  FiCheckSquare,
} as const;

export const NAV_ICON_FALLBACK = FiGrid;
