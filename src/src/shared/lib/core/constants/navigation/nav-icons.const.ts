// Libraries
import {
  FiActivity,
  FiBookOpen,
  FiCheckSquare,
  FiFileText,
  FiGrid,
  FiHome,
  FiPlayCircle,
  FiSettings,
  FiShield,
  FiShoppingBag,
  FiSliders,
  FiUsers,
} from 'react-icons/fi';

// Curated, explicit map from the backend catalog's `icon` column (a react-icons/fi export name, e.g.
// "FiHome") to the actual imported component — never a dynamic import by string, so an unknown or
// missing key just falls through to NAV_ICON_FALLBACK instead of breaking the build.
export const NAV_ICONS = {
  FiHome,
  FiSettings,
  FiShoppingBag,
  FiActivity,
  FiPlayCircle,
  FiFileText,
  FiUsers,
  FiShield,
  FiSliders,
  FiBookOpen,
  FiCheckSquare,
} as const;

export const NAV_ICON_FALLBACK = FiGrid;
