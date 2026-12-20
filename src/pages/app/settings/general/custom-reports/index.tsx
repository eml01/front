import { useAppState } from '@/hooks/use-app-state';
import TableView from '@/layouts/TableView';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { IReportTemplate, IReportTemplateColumn, IReportTemplateField } from '@/types/report-template.model';
import { handleError, hasFeature } from '@/utils';
import { Breadcrumb, Button, Input, message, Modal, Select, Switch, Table } from 'antd';
import { SelectValue } from 'antd/es/select';
import axios from 'axios';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import DrawerTimesheetReport from '../../../components/drawers/TimesheetReport';
import Header from './components/Header';
import ReportTable from './components/ReportTable';
import { useCustomReportsTable } from './hooks';

interface Props {
  className?: string;
}

const ManageCustomReports: React.FC<Props> = ({ className }) => {
  const { activeDepartmentId, activeDepartment, tasks, features, featuresContext } = useAppState();
  const { t } = useTranslation();
  const history = useHistory();
  const [loading, setLoading] = useState<boolean>(false);
  const [drawerVisible, setDrawerVisible] = useState<boolean>(false);
  const [titleEditable, setTitleEditable] = useState<boolean>(false);
  const [duplicateLoading, setDuplicateLoading] = useState<boolean>(false);
  const [reports, setReports] = useState<IReportTemplate[]>([]);
  const [fields, setFields] = useState<IReportTemplateField[]>([]);
  const [activeReport, setActiveReport] = useState<IReportTemplate | null>(null);
  const [title, setTitle] = useState<string>('');
  const [reportColumns, setReportColumns] = useState<IReportTemplateColumn[]>([]);
  // Add state for calculationMethodSelectValue
  const [calculationMethodSelectValue, setCalculationMethodSelectValue] = useState<string>('null');

  const getReport = (id: string) => {
    if (id) {
      axios
        .get(`${process.env.REACT_APP_API_URL}/v3/timesheet-reports/template/${id}`, {
          params: {
            departmentId: activeDepartmentId,
          },
        })
        .then(({ data }) => {
          setActiveReport(data);
          setReportColumns(data.columns);
        })
        .catch((err) => {
          message.error(Object.values(err.response.data.errors).flat(1)[0]);
        });
    }
  };

  useEffect(() => {
    if (location.pathname) {
      const elements = location.pathname.split('/');
      const last = elements[elements.length - 1];
      if (isNaN(Number(last)) && last !== 'new') {
        setActiveReport(null);
      } else if (!isNaN(Number(last))) {
        const found = reports.find((report) => report.id == last);
        if (found) {
          getReport(found.id);
        }
      }
    }
  }, [location.pathname, reports]);

  useEffect(() => {
    if (activeReport) {
      setTitle(activeReport.name);
      // Update calculationMethodSelectValue when activeReport changes
      setCalculationMethodSelectValue(activeReport.calculationMethod ? activeReport.calculationMethod : 'null');
      if (location.pathname) {
        const elements = location.pathname.split('/');
        const last = elements[elements.length - 1];
        if (isNaN(Number(last))) {
          history.push(`/app/settings/general/custom-reports/${activeReport.id}`);
        }
      }
    }
  }, [activeReport]);

  useEffect(() => {
    let mounted = true;
    const cancelTokenSource = axios.CancelToken.source();

    if (mounted) {
      setLoading(true);
      axios
        .get(`${process.env.REACT_APP_API_URL}/v3/timesheet-reports/template`, {
          params: {
            departmentId: activeDepartmentId,
          },
          cancelToken: cancelTokenSource.token,
        })
        .then(({ data }) => {
          setReports(data.templates);
          const path = window.location.pathname;
          const options = path.split('/');
          const id = options[options.length - 1];

          if (!activeReport && id) {
            setActiveReport(data.templates.find((template: any) => template.id == id));
          }
          setLoading(false);
        })
        .catch((err) => {
          setLoading(false);
          handleError(err);
        });

      axios
        .get(`${process.env.REACT_APP_API_URL}/v3/timesheet-reports/template/fields`, {
          params: {
            departmentId: activeDepartmentId,
          },
          cancelToken: cancelTokenSource.token,
        })
        .then(({ data }) => {
          setFields(data);
          setLoading(false);
        })
        .catch((err) => {
          setLoading(false);
          handleError(err);
        });
    }

    return () => {
      cancelTokenSource.cancel();
    };
  }, []);

  const onCreate = () => {
    setDrawerVisible(true);
  };

  const patchReportMeta = (changes: Partial<IReportTemplate>) => {
    if (!activeReport) return;
    const payload: any = { ...activeReport, ...changes };
    delete payload.columns;
    axios
      .patch(
        `${process.env.REACT_APP_API_URL}/v3/timesheet-reports/template/${activeReport.id}`,
        payload,
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then(({ data }) => {
        setActiveReport(data);
        if (data.columns) {
          setReportColumns(data.columns);
        }
      })
      .catch((err) => {
        handleError(err);
      });
  };

  const onEditTitle = () => {
    setTitleEditable(true);
  };

  const onSaveTitle = () => {
    if (activeReport) {
      setTitleEditable(false);
      patchReportMeta({ name: title });
    }
  };

  const onDuplicate = (report: IReportTemplate) => {
    Modal.confirm({
      title: t('GLOBAL.CONFIRM'),
      icon: null,
      content: t('REPORT_TEMPLATES.DUPLICATE_MODAL_CONTENT'),
      cancelText: t('GLOBAL.CANCEL'),
      okText: t('GLOBAL.DUPLICATE'),
      onOk: () => {
        setDuplicateLoading(true);
        axios
          .post(
            `${process.env.REACT_APP_API_URL}/v3/timesheet-reports/template/${report.id}/duplicate`,
            {},
            {
              params: {
                departmentId: activeDepartmentId,
              },
            },
          )
          .then(({ data }) => {
            setActiveReport(data);
            setReports([...reports, data]);
          })
          .catch((err) => {
            handleError(err);
          });
      },
      onCancel: () => {},
    });
  };

  const onDeleteReport = (report: IReportTemplate) => {
    axios
      .delete(`${process.env.REACT_APP_API_URL}/v3/timesheet-reports/template/${report.id}`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .then(({ data }) => {
        setReports(reports.filter((rep) => rep.id !== report.id));
        setActiveReport(null);
        setReportColumns([]);
        message.success(t('REPORT_TEMPLATES.DELETED'));
      })
      .catch((err) => {
        handleError(err);
      });
  };

  const onChangeTitle = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTitle(e.target.value);
  };

  const onChangeActive = (checked: boolean) => {
    patchReportMeta({ active: checked });
  };

  const onChangeCosts = (checked: boolean) => {
    patchReportMeta({ includeCosts: checked });
  };

  const onChangeTasks = (checked: boolean) => {
    patchReportMeta({ includeTasks: checked });
  };

  const onChangeLeaves = (checked: boolean) => {
    patchReportMeta({ includeLeaves: checked });
  };

  const onChangeMethod = (value: SelectValue) => {
    if (activeReport) {
      const calculationMethod = value !== 'null' ? value : null;
      setCalculationMethodSelectValue(value as string); // update select value state
      axios
        .patch(
          `${process.env.REACT_APP_API_URL}/v3/timesheet-reports/template/${activeReport.id}`,
          {
            ...activeReport,
            columns: reportColumns,
            calculationMethod,
          },
          {
            params: {
              departmentId: activeDepartmentId,
            },
          },
        )
        .then(({ data }) => {
          const name =
            calculationMethod == 'shift'
              ? t('GLOBAL.PLANNED_HOURS')
              : calculationMethod == 'clocking'
              ? t('GLOBAL.CLOCKING_HOURS')
              : t('GLOBAL.DEFAULT');
          setActiveReport(data);
          message.success(t('REPORT_TEMPLATES.CALCULATION_METHOD_CHANGED', { calculationMethod: name }));
        })
        .catch((err) => {
          console.log(err);
          message.error(Object.values(err.response.data.errors).flat(1)[0]);
        });
    }
  };

  const onBack = () => {
    setActiveReport(null);
    history.push(`/app/settings/general/custom-reports`);
  };

  const { columns } = useCustomReportsTable(
    className,
    (record) => setActiveReport(record),
    onDuplicate,
    onDeleteReport,
  );

  return (
    <div className={className}>
      <h2>
        {activeReport
          ? activeReport.id
            ? t('REPORT_TEMPLATES.EDIT', { name: activeReport.name })
            : t('REPORT_TEMPLATES.CREATE')
          : t('SETTINGS.GENERAL.REPORT_TEMPLATES.TITLE')}
      </h2>
      {activeReport && (
        <Breadcrumb separator=">">
          <Breadcrumb.Item onClick={onBack}>{t('REPORT_TEMPLATES.TITLE')}</Breadcrumb.Item>
          <Breadcrumb.Item>{activeReport.id ? activeReport.name : t('REPORT_TEMPLATES.CREATE')}</Breadcrumb.Item>
        </Breadcrumb>
      )}
      {activeReport && (
        <div style={{ margin: '25px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            {titleEditable ? <Input value={title} onChange={onChangeTitle} /> : <h2>{activeReport.name}</h2>}
            {titleEditable ? (
              <Button htmlType="button" type="link" onClick={onSaveTitle}>
                <i className="icon-ok" />
              </Button>
            ) : (
              <Button htmlType="button" type="link" onClick={onEditTitle}>
                <i className="icon-edit" />
              </Button>
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
            <div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
                <span>{t('GLOBAL.ACTIVE')}</span>
                <Switch checked={activeReport.active} onChange={onChangeActive} />
              </div>
            </div>
            {activeDepartment?.params?.enable_clocking_costs && (
              <div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>{t('REPORT_TEMPLATES.INCLUDE_COSTS')}</span>
                  <Switch checked={activeReport.includeCosts} onChange={onChangeCosts} />
                </div>
              </div>
            )}
            {hasFeature(features, FeatureSlug.TASKS) && tasks && tasks.length > 0 && (
              <div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>{t('REPORT_TEMPLATES.INCLUDE_TASKS')}</span>
                  <Switch checked={activeReport.includeTasks} onChange={onChangeTasks} />
                </div>
              </div>
            )}
            <div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
                <span>{t('REPORT_TEMPLATES.INCLUDE_LEAVES')}</span>
                <Switch checked={activeReport.includeLeaves} onChange={onChangeLeaves} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 15, alignItems: 'center' }}>
              <span>{t('REPORT_TEMPLATES.CALCULATION_METHOD')}</span>
              <Select value={calculationMethodSelectValue} style={{ width: 150 }} onChange={onChangeMethod}>
                <Select.Option value="null">{t('GLOBAL.DEFAULT')}</Select.Option>
                <Select.Option value="shift">{t('GLOBAL.PLANNED_HOURS')}</Select.Option>
                <Select.Option value="clocking">{t('GLOBAL.CLOCKING_HOURS')}</Select.Option>
              </Select>
            </div>
          </div>
        </div>
      )}
      <div style={{ backgroundColor: 'white', padding: 25, borderRadius: 10, marginTop: 25 }}>
        {!activeReport ? (
          <TableView>
            <Header onCreate={onCreate} />
            <Table
              loading={loading}
              className={className}
              dataSource={reports}
              columns={columns}
              rowKey="id"
              pagination={false}
            />
          </TableView>
        ) : (
          <TableView>
            <ReportTable
              reports={reports}
              setReports={setReports}
              fields={fields}
              activeReport={activeReport}
              setActiveReport={setActiveReport}
              reportColumns={reportColumns}
              setReportColumns={setReportColumns}
            />
          </TableView>
        )}
        <DrawerTimesheetReport
          visible={drawerVisible}
          onClose={() => setDrawerVisible(false)}
          reports={reports}
          setReports={setReports}
          setActiveReport={setActiveReport}
          reportColumns={reportColumns}
          setReportColumns={setReportColumns}
        />
      </div>
    </div>
  );
};

export default styled(ManageCustomReports)`
  .ant-breadcrumb-link {
    cursor: pointer;
  }
`;
