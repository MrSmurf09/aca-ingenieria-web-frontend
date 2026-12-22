// Components
import { ButtonComponent } from '@shared/ui/button/button.component';
import { InputTextAreaComponent } from '@shared/ui/inputs/input-textarea/input-textarea.component';
import { ModalComponent } from '@shared/ui/modal/modal.component';
import { SkeletonComponent } from '@shared/ui/skeleton/skeleton.component';
import { TagComponent } from '@shared/ui/tag/tag.component';

// Libraries
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';

// Hooks
import { errorText, useNotify } from '@app/store/notify.hooks';

// Api
import {
  useChangeIncidentStatusMutation,
  useCommentIncidentMutation,
  useIncidentQuery,
} from '../../api/incidents.queries';

// Types
import { INCIDENT_TRANSITIONS } from '../../types';

interface IncidentDetailModalProps {
  id: number;
  // Only accounts with INCIDENTS.MANAGE move the status.
  manages: boolean;
  onClose: () => void;
}

const STATUS_VARIANT = {
  open: 'info',
  in_progress: 'warning',
  resolved: 'success',
  closed: 'primary',
} as const;
const PRIORITY_VARIANT = { low: 'default', medium: 'warning', high: 'danger' } as const;
const COMMENT_MAX = 1000;

export const IncidentDetailModal = ({ id, manages, onClose }: IncidentDetailModalProps) => {
  const [t] = useTranslation('incidents');
  const { data, isLoading, isError } = useIncidentQuery(id);
  const changeStatus = useChangeIncidentStatusMutation();
  const comment = useCommentIncidentMutation();
  const notify = useNotify();
  const [draft, setDraft] = useState('');
  const errorSource = changeStatus.error ?? comment.error;
  const errorMessage = errorSource ? errorText(errorSource, t('form.genericError')) : null;

  const send = () => {
    const body = draft.trim();
    if (!body) return;
    comment.mutate(
      { id, body },
      {
        onSuccess: () => {
          setDraft('');
          notify.success(t('toast.commented'));
        },
      }
    );
  };

  const renderBody = () => {
    if (isLoading) return <SkeletonComponent variant="detail" />;
    if (isError || !data) return <p>{t('loadError')}</p>;
    const nextStatuses = manages ? INCIDENT_TRANSITIONS[data.status] : [];
    return (
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <TagComponent variant={STATUS_VARIANT[data.status]}>
            {t(`status.${data.status}`)}
          </TagComponent>
          <TagComponent variant={PRIORITY_VARIANT[data.priority]}>
            {t(`priority.${data.priority}`)}
          </TagComponent>
        </div>
        <p className="incidents__meta">
          {t('reportedBy', {
            name: data.reporterName,
            date: dayjs(data.createdAt).format('DD/MM/YYYY HH:mm'),
          })}
          {data.tower &&
            data.number &&
            `, ${t('apartment', { tower: data.tower, number: data.number })}`}
        </p>
        <p className="incidents__description">{data.description}</p>

        {nextStatuses.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">{t('moveTo')}</span>
            {nextStatuses.map((status) => (
              <ButtonComponent
                key={status}
                color="primary"
                variant="outlined"
                loading={changeStatus.isPending && changeStatus.variables?.status === status}
                onClick={() =>
                  changeStatus.mutate(
                    { id, status },
                    { onSuccess: () => notify.success(t('toast.status')) }
                  )
                }
              >
                {t(`status.${status}`)}
              </ButtonComponent>
            ))}
          </div>
        )}

        <section aria-labelledby="incident-comments" className="flex flex-col gap-3">
          <h2 id="incident-comments" className="incidents__subtitle">
            {t('comments.title', { count: data.comments.length })}
          </h2>
          {data.comments.length === 0 && <p className="incidents__meta">{t('comments.empty')}</p>}
          <ul className="flex list-none flex-col gap-2">
            {data.comments.map((item) => (
              <li className="incidents__comment" key={item.id}>
                <p className="incidents__meta">
                  <strong>{item.authorName}</strong>,{' '}
                  {dayjs(item.createdAt).format('DD/MM/YYYY HH:mm')}
                </p>
                <p>{item.body}</p>
              </li>
            ))}
          </ul>
          {data.status === 'closed' ? (
            <p className="incidents__meta">{t('comments.closed')}</p>
          ) : (
            <div className="flex flex-col gap-2">
              <InputTextAreaComponent
                rows={3}
                maxLength={COMMENT_MAX}
                showCount
                aria-label={t('comments.label')}
                placeholder={t('comments.placeholder')}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
              />
              <div className="flex justify-end">
                <ButtonComponent
                  type="primary"
                  disabled={draft.trim() === ''}
                  loading={comment.isPending}
                  onClick={send}
                >
                  {t('comments.send')}
                </ButtonComponent>
              </div>
            </div>
          )}
        </section>
        {errorMessage && (
          <p className="incidents__field-error" role="alert">
            {errorMessage}
          </p>
        )}
      </div>
    );
  };

  return (
    <ModalComponent
      centered
      open
      width={600}
      title={data?.title ?? t('detailTitle')}
      footer={null}
      onCancel={onClose}
    >
      {renderBody()}
    </ModalComponent>
  );
};
