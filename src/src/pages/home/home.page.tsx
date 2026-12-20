// Components
import { InputAutocompleteComponent } from '@shared/ui/inputs/input-autocomplete/input-autocomplete.component';
import { InputMainComponent } from '@shared/ui/inputs/input-main/input-main.component';
import { InputNumberComponent } from '@shared/ui/inputs/input-number/input-number.component';
import { InputPasswordComponent } from '@shared/ui/inputs/input-password/input-password.component';
import { SkeletonComponent } from '@shared/ui/skeleton/skeleton.component';
import { ButtonComponent } from '@shared/ui/button/button.component';
import { ModalComponent } from '@shared/ui/modal/modal.component';
import { PaginationComponent } from '@shared/ui/pagination/pagination.component';
import { DatePickerComponent } from '@shared/ui/picker/date-picker/date-picker.component';
import { RangePickerComponent } from '@shared/ui/picker/range-picker/range-picker.component';
import { SelectMainComponent } from '@shared/ui/select/select-main/select-main.component';
import { SwitchComponent } from '@shared/ui/switch/switch.component';
import { TableComponent } from '@shared/ui/table/table.component';
import { TabsComponent } from '@shared/ui/tabs/tabs.component';

// Libraries
import { useTranslation } from 'react-i18next';
import { useImmer } from 'use-immer';

// Styles
import './home.page.scss';

export const HomePage = () => {
  const [t] = useTranslation('home');
  const INITIAL_STATE = {
    isModalOpen: false,
  };
  const [state, setState] = useImmer(INITIAL_STATE);
  const { isModalOpen } = state;

  return (
    <div className="home__container">
      <h5 className="home__title">{t('mainTitle')}</h5>
      <div className="home__box">
        <InputAutocompleteComponent
          className="home__field"
          placeholder={t('demo.searchPlaceholder')}
        />
        <InputMainComponent className="home__field" placeholder={t('demo.typeHerePlaceholder')} />
        <InputNumberComponent className="home__field" placeholder={t('demo.numberPlaceholder')} />
        <InputPasswordComponent
          className="home__field"
          placeholder={t('demo.passwordPlaceholder')}
          autoComplete="new-password"
        />
        <ButtonComponent
          onClick={() =>
            setState((draft) => {
              draft.isModalOpen = true;
            })
          }
        >
          {t('openModalButton')}
        </ButtonComponent>
        <ModalComponent
          title={t('demo.modalTitle')}
          open={isModalOpen}
          onCancel={() =>
            setState((draft) => {
              draft.isModalOpen = false;
            })
          }
          onOk={() =>
            setState((draft) => {
              draft.isModalOpen = false;
            })
          }
        />
        <PaginationComponent />
        <DatePickerComponent />
        <RangePickerComponent />
        <SelectMainComponent className="home__field" placeholder={t('demo.selectPlaceholder')} />
        <SwitchComponent />
      </div>
      <TabsComponent
        items={[
          { label: t('demo.tab1'), key: '1' },
          { label: t('demo.tab2'), key: '2' },
        ]}
      />
      <TableComponent
        columns={[
          { title: t('demo.columnName'), dataIndex: 'name', key: 'name' },
          { title: t('demo.columnAge'), dataIndex: 'age', key: 'age' },
        ]}
        dataSource={[
          { key: '1', name: 'John Doe', age: 32 },
          { key: '2', name: 'Jane Smith', age: 28 },
        ]}
      />
      <SkeletonComponent variant="form" rows={2} />
    </div>
  );
};
