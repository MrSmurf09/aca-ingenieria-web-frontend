// Styles
import './page-card.component.scss';

// Types
import type { PageCardComponentProps } from './page-card.component.type';

// The white, shadowed card a list page sits in (user-roles-permissions spec, Flow 21). Extra classes are added,
// not substituted, so the card styling is never lost.
export const PageCardComponent = (props: PageCardComponentProps) => {
  const { className, ...rest } = props;

  return <section className={className ? `page-card ${className}` : 'page-card'} {...rest} />;
};
