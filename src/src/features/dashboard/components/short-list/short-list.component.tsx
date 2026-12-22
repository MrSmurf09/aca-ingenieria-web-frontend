// Components
import { EmptyStateComponent } from '@shared/ui/empty-state/empty-state.component';

// Libraries
import { Link } from 'react-router-dom';

// Styles
import './short-list.component.scss';

// Types
import type { ReactNode } from 'react';

export interface ShortListItem {
  id: number;
  title: string;
  detail: string;
  // A status pill or any small mark shown on the right.
  trailing?: ReactNode;
}

interface ShortListComponentProps {
  title: string;
  // Where the whole list lives.
  to: string;
  seeAll: string;
  empty: string;
  items: ShortListItem[];
}

// A short list of what comes next; every row and the title take you to the module.
export const ShortListComponent = ({
  title,
  to,
  seeAll,
  empty,
  items,
}: ShortListComponentProps) => (
  <section className="short-list" aria-label={title}>
    <header className="short-list__header">
      <h2 className="short-list__title">{title}</h2>
      <Link className="short-list__all" to={to}>
        {seeAll}
      </Link>
    </header>
    {items.length === 0 ? (
      <EmptyStateComponent description={empty} />
    ) : (
      <ul className="short-list__items">
        {items.map((item) => (
          <li key={item.id}>
            <Link className="short-list__row" to={to}>
              <span className="short-list__text">
                <strong>{item.title}</strong>
                <span className="short-list__detail">{item.detail}</span>
              </span>
              {item.trailing}
            </Link>
          </li>
        ))}
      </ul>
    )}
  </section>
);
