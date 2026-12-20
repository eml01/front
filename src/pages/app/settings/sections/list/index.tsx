import TableView from '@/layouts/TableView';
import DrawerAssignUsers from '@/pages/app/components/drawers/AssignUsers';
import DrawerSection from '@/pages/app/components/drawers/Section';
import AppContext from '@/pages/app/context';
import Callout from '@/pages/app/settings/components/Callout';
import { useUpdateProPreferenceDetails } from '@/pages/app/team/collaborators/collaborator/overview/profile/hooks/use-update-pro-preference-details';
import { ISection } from '@/types/section.model';
import { getPosSectionsQuota } from '@/utils';
import { Alert, message, Modal, Table } from 'antd';
import axios from 'axios';
import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Header from './components/Header';
import { useSectionsListTable } from './hooks';
import { useAppState } from '@/hooks/use-app-state';

interface Props {
  className?: string;
}

interface IUserForAttribution {
  recordId: string;
  displayName: string;
  active: boolean;
}

const SectionsList: React.FC<Props> = ({ className }) => {
  const { dispatch } = useContext(AppContext);
  const {
    loadingSections,
    sections,
    activeDepartmentId,
    featuresContext,
    activeSection: appActiveSection,
  } = useAppState();
  const { updateProPreferenceDetails } = useUpdateProPreferenceDetails();
  const locations = useMemo(() => updateProPreferenceDetails?.locations ?? [], [updateProPreferenceDetails?.locations]);
  const sectionsRef = useRef(sections);
  sectionsRef.current = sections;
  const { t } = useTranslation(undefined, { useSuspense: false });
  const [filteredSections, setFilteredSections] = useState<ISection[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [activeSection, setActiveSection] = useState<ISection | null>(null);
  const [showAssignDrawer, setShowAssignDrawer] = useState<ISection | null>(null);

  const { quantity: sectionsQuota, used: sectionsUsedInitial } = getPosSectionsQuota(featuresContext);
  const [sectionsUsed, setSectionsUsed] = useState<number>(sectionsUsedInitial);
  useEffect(() => {
    setSectionsUsed(sectionsUsedInitial);
  }, [sectionsUsedInitial]);
  const atLimit = sectionsQuota !== null && sectionsUsed >= sectionsQuota;

  useEffect(() => {
    const filteredSections = sections.filter((section: any) => {
      return Object.keys(section).some((key) => {
        if (key === 'background') {
          return false;
        }
        if (typeof section[key] === 'string') {
          return section[key].toLowerCase().includes(searchTerm.toLowerCase());
        } else {
          return false;
        }
      });
    });
    setFilteredSections(filteredSections);
  }, [sections, searchTerm]);

  const onWantToDelete = (sectionId: string) => {
    const cancelTokenSource = axios.CancelToken.source();
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/sections/${sectionId}/users`, {
        cancelToken: cancelTokenSource.token,
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .then(({ data }) => {
        if (data.length > 0 && data.find((user: IUserForAttribution) => user.active == true)) {
          return Modal.error({
            title: t('GLOBAL.CANNOT_DELETE'),
            content: t('SETTINGS.TOOLBOX.SECTIONS.CANNOT_DELETE'),
          });
        } else {
          Modal.confirm({
            title: t('GLOBAL.DELETION'),
            icon: null,
            content: t('SECTIONS.MODAL_DELETE_SECTION.CONTENT'),
            cancelText: t('GLOBAL.CANCEL'),
            okText: t('GLOBAL.REMOVE'),
            okType: 'danger',
            onOk: () => {
              onDelete(sectionId);
            },
            onCancel: () => {},
          });
        }
      })
      .catch((error) => {
        if (!axios.isCancel(error)) {
          console.error(error);
        }
      });
  };

  const refreshFeaturesContext = () => {
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/accounting/features`, {
        params: { departmentId: activeDepartmentId },
      })
      .then(({ data }) => dispatch({ type: 'SET_FEATURES_CONTEXT', payload: data }))
      .catch(() => {});
  };

  const onDelete = (sectionId: string) => {
    const sectionsCopy = [...sectionsRef.current];
    const index = sectionsCopy.findIndex((section) => section.id === sectionId);

    if (~index) {
      const sectionsResult = [...sectionsCopy];
      sectionsResult.splice(index, 1);
      dispatch({
        type: 'SET_SECTIONS',
        payload: sectionsResult,
      });
      setSectionsUsed((x) => Math.max(0, x - 1));
    }

    axios
      .delete(`${process.env.REACT_APP_API_URL}/v3/sections/${sectionId}`)
      .then(() => {
        // the deleted section can no longer be the one the planning is filtered on
        if (sectionId === appActiveSection) {
          dispatch({
            type: 'SET_ACTIVE_SECTION',
            payload: undefined,
          });
        }
        refreshFeaturesContext();
      })
      .catch((error) => {
      if (~index) {
        console.error(error);
        message.error(t('SECTIONS.MODAL_DELETE_SECTION.MESSAGE_ERROR'));
        if (sectionsCopy) {
          dispatch({
            type: 'SET_SECTIONS',
            payload: sectionsCopy,
          });
          setSectionsUsed((x) => x + 1);
        }
      }
    });
  };

  const onSearchChange = (e: React.ChangeEvent) => {
    const value = (e.target as HTMLInputElement).value;
    setSearchTerm(value);
  };

  const onSave = (result: ISection) => {
    const sectionsCopy = [...sectionsRef.current];
    const index = sectionsCopy.findIndex((section) => section.id === result.id);

    if (~index) {
      sectionsCopy[index] = result;
      dispatch({
        type: 'SET_SECTIONS',
        payload: sectionsCopy,
      });
    } else {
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
      dispatch({
        type: 'SET_SECTIONS',
        payload: sectionsCopySorted,
      });
      setSectionsUsed((x) => x + 1);
      refreshFeaturesContext();
    }
  };

  const { columns } = useSectionsListTable(
    (section) => setActiveSection(section),
    (sectionId) => setShowAssignDrawer(sectionId),
    onWantToDelete,
    locations,
  );

  return (
    <React.Fragment>
      <h2>{t('GLOBAL.SECTIONS')}</h2>
      <div style={{ backgroundColor: 'white', padding: 25, borderRadius: 10, marginTop: 25 }}>
        {sectionsQuota !== null &&
          (atLimit ? (
            <Alert
              type="warning"
              showIcon
              style={{ marginBottom: 20 }}
              message={t('SETTINGS.SECTIONS.QUOTA.LIMIT_REACHED', { max: sectionsQuota })}
              description={
                <span>
                  {t('SETTINGS.SECTIONS.QUOTA.CONTACT_SALES')}{' '}
                  <a href={`mailto:${featuresContext?.salesManagerEmail || 'sales@shyfter.co'}`}>
                    {featuresContext?.salesManagerEmail || 'sales@shyfter.co'}
                  </a>
                </span>
              }
            />
          ) : (
            <Callout style={{ marginBottom: 20 }}>
              {t('SETTINGS.SECTIONS.QUOTA.ALLOWANCE', { used: sectionsUsed, max: sectionsQuota })}
            </Callout>
          ))}
        <TableView>
          <Header
            disabled={false}
            createDisabled={atLimit}
            createDisabledTooltip={t('SETTINGS.SECTIONS.QUOTA.LIMIT_TOOLTIP', {
              email: featuresContext?.salesManagerEmail || 'sales@shyfter.co',
            })}
            onSearchChange={onSearchChange}
            onCreate={() => {
              if (atLimit) {
                return;
              }
              setActiveSection({});
            }}
          />
          <Table
            className={className}
            loading={loadingSections}
            dataSource={filteredSections}
            columns={columns}
            rowKey="id"
            pagination={false}
          />
        </TableView>
        <DrawerSection
          section={activeSection}
          visible={!!activeSection}
          onClose={() => setActiveSection(null)}
          onSave={onSave}
          locations={locations}
        />
        <DrawerAssignUsers
          departmentId={activeDepartmentId}
          entity={showAssignDrawer}
          entityName="sections"
          onClose={() => setShowAssignDrawer(null)}
        />
      </div>
    </React.Fragment>
  );
};

export default SectionsList;
