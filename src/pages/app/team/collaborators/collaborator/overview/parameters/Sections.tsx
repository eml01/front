import DrawerSection from '@/pages/app/components/drawers/Section';
import { useUpdateProPreferenceDetails } from '@/pages/app/team/collaborators/collaborator/overview/profile/hooks/use-update-pro-preference-details';
import { Select, Form } from 'antd';
import React, { useContext, useState } from 'react';
import AppContext from '@/pages/app/context';
import { useAppState } from '@/hooks/use-app-state';
import { FormInstance } from 'antd/lib/form';
import { ISection } from '@/types/section.model';
import { useTranslation } from 'react-i18next';
import { getContrast } from '@/utils';
import styled from 'styled-components';

const Option = Select.Option;

interface Props {
  className?: string;
  form: FormInstance;
}

const Sections: React.FC<Props> = ({ form, className }) => {
  const {
    state: { sections, loadingSections },
    dispatch: appContextDispatch,
  } = useContext(AppContext);
  const { updateProPreferenceDetails } = useUpdateProPreferenceDetails();
  const locations = updateProPreferenceDetails?.locations ?? [];
  const { t } = useTranslation(undefined, { useSuspense: true });

  const [drawerSectionIsVisible, setDrawerSectionIsVisible] = useState<boolean>(false);

  const onCreateSection = (result: ISection) => {
    const sectionsCopy = [...sections];
    sectionsCopy.push(result);
    const sectionsCopySorted = sectionsCopy.sort((a, b) => {
      if (a.name!.toLowerCase() < b.name!.toLowerCase()) {
        return -1;
      }
      if (a.name!.toLowerCase() > b.name!.toLowerCase()) {
        return 1;
      }
      return 0;
    });

    appContextDispatch({
      type: 'SET_SECTIONS',
      payload: sectionsCopySorted,
    });

    const userSectionsCopy = [...form.getFieldValue(['sections'])];
    userSectionsCopy.push(result.id);
    form.setFieldsValue({ sections: userSectionsCopy });
  };

  return (
    <div className={className}>
      <h4>{t('GLOBAL.SECTIONS')}</h4>
      {!!sections?.length && (
        <Form.Item name="sections" style={{ marginBottom: 0 }}>
          <Select
            loading={loadingSections}
            disabled={loadingSections}
            getPopupContainer={(trigger) => trigger}
            placeholder={t('FORMS.SECTIONS_PLACEHOLDER')}
            mode="multiple"
            optionFilterProp="children"
            filterOption={(input, option) => option!.children.toLowerCase().indexOf(input.toLowerCase()) >= 0}
            suffixIcon={<i className="icon-search" />}
            tagRender={({ label, value, onClose }) => {
              const section = sections.find((s) => s.id === value);
              // The collaborator can be in a section missing from the sections loaded for the viewer: keep it in
              // the form value (saving would otherwise detach them from it) but render no tag, as for skills.
              if (!section) return <></>;
              return (
                <div
                  className={'tag'}
                  style={{
                    backgroundColor: section.background,
                    color: getContrast(section.background),
                  }}
                >
                  {label}
                  <i onClick={() => onClose()} className={'icon-cancel'} />
                </div>
              );
            }}
          >
            {sections.map((section) => (
              <Option value={section.id!} key={`section_${section.id}`}>
                {section.name}
              </Option>
            ))}
          </Select>
        </Form.Item>
      )}
      <button
        className="green"
        style={{ marginTop: 8 }}
        onClick={() => setDrawerSectionIsVisible(!drawerSectionIsVisible)}
      >
        + {t('SECTIONS.ADD_NEW_SECTION')}
      </button>
      <DrawerSection
        visible={drawerSectionIsVisible}
        onClose={() => setDrawerSectionIsVisible(false)}
        onSave={onCreateSection}
        locations={locations}
      />
    </div>
  );
};

const SectionsStyled = styled(Sections)`
  flex: 1;

  .tag {
    font-size: 12px;
    border-radius: 3px;
    margin-right: 5px;
    padding: 5px 3px 5px 8px;

    i {
      cursor: pointer;
    }
  }
`;

export default SectionsStyled;
