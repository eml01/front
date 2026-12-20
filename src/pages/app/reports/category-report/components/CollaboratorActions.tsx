import AppContext from '@/pages/app/context';
import { CalendarOutlined, UserOutlined } from '@ant-design/icons';
import { Popover } from 'antd';
import { Moment } from 'moment';
import React, { useContext, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

interface Props {
  recordId: string;
  displayName: string;
  /** First day of the reported period: the schedule opens on that week. */
  periodStart: Moment;
}

/**
 * A name in this report leads two ways: to the profile behind the figures, or
 * to the schedule that produced them. Clicking asks which rather than guessing.
 */
const CollaboratorActions: React.FC<Props> = ({ recordId, displayName, periodStart }) => {
  const {
    state: { activeDepartment },
  } = useContext(AppContext);
  const { t } = useTranslation(undefined, { useSuspense: false });
  const [visible, setVisible] = useState<boolean>(false);

  const view = activeDepartment?.scheduleParams?.default_schedule_view;
  const scheduleView = view === 'ops' ? 'operational' : view || 'week';

  const itemStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: 9,
    padding: '7px 10px',
    borderRadius: 6,
    fontSize: 13,
    color: '#1F2C3D',
    whiteSpace: 'nowrap',
  };

  return (
    <Popover
      trigger="click"
      placement="bottomLeft"
      visible={visible}
      onVisibleChange={setVisible}
      overlayInnerStyle={{ padding: 4, borderRadius: 8 }}
      content={
        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 168 }}>
          <Link to={`/app/team/collaborators/${recordId}`} style={itemStyle} onClick={() => setVisible(false)}>
            <UserOutlined style={{ color: '#98A2B3' }} />
            {t('REPORTS.CATEGORY_REPORT.VIEW_PROFILE')}
          </Link>
          <Link
            to={`/app/hours/manage/${scheduleView}/${periodStart.format('YYYY-MM-DD')}`}
            style={itemStyle}
            onClick={() => setVisible(false)}
          >
            <CalendarOutlined style={{ color: '#98A2B3' }} />
            {t('REPORTS.CATEGORY_REPORT.VIEW_SCHEDULE')}
          </Link>
        </div>
      }
    >
      <button type="button" className="name-trigger">
        {displayName}
      </button>
    </Popover>
  );
};

export default CollaboratorActions;
