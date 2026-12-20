// Components - shared
import { ButtonComponent } from '@shared/ui/button/button.component';

// Libraries
import { useState } from 'react';
import { Checkbox } from 'antd';
import { useTranslation } from 'react-i18next';
import { FiCopy, FiDownload } from 'react-icons/fi';

// Const
import { RECOVERY_CODES_FILE_NAME } from '../../lib/two-step-verification.const';

// Utils
import { buildRecoveryCodesText, downloadTextFile } from '../../lib/two-step-verification.util';

// Styles
import './recovery-codes-panel.component.scss';

// Types
import type { RecoveryCodesPanelComponentProps } from './recovery-codes-panel.component.type';

// The recovery codes, shown once. They live in the props of this panel (state of the modal that got them) and nowhere
// else: not in Redux, storage or the query cache. `codes` is `null` for an idempotent replay, whose answer the backend
// redacted: the panel says they cannot be shown again instead of failing.
export const RecoveryCodesPanelComponent = ({
  codes,
  saved,
  onSavedChange,
}: RecoveryCodesPanelComponentProps) => {
  const [t] = useTranslation('two-step-verification');
  const [isCopied, setIsCopied] = useState(false);

  if (!codes) {
    return <p className="recovery-codes__notice">{t('codes.replayNotice')}</p>;
  }

  const copyAll = async () => {
    await navigator.clipboard.writeText(codes.join('\n'));
    setIsCopied(true);
  };

  return (
    <div className="recovery-codes">
      <p className="recovery-codes__description">{t('codes.description')}</p>
      <ul className="recovery-codes__list" aria-label={t('codes.listLabel')}>
        {codes.map((code) => (
          <li key={code} className="recovery-codes__item">
            <code className="recovery-codes__code">{code}</code>
          </li>
        ))}
      </ul>
      <div className="recovery-codes__actions">
        <ButtonComponent
          color="primary"
          variant="outlined"
          icon={<FiCopy />}
          onClick={() => void copyAll()}
        >
          {t('codes.copyAll')}
        </ButtonComponent>
        <ButtonComponent
          color="primary"
          variant="outlined"
          icon={<FiDownload />}
          onClick={() => downloadTextFile(RECOVERY_CODES_FILE_NAME, buildRecoveryCodesText(codes))}
        >
          {t('codes.download')}
        </ButtonComponent>
        <span className="recovery-codes__copied" role="status">
          {isCopied ? t('codes.copied') : ''}
        </span>
      </div>
      <Checkbox
        className="recovery-codes__saved"
        checked={saved}
        onChange={(event) => onSavedChange(event.target.checked)}
      >
        {t('codes.savedCheckbox')}
      </Checkbox>
    </div>
  );
};
