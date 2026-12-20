// Libraries
import { useState } from 'react';

// Utils
import { getInitials } from './avatar.util';

// Styles
import './avatar.component.scss';

// Types
import type { AvatarComponentProps } from './avatar.component.type';

// Avatar with a photo or, without one, the initials. A plain element is enough: antd's Avatar would add
// ResizeObserver/matchMedia machinery for nothing. The photo is decorative (the span carries the accessible name).
export const AvatarComponent = (props: AvatarComponentProps) => {
  const defaultProps: AvatarComponentProps = {
    size: 40,
    className: 'avatar',
  };
  const { name, size, className, src } = { ...defaultProps, ...props };
  // The source that failed to load, so a new source is tried again and a broken one never shows the broken icon.
  const [failedSrc, setFailedSrc] = useState<string | undefined>(undefined);
  const showPhoto = src !== undefined && src !== failedSrc;

  return (
    <span role="img" aria-label={name} className={`${className} avatar--size-${size}`}>
      {showPhoto ? (
        <img className="avatar__photo" src={src} alt="" onError={() => setFailedSrc(src)} />
      ) : (
        getInitials(name)
      )}
    </span>
  );
};
