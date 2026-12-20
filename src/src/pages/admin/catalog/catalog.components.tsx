// Components
import { ButtonComponent } from '@shared/ui/button/button.component';
import { EmptyStateComponent } from '@shared/ui/empty-state/empty-state.component';
import { ModalComponent } from '@shared/ui/modal/modal.component';

// Libraries
import { useTranslation } from 'react-i18next';

// Hooks
import { indentDepth } from './catalog.hooks';

// Types
import type { ReactNode } from 'react';

interface ConfirmModalProps {
  open: boolean;
  message: string;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

// Same confirmation dialog as /admin/users/:id.
export const ConfirmModal = ({
  open,
  message,
  loading,
  onCancel,
  onConfirm,
}: ConfirmModalProps) => {
  const [t] = useTranslation('user-administration');

  return (
    <ModalComponent
      centered
      open={open}
      footer={null}
      closable={false}
      width={420}
      mask={{ closable: !loading }}
      onCancel={() => !loading && onCancel()}
    >
      <div className="catalog__confirm">
        <p className="catalog__confirm-text">{message}</p>
        <div className="catalog__confirm-actions">
          <ButtonComponent color="primary" variant="outlined" disabled={loading} onClick={onCancel}>
            {t('catalog.common.cancel')}
          </ButtonComponent>
          <ButtonComponent type="primary" loading={loading} onClick={onConfirm}>
            {t('catalog.common.confirm')}
          </ButtonComponent>
        </div>
      </div>
    </ModalComponent>
  );
};

interface FormFieldProps {
  id: string;
  label: string;
  required?: boolean | undefined;
  error?: string | undefined;
  hint?: string | undefined;
  children: ReactNode;
}

export const FormField = ({ id, label, required, error, hint, children }: FormFieldProps) => (
  <label className="catalog__field" htmlFor={id}>
    <span className="catalog__field-label">
      {label}
      {required && <span className="catalog__field-required">*</span>}
    </span>
    {children}
    {hint && !error && <span className="catalog__field-hint">{hint}</span>}
    <span className="catalog__field-error">{error}</span>
  </label>
);

export interface CatalogCardItem {
  key: string | number;
  title: ReactNode;
  fields: { label: string; value: ReactNode }[];
  actions?: ReactNode | undefined;
  // Indentation level, for the workspace tree.
  depth?: number | undefined;
}

// The compact (≤1024px) version of a catalog table: one card per row with its fields and actions.
export const CatalogCardList = ({ items }: { items: CatalogCardItem[] }) => {
  const [t] = useTranslation('user-administration');

  if (items.length === 0) return <EmptyStateComponent description={t('catalog.common.empty')} />;
  return (
    <ul className="catalog__cards">
      {items.map((item) => (
        <li
          key={item.key}
          className={`catalog__card-item catalog__card-item--depth-${indentDepth(item.depth ?? 0)}`}
        >
          <div className="catalog__card-title">{item.title}</div>
          <dl className="catalog__card-fields">
            {item.fields.map((field) => (
              <div key={field.label} className="catalog__card-field">
                <dt>{field.label}</dt>
                <dd>{field.value}</dd>
              </div>
            ))}
          </dl>
          {item.actions && <div className="catalog__card-actions">{item.actions}</div>}
        </li>
      ))}
    </ul>
  );
};

export const LoadError = ({ onRetry }: { onRetry: () => void }) => {
  const [t] = useTranslation('user-administration');

  return (
    <div className="catalog__error">
      <p className="catalog__error-text">{t('catalog.common.loadError')}</p>
      <ButtonComponent color="primary" variant="outlined" onClick={onRetry}>
        {t('catalog.common.retry')}
      </ButtonComponent>
    </div>
  );
};
