import TableView from '@/layouts/TableView';
import PayrollTabNotice from '../../components/PayrollTabNotice';
import { hasFeature } from '@/utils';
import { BackTop, Form, Modal, Table, message } from 'antd';
import Axios from 'axios';
import moment, { Moment } from 'moment';
import 'moment-timezone';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IHrSheet } from '..';
import Header from './Header';
moment.tz.setDefault('Atlantic/Reykjavik');

import { useGenerateHrSheets, useHrSheetListTable, useMassValidateTimesheets, useMassInvalidateTimesheets } from '../hooks';
import { FEATURES } from '@/types/features.model';
import { useAppState } from '@/hooks/use-app-state';
import { on } from '@/events/bus';
import { HrSheetBroadcastEvent } from '../types';
import { FeatureSlug } from '@/types/feature-slugs.generated';

interface Props {
  departmentId?: string;
  dataSource: IHrSheet[];
  loading: boolean;
  datePickerValue: Moment;
  setDatePickerValue: React.Dispatch<React.SetStateAction<Moment>>;
  setHrSheets: React.Dispatch<React.SetStateAction<IHrSheet[]>>;
  allHrSheets: IHrSheet[];
}

const HrSheetsList: React.FC<Props> = ({
  departmentId,
  dataSource,
  loading,
  datePickerValue,
  setDatePickerValue,
  setHrSheets,
  allHrSheets,
}) => {
  const { loadingUsers, users, activeDepartmentId, features } = useAppState();
  const { t, i18n } = useTranslation(undefined, { useSuspense: false });
  const [allSelected, setAllSelected] = useState<boolean>(false);
  const [selectedIds, setSelectedIds] = useState<any[]>([]);
  const [form] = Form.useForm();
  const { generateHrSheets, isLoading: isGeneratingHrSheets } = useGenerateHrSheets(() =>
    message.success(t('REPORTS.TIMESHEETS.HR_SHEET_GENERATING_MESSAGE')),
  );
  const { columns } = useHrSheetListTable(datePickerValue, selectedIds, (newIds) => setSelectedIds(newIds));

  // Track the latest finishedAt per employee to prevent stale broadcast events from overwriting newer state
  const latestFinishedAtRef = useRef<Record<string, string>>({});

  const { massValidateTimesheets, isLoading: isMassValidating } = useMassValidateTimesheets(() => {
    message.success(t('REPORTS.TIMESHEETS.HR_SHEET_GENERATING_MESSAGE'));
    selectAll(false);
  });

  const { massInvalidateTimesheets, isLoading: isMassInvalidating } = useMassInvalidateTimesheets(() => {
    message.success(t('REPORTS.TIMESHEETS.HR_SHEET_GENERATING_MESSAGE'));
    selectAll(false);
  });

  const updateSheetValidation = useCallback((employeeId: string, validated: boolean, finishedAt: string) => {
    const lastFinished = latestFinishedAtRef.current[employeeId];
    if (lastFinished && finishedAt < lastFinished) {
      return; // Ignore stale event
    }
    latestFinishedAtRef.current[employeeId] = finishedAt;

    setHrSheets((prev) =>
      prev.map((sheet) =>
        sheet.recordId === employeeId ? { ...sheet, validated } : sheet,
      ),
    );
  }, [setHrSheets]);

  // Listen for broadcast events
  useEffect(() => {
    const off = on({
      'hrSheet.validated': (data: HrSheetBroadcastEvent) => {
        updateSheetValidation(data.employeeId, true, data.finishedAt);
      },
      'hrSheet.invalidated': (data: HrSheetBroadcastEvent) => {
        updateSheetValidation(data.employeeId, false, data.finishedAt);
      },
    });
    return off;
  }, [updateSheetValidation]);

  useEffect(() => {
    form.resetFields();
    form.setFieldsValue({
      ...dataSource?.reduce((x: any, b: IHrSheet) => ({ ...x, [b.recordId]: b.validated }), {}),
    });
    checkIfEverythingIsSelected();
  }, [i18n.language, dataSource]);

  const checkIfEverythingIsSelected = () => {
    for (const row in form.getFieldsValue()) {
      if (!row) {
        return false;
      }
    }
    return true;
  };

  const onWantToExportTimesheets = () => {
    const invalidatedSheets = dataSource.filter((hrSheet) => !hrSheet.validated);
    if (invalidatedSheets.length > 0) {
      Modal.confirm({
        className: 'modal-danger',
        title: t('GLOBAL.WARNING'),
        type: 'error',
        content: t('REPORTS.HR_TIMESHEETS.MODAL_EXPORT.INVALIDATED_WARNING', {
          invalidated: dataSource.length - invalidatedSheets.length,
          sheets: dataSource.length,
        }),
        cancelText: t('GLOBAL.CANCEL'),
        okText: t('GLOBAL.GENERATE'),
        okType: 'danger',
        maskClosable: true,
        onOk: () => onExportTimesheets(),
        onCancel: () => {},
      });
    } else {
      Modal.confirm({
        title: t('REPORTS.HR_TIMESHEETS.MODAL_EXPORT.TITLE'),
        type: 'warning',
        content: t('REPORTS.HR_TIMESHEETS.MODAL_EXPORT.CONTENT'),
        cancelText: t('GLOBAL.CANCEL'),
        okText: t('GLOBAL.YES'),
        okType: 'danger',
        maskClosable: true,
        onOk: () => onExportTimesheets(),
        onCancel: () => {},
      });
    }
  };

  const onExportTimesheets = () => {
    generateHrSheets(datePickerValue.format('YYYY-MM-DD'));
  };

  const selectAll = (selected: boolean) => {
    setAllSelected(selected);
    setSelectedIds(selected ? Object.keys(form.getFieldsValue()) : []);
  };

  const onValidate = () => {
    if (!selectedIds.length) return;
    massValidateTimesheets({
      departmentId: Number(activeDepartmentId),
      recordIds: selectedIds.map(Number),
      month: datePickerValue.format('YYYY-MM'),
    });
  };

  const onInvalidate = () => {
    if (!selectedIds.length) return;
    massInvalidateTimesheets({
      departmentId: Number(activeDepartmentId),
      recordIds: selectedIds.map(Number),
      month: datePickerValue.format('YYYY-MM'),
    });
  };

  return (
    <TableView>
      <BackTop visibilityHeight={20}>
        <i className="icon-up-big"></i>
      </BackTop>
      <PayrollTabNotice />
      <Header
        datePickerValue={datePickerValue}
        setDatePickerValue={setDatePickerValue}
        onWantToExportTimesheets={onWantToExportTimesheets}
        allSelected={allSelected}
        selectAll={selectAll}
        onValidate={onValidate}
        onInvalidate={onInvalidate}
        validating={isMassValidating || isMassInvalidating}
        isExportingTimesheets={isGeneratingHrSheets}
        loadingUsers={loadingUsers}
        users={users}
        dataSource={dataSource}
        setHrSheets={setHrSheets}
        allHrSheets={allHrSheets}
      />
      <Form form={form}>
        <Table
          loading={loading}
          dataSource={dataSource}
          columns={
            hasFeature(features, FeatureSlug.CLOCKING) ? columns : columns.filter((column) => column.key !== 'clocking')
          }
          rowKey="recordId"
          pagination={false}
        />
      </Form>
    </TableView>
  );
};

export default HrSheetsList;
