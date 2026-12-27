// Components
import { DrawerComponent } from '@shared/ui/drawer/drawer.component';
import { SkeletonComponent } from '@shared/ui/skeleton/skeleton.component';
import { TagComponent } from '@shared/ui/tag/tag.component';

// Hooks
import { useDimensions } from '@shared/lib/hooks/dimensions.hooks';

// Libraries
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';

// Constants
import { LEVEL_VARIANT, RESULT_VARIANT } from '../../logs.const';

// Queries
import { useActivityDetailQuery, useErrorDetailQuery } from '../../api/logs.queries';

// Styles
import './log-detail-drawer.component.scss';

// Types
import type { LogErrorItemDto, LogItemDto, OpenedLog } from '../../types';

const DATE_TIME_FORMAT = 'DD/MM/YYYY HH:mm:ss';
const COMPACT_MAX_WIDTH = 768;
const DRAWER_WIDTH = 560;

interface LogDetailDrawerProps {
  opened: OpenedLog | null;
  onClose: () => void;
  // An entry links to the ones of the same request: opening one of them replaces what the drawer shows.
  onOpen: (next: OpenedLog) => void;
}

export const LogDetailDrawer = ({ opened, onClose, onOpen }: LogDetailDrawerProps) => {
  const [t] = useTranslation('logs');
  const { widthSize } = useDimensions();
  const isActivity = opened?.kind === 'activity';
  const activity = useActivityDetailQuery(isActivity ? opened.id : null);
  const error = useErrorDetailQuery(opened?.kind === 'error' ? opened.id : null);
  const current = isActivity ? activity : error;

  const field = (label: string, value: React.ReactNode) => (
    <div className="log-detail__field">
      <dt className="log-detail__label">{label}</dt>
      <dd className="log-detail__value">{value ?? t('detail.none')}</dd>
    </div>
  );
  // Redacted by the API; shown as it arrives, pretty printed.
  const json = (label: string, value: unknown) =>
    value === null || value === undefined ? null : (
      <section className="log-detail__section">
        <h3 className="log-detail__heading">{label}</h3>
        <pre className="log-detail__code">
          {typeof value === 'string' ? value : JSON.stringify(value, null, 2)}
        </pre>
      </section>
    );
  const userOf = ({ userName, userId, actor }: LogItemDto) =>
    userName ?? actor ?? (userId === null ? t('detail.noUser') : `#${userId}`);

  const relatedErrors = (items: LogErrorItemDto[]) =>
    items.length > 0 && (
      <section className="log-detail__section">
        <h3 className="log-detail__heading">{t('detail.relatedErrors')}</h3>
        <ul className="log-detail__related">
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="log-detail__link"
                onClick={() => onOpen({ kind: 'error', id: item.id })}
              >
                {item.errorCode ?? t(`level.${item.level}`)}: {item.message}
              </button>
            </li>
          ))}
        </ul>
      </section>
    );
  const relatedActivity = (items: LogItemDto[]) =>
    items.length > 0 && (
      <section className="log-detail__section">
        <h3 className="log-detail__heading">{t('detail.relatedActivity')}</h3>
        <ul className="log-detail__related">
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="log-detail__link"
                onClick={() => onOpen({ kind: 'activity', id: item.id })}
              >
                {item.action} ({item.method})
              </button>
            </li>
          ))}
        </ul>
      </section>
    );

  const renderBody = () => {
    if (current.isLoading) return <SkeletonComponent variant="detail" rows={6} />;
    if (current.isError) return <p>{t('loadError')}</p>;
    if (opened?.kind === 'activity' && activity.data) {
      const entry = activity.data;
      return (
        <>
          <dl className="log-detail__list">
            {field(t('columns.date'), dayjs(entry.createdAt).format(DATE_TIME_FORMAT))}
            {field(t('columns.module'), entry.module)}
            {field(t('columns.action'), entry.action)}
            {field(
              t('detail.request'),
              <span className="log-detail__break">
                {entry.method} {entry.url}
              </span>
            )}
            {field(
              t('columns.result'),
              <TagComponent variant={RESULT_VARIANT[entry.status]}>
                {t(`result.${entry.status}`)}
                {entry.statusCode !== null && ` ${entry.statusCode}`}
              </TagComponent>
            )}
            {field(t('columns.user'), userOf(entry))}
            {field(
              t('columns.duration'),
              entry.durationMs === null ? null : t('detail.ms', { ms: entry.durationMs })
            )}
            {field(
              t('detail.requestId'),
              <span className="log-detail__break">{entry.requestId}</span>
            )}
            {field(t('detail.description'), entry.description)}
          </dl>
          {json(t('detail.params'), entry.params)}
          {json(t('detail.query'), entry.query)}
          {json(t('detail.body'), entry.body)}
          {relatedErrors(entry.relatedErrors)}
        </>
      );
    }
    if (opened?.kind === 'error' && error.data) {
      const entry = error.data;
      return (
        <>
          <dl className="log-detail__list">
            {field(t('columns.date'), dayjs(entry.createdAt).format(DATE_TIME_FORMAT))}
            {field(
              t('columns.level'),
              <TagComponent variant={LEVEL_VARIANT[entry.level]}>
                {t(`level.${entry.level}`)}
              </TagComponent>
            )}
            {field(t('columns.code'), entry.errorCode)}
            {field(
              t('columns.message'),
              <span className="log-detail__break">{entry.message}</span>
            )}
            {field(t('detail.context'), <span className="log-detail__break">{entry.context}</span>)}
            {field(
              t('detail.request'),
              <span className="log-detail__break">
                {entry.method} {entry.url}
              </span>
            )}
            {field(t('detail.status'), entry.statusCode)}
            {field(
              t('columns.user'),
              entry.userId === null ? t('detail.noUser') : `#${entry.userId}`
            )}
            {field(
              t('detail.requestId'),
              <span className="log-detail__break">{entry.requestId}</span>
            )}
          </dl>
          {json(t('detail.stack'), entry.stack)}
          {json(t('detail.requestData'), entry.request)}
          {json(t('detail.additionalInfo'), entry.additionalInfo)}
          {relatedActivity(entry.relatedActivity)}
        </>
      );
    }
    return null;
  };

  return (
    <DrawerComponent
      size={widthSize < COMPACT_MAX_WIDTH ? '100%' : DRAWER_WIDTH}
      title={t(isActivity ? 'detail.activityTitle' : 'detail.errorTitle')}
      open={opened !== null}
      onClose={onClose}
      destroyOnHidden
    >
      <div className="log-detail">{renderBody()}</div>
    </DrawerComponent>
  );
};
