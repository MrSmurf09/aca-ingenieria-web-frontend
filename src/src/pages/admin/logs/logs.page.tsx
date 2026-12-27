// Components
import { PageCardComponent } from '@shared/ui/page-card/page-card.component';
import { TabsComponent } from '@shared/ui/tabs/tabs.component';
import { ActivityPanel } from './components/activity-panel.component';
import { ErrorsPanel } from './components/errors-panel.component';

// Libraries
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';

// Features
import { LogDetailDrawer } from '@features/logs';
import type { OpenedLog } from '@features/logs';

// Utils
import { LOG_TABS, TAB_PARAM } from './logs.util';
import type { LogTab } from './logs.util';

// Styles
import './logs.page.scss';

export const LogsPage = () => {
  const [t] = useTranslation('logs');
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get(TAB_PARAM);
  const tab: LogTab = LOG_TABS.find((value) => value === requested) ?? 'activity';
  const [opened, setOpened] = useState<OpenedLog | null>(null);

  // Each tab has its own filters: changing tab starts clean (the URL keeps only the tab).
  const changeTab = (key: string) => setSearchParams({ [TAB_PARAM]: key }, { replace: true });

  return (
    <div className="logs">
      <PageCardComponent>
        <h1 className="logs__title">{t('title')}</h1>
        <TabsComponent
          activeKey={tab}
          onChange={changeTab}
          items={LOG_TABS.map((key) => ({ key, label: t(`tabs.${key}`) }))}
        />
        {tab === 'activity' ? (
          <ActivityPanel onOpen={setOpened} />
        ) : (
          <ErrorsPanel onOpen={setOpened} />
        )}
      </PageCardComponent>
      <LogDetailDrawer opened={opened} onClose={() => setOpened(null)} onOpen={setOpened} />
    </div>
  );
};
