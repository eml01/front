import { Button, message, Table } from 'antd';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IReportTemplate, IReportTemplateColumn, IReportTemplateField } from '@/types/report-template.model';
import DrawerReportColumn from '@/pages/app/components/drawers/ReportColumn';
import { arrayMove, SortableContainer, SortableElement } from 'react-sortable-hoc';
import axios from 'axios';
import { useAppState } from '@/hooks/use-app-state';
import { useCustomReportTemplateTable } from '../hooks';

interface Props {
  reports: IReportTemplate[];
  fields: IReportTemplateField[];
  activeReport: IReportTemplate;
  reportColumns: IReportTemplateColumn[];
  setReportColumns: React.Dispatch<React.SetStateAction<IReportTemplateColumn[]>>;
  setReports: React.Dispatch<React.SetStateAction<IReportTemplate[]>>;
  setActiveReport: React.Dispatch<React.SetStateAction<IReportTemplate | null>>;
}

const SortableElementItem = SortableElement((props: any) => <tr {...props} />);
const SortableContainerItem = SortableContainer((props: any) => <tbody {...props} />);

const ReportTable: React.FC<Props> = ({
  reports,
  fields,
  activeReport,
  reportColumns,
  setReportColumns,
  setReports,
  setActiveReport,
}) => {
  const { activeDepartmentId } = useAppState();
  const { t } = useTranslation();
  const [activeColumn, setActiveColumn] = useState<IReportTemplateColumn | null>(null);

  const onDeleteColumn = (column: IReportTemplateColumn) => {
    if (activeReport.columns.length == 1) {
      axios
        .delete(`${process.env.REACT_APP_API_URL}/v3/timesheet-reports/template/${activeReport.id}`, {
          params: {
            departmentId: activeDepartmentId,
          },
        })
        .then((data: any) => {
          setReports(reports.filter((report) => report.id !== activeReport.id));
          if (data.columns) {
            setReportColumns(data.columns);
          }
          setActiveReport(null);
          message.success(t('REPORT_TEMPLATES.DELETED'));
        })
        .catch((err) => {
          message.error(Object.values(err.response.data.errors).flat(1)[0]);
        });
    } else {
      axios
        .patch(
          `${process.env.REACT_APP_API_URL}/v3/timesheet-reports/template/${activeReport.id}`,
          {
            ...activeReport,
            name: activeReport.name,
            columns: activeReport.columns.filter((col) => col.position !== column.position),
          },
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
          message.success(t('REPORT_TEMPLATES.COLUMN_DELETED'));
        })
        .catch((err) => {
          message.error(Object.values(err.response.data.errors).flat(1)[0]);
        });
    }
  };

  const onAddColumn = () => {
    setActiveColumn({} as any);
  };

  const onSortEnd = ({ oldIndex, newIndex }: any) => {
    const newColumns: IReportTemplateColumn[] = arrayMove(reportColumns, oldIndex, newIndex);
    axios
      .patch(
        `${process.env.REACT_APP_API_URL}/v3/timesheet-reports/template/${activeReport.id}`,
        {
          ...activeReport,
          name: activeReport.name,
          columns: newColumns.map((col, i) => {
            return { ...col, position: i + 1 };
          }),
        },
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then(({ data }) => {
        setReportColumns(newColumns);
        message.success(t('REPORT_TEMPLATES.COLUMNS_REORDERED'));
      })
      .catch((err) => {
        console.log(err);
        message.error(Object.values(err.response.data.errors).flat(1)[0]);
      });
  };

  const DraggableContainer = (props: any) => (
    <SortableContainerItem useDragHandle helperClass="row-dragging" onSortEnd={onSortEnd} {...props} />
  );

  const DraggableBodyRow = ({ className, style, ...restProps }: any) => {
    const index = reportColumns.findIndex((x) => x.position === restProps['data-row-key']);
    return <SortableElementItem index={index} {...restProps} />;
  };

  const { columns } = useCustomReportTemplateTable(fields, (column) => setActiveColumn(column), onDeleteColumn);

  return (
    <React.Fragment>
      <Button htmlType="button" onClick={onAddColumn} block style={{ marginBottom: 25 }} size="large" type="dashed">
        {t('REPORT_TEMPLATES.ADD_COLUMN')}
      </Button>
      <Table
        columns={columns}
        dataSource={reportColumns}
        pagination={false}
        rowKey="position"
        components={{
          body: {
            wrapper: DraggableContainer,
            row: DraggableBodyRow,
          },
        }}
      />
      <DrawerReportColumn
        visible={!!activeColumn}
        fields={fields}
        column={activeColumn}
        onSave={() => {}}
        onClose={() => setActiveColumn(null)}
        activeReport={activeReport}
        setActiveReport={setActiveReport}
        setReportColumns={setReportColumns}
        setReports={setReports}
        reports={reports}
      />
    </React.Fragment>
  );
};

export default ReportTable;
