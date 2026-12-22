// Components
import { ButtonComponent } from '@shared/ui/button/button.component';
import { EmptyStateComponent } from '@shared/ui/empty-state/empty-state.component';
import { PageCardComponent } from '@shared/ui/page-card/page-card.component';
import { SkeletonComponent } from '@shared/ui/skeleton/skeleton.component';
import { TagComponent } from '@shared/ui/tag/tag.component';

// Libraries
import { useTranslation } from 'react-i18next';
import {
  FiAlertTriangle,
  FiCalendar,
  FiClock,
  FiLayers,
  FiLogIn,
  FiUserCheck,
} from 'react-icons/fi';
import dayjs from 'dayjs';

// Features
import {
  ShortListComponent,
  StatTileComponent,
  useDashboardSummaryQuery,
} from '@features/dashboard';
import type { ShortListItem } from '@features/dashboard';
import { useMyProfileQuery } from '@features/settings-profile';

// Styles
import './home.page.scss';

const PRIORITY_VARIANT = { low: 'default', medium: 'warning', high: 'danger' } as const;
const VISIT_VARIANT = { expected: 'info', inside: 'success' } as const;
const RESERVATION_VARIANT = { pending: 'warning', approved: 'success' } as const;

export const HomePage = () => {
  const [t, i18n] = useTranslation('home');
  const { data, isLoading, isError, refetch } = useDashboardSummaryQuery();
  const { data: profile } = useMyProfileQuery();
  const firstName = profile?.name?.split(' ')[0];
  const date = new Intl.DateTimeFormat(i18n.language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());

  const day = (value: string) =>
    value === dayjs().format('YYYY-MM-DD') ? t('today') : dayjs(value).format('DD/MM/YYYY');
  const place = (tower: string, number: string) => t('apartment', { tower, number });

  const renderContent = () => {
    if (isLoading) return <SkeletonComponent variant="stats" />;
    if (isError || !data) {
      return (
        <div className="flex flex-col items-center gap-3 py-10">
          <p>{t('loadError')}</p>
          <ButtonComponent color="primary" variant="outlined" onClick={() => void refetch()}>
            {t('retry')}
          </ButtonComponent>
        </div>
      );
    }
    const { visits, reservations, incidents, apartments } = data;
    if (!visits && !reservations && !incidents && !apartments) {
      return <EmptyStateComponent description={t('nothing')} />;
    }

    const visitItems: ShortListItem[] = (visits?.upcoming ?? []).map((visit) => ({
      id: visit.id,
      title: visit.visitorName,
      detail: `${place(visit.tower, visit.number)}, ${day(visit.visitDate)}`,
      trailing: (
        <TagComponent
          variant={VISIT_VARIANT[visit.status as keyof typeof VISIT_VARIANT] ?? 'default'}
        >
          {t(`visitStatus.${visit.status}`)}
        </TagComponent>
      ),
    }));
    const reservationItems: ShortListItem[] = (reservations?.upcoming ?? []).map((item) => ({
      id: item.id,
      title: item.commonAreaName,
      detail: `${day(item.date)}, ${item.startTime} - ${item.endTime}, ${place(item.tower, item.number)}`,
      trailing: (
        <TagComponent
          variant={
            RESERVATION_VARIANT[item.status as keyof typeof RESERVATION_VARIANT] ?? 'default'
          }
        >
          {t(`reservationStatus.${item.status}`)}
        </TagComponent>
      ),
    }));
    const incidentItems: ShortListItem[] = (incidents?.recent ?? []).map((item) => ({
      id: item.id,
      title: item.title,
      detail: `${t(`incidentStatus.${item.status}`)}, ${dayjs(item.createdAt).format('DD/MM/YYYY')}`,
      trailing: (
        <TagComponent variant={PRIORITY_VARIANT[item.priority]}>
          {t(`priority.${item.priority}`)}
        </TagComponent>
      ),
    }));

    return (
      <div className="flex flex-col gap-6">
        <div className="home__tiles">
          {visits && (
            <>
              <StatTileComponent
                to="/visits"
                icon={<FiUserCheck />}
                label={t('tiles.visitsToday')}
                value={visits.today}
              />
              <StatTileComponent
                to="/visits?status=inside"
                icon={<FiLogIn />}
                label={t('tiles.inside')}
                value={visits.inside}
              />
            </>
          )}
          {reservations && (
            <>
              <StatTileComponent
                to="/reservations?status=pending"
                icon={<FiClock />}
                label={t(reservations.today === undefined ? 'tiles.myPending' : 'tiles.toApprove')}
                value={reservations.pending}
                highlight={reservations.pending > 0}
              />
              {reservations.today !== undefined && (
                <StatTileComponent
                  to="/reservations"
                  icon={<FiCalendar />}
                  label={t('tiles.reservationsToday')}
                  value={reservations.today}
                />
              )}
            </>
          )}
          {incidents && (
            <>
              <StatTileComponent
                to="/incidents?status=open"
                icon={<FiAlertTriangle />}
                label={t('tiles.openIncidents')}
                value={incidents.open}
                highlight={incidents.open > 0}
              />
              <StatTileComponent
                to="/incidents?status=in_progress"
                icon={<FiAlertTriangle />}
                label={t('tiles.inProgress')}
                value={incidents.inProgress}
              />
            </>
          )}
          {apartments && (
            <StatTileComponent
              to="/apartments"
              icon={<FiLayers />}
              label={t('tiles.withoutResidents', { total: apartments.total })}
              value={apartments.withoutResidents}
              highlight={apartments.withoutResidents > 0}
            />
          )}
        </div>
        <div className="home__lists">
          {visits && (
            <ShortListComponent
              title={t('lists.visits')}
              to="/visits"
              seeAll={t('seeAll')}
              empty={t('lists.visitsEmpty')}
              items={visitItems}
            />
          )}
          {reservations && (
            <ShortListComponent
              title={t('lists.reservations')}
              to="/reservations"
              seeAll={t('seeAll')}
              empty={t('lists.reservationsEmpty')}
              items={reservationItems}
            />
          )}
          {incidents && (
            <ShortListComponent
              title={t('lists.incidents')}
              to="/incidents"
              seeAll={t('seeAll')}
              empty={t('lists.incidentsEmpty')}
              items={incidentItems}
            />
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="home">
      <PageCardComponent>
        <header className="mb-5 flex flex-col gap-1">
          <h1 className="home__title">
            {firstName ? t('greeting', { name: firstName }) : t('title')}
          </h1>
          <p className="home__date">{date}</p>
        </header>
        {renderContent()}
      </PageCardComponent>
    </div>
  );
};
