// Styles
import './tag.component.scss';

// Types
import type { TagComponentProps } from './tag.component.type';

// Small pill for statuses and categories (a role, active/inactive). A plain element: antd's Tag adds a close
// button and color presets this template doesn't use. Extra classes are added, never substituted, so the variant
// colors are never lost.
export const TagComponent = (props: TagComponentProps) => {
  const { variant = 'default', className, ...rest } = props;
  const classes = ['tag', `tag--${variant}`, className].filter(Boolean).join(' ');

  return <span className={classes} {...rest} />;
};
