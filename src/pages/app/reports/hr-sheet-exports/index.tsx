import React, { useEffect } from 'react';
import TableView from '@/layouts/TableView';
import { BackTop, Table } from 'antd';
import moment from 'moment';
import 'moment-timezone';
import { useTranslation } from 'react-i18next';
import { openReportDownload } from '@/lib/reportDownload';
import PayrollTabNotice from '../components/PayrollTabNotice';
import { useHrSheetExports, useHrSheetExportTable } from './hooks';
import { HrSheetExportFile } from './types';

const AppReportsHrSheetExports: React.FC = () => {
  const { hrSheetExports, isLoading } = useHrSheetExports();
  const { t, i18n } = useTranslation(undefined, { useSuspense: false });

  // What the row holds is a link to the api, which hands back a signed url for the file: saving it
  // straight off the cdn stopped working when the bucket went private. The name this page used to
  // build never reached the browser anyway, a download attribute being ignored on another origin.
  const onDownload = (file: HrSheetExportFile) => openReportDownload(file.url);

  const { columns } = useHrSheetExportTable(hrSheetExports, onDownload);

  useEffect(() => {
    moment.updateLocale(i18n.language, {
      week: {
        dow: 1,
      },
    });
  }, [i18n.language]);

  return (
    <TableView>
      <BackTop visibilityHeight={20}>
        <i className="icon-up-big"></i>
      </BackTop>
      <PayrollTabNotice />
      <header>
        <div className="left">
          <h2>{t('REPORTS.EXPORT_HR_TIMESHEETS.TITLE')}</h2>
        </div>
      </header>
      <Table loading={isLoading} dataSource={hrSheetExports.exports} columns={columns} rowKey="id" pagination={false} />
    </TableView>
  );
};

export default AppReportsHrSheetExports;
