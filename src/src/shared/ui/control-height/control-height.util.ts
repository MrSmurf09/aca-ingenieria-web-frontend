// Styles
import './control-height.scss';

// Types
import type { ControlHeight } from './control-height.type';

// The component's own class, the height modifier and the consumer's className, merged: a consumer adding a
// class never drops the component's.
export function controlClassName(
  height: ControlHeight | undefined,
  ...classNames: (string | undefined)[]
): string {
  const heightClass = height ? `control-height control-height--${height}` : undefined;
  return [...classNames, heightClass].filter(Boolean).join(' ');
}
