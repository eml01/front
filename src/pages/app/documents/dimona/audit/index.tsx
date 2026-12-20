import ContainerView from '@/layouts/ContainerView';
import TableView from '@/layouts/TableView';
import colors from '@/styles/colors';
import { Empty, Form, message, Modal, Table } from 'antd';
import Axios from 'axios';
import { isEmpty, pick } from 'lodash';
import moment from 'moment';
import 'moment-timezone';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import Header from './components/Header';
import { describeRefusedShifts, RefusedShift } from './refused';
import { useVerificationTable } from '../statement/hooks';
import { useAppState } from '@/hooks/use-app-state';

export interface IDimona {
  shyftId: string;
  user: {
    recordId: string;
    displayName: string;
    status: string;
  };
  status?: string;
  workerType?: string;
  start: number;
  end: number;
  hours: number;
  process?: boolean;
  placeOfWork?: string | null;
}

interface Props {
  className?: string;
}

const DimonaAuditPage: React.FC<Props> = ({ className }) => {
  const { activeDepartmentId } = useAppState();
  const history = useHistory();
  const [loadingDimona, setLoadingDimona] = useState<boolean>(false);
  const [refreshCounter, setRefreshCounter] = useState<number>(moment().unix());
  const [dimona, setDimona] = useState<IDimona[]>([]);
  const [stats, setStats] = useState<{ futureShifts: number; dimonasCreated: number }>({
    futureShifts: 0,
    dimonasCreated: 0,
  });
  const [filteringDimona, setFilteringDimona] = useState<boolean>(false);
  const [filteredDimona, setFilteredDimona] = useState<IDimona[]>([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState<string[]>([]);
  const { t, i18n } = useTranslation(undefined, { useSuspense: false });
  const [filterSearch, setFilterSearch] = useState<string>('');
  const [form] = Form.useForm();
  const refDimona = useRef<IDimona[]>(dimona);
  refDimona.current = dimona;
  const { columns } = useVerificationTable();

  useEffect(() => {
    const momentLocale = moment.locale();
    if (i18n.language !== momentLocale) {
      moment.tz.setDefault('Atlantic/Reykjavik');
      moment.updateLocale(i18n.language, {
        week: {
          dow: 1,
        },
      });
    }
  }, [i18n.language]);

  useEffect(() => {
    if (!location?.pathname) {
      return;
    }
    let mounted = true;
    const cancelTokenSource = Axios.CancelToken.source();
    setLoadingDimona(true);
    setDimona([]);
    Axios.get(`${process.env.REACT_APP_API_URL}/v3/operations/dimona-control`, {
      cancelToken: cancelTokenSource.token,
      params: {
        departmentId: activeDepartmentId,
      },
    })
      .then(({ data }) => {
        if (mounted) {
          setDimona(data?.items ?? []);
          setStats(data?.stats ?? { futureShifts: 0, dimonasCreated: 0 });
          setLoadingDimona(false);
        }
      })
      .catch((error) => {
        if (Axios.isCancel(error)) {
          console.error(error);
        }
        if (mounted) {
          setLoadingDimona(false);
        }
      });
    return () => {
      mounted = false;
      cancelTokenSource.cancel();
    };
  }, [location?.pathname, refreshCounter]);

  useEffect(() => {
    setFilteringDimona(true);
    if (dimona) {
      const filteredDimona = dimona.filter((dimo) => {
        let showDimona = true;
        if (filterSearch) {
          const { user: { displayName = '' } = {} } = dimo;
          showDimona = [displayName].some((key) => {
            return key.toLowerCase().includes(filterSearch.toLowerCase());
          });
        }
        return showDimona;
      });
      setFilteredDimona(filteredDimona);
    } else {
      setFilteredDimona([]);
    }
    setTimeout(() => {
      setFilteringDimona(false);
    }, 0);
  }, [dimona, filterSearch]);

  useEffect(() => {
    resetSelectedRows();
  }, [filteredDimona]);

  const resetSelectedRows = () => {
    form.resetFields();
    const defaultValues: { [index: string]: any } = {};
    for (let index = 0; index < filteredDimona.length; index++) {
      const { shyftId, workerType } = filteredDimona[index];
      defaultValues[shyftId] = workerType;
    }
    form.setFieldsValue(defaultValues);
    setSelectedRowKeys([]);
  };

  const rowSelection = {
    onChange: (selectedRowKeys: React.Key[], selectedRows: IDimona[]) => {
      setSelectedRowKeys(selectedRows.map((x) => x.shyftId));
    },
    getCheckboxProps: (record: IDimona) => ({
      disabled: !!record.process,
    }),
  };

  const onWantToSend = () => {
    const body = pick(form.getFieldsValue(), selectedRowKeys);
    const fields = form.getFieldsError();
    const errors = fields.filter((x) => x.errors?.length);
    form.setFields(errors.map((x) => ({ ...x, errors: [] })));

    if (isEmpty(body)) {
      return;
    }

    let error = null;
    for (const property in body) {
      if (!body[property]) {
        error = property;
        break;
      }
    }

    if (error) {
      form.setFields([
        {
          name: error,
          errors: ['invalid'],
        },
      ]);
      return;
    }

    const modal = Modal.confirm({
      title: t('DIMONA.AUDIT.BTN'),
      icon: null,
      content: (
        <React.Fragment>
          {t('DIMONA.AUDIT.MODAL_CONTENT')}{' '}
          <a
            style={{ color: colors.green, display: 'inline-block' }}
            onClick={(e) => {
              e.preventDefault();
              history.push('/app/documents/dimona');
              modal.destroy();
            }}
          >
            {t('DIMONA.TITLE')}
          </a>
        </React.Fragment>
      ),
      cancelText: t('GLOBAL.CANCEL'),
      okText: t('GLOBAL.SEND'),
      onOk: () => onSend(),
      onCancel: () => {},
    });
  };

  const onSend = () => {
    const body = pick(form.getFieldsValue(), selectedRowKeys);

    return Axios.post(
      `${process.env.REACT_APP_API_URL}/v3/operations/dimona-batch`,
      { dimona: Object.entries(body).map(([k, v]) => ({ shyftId: k, workerType: v })) },
      {
        params: {
          departmentId: activeDepartmentId,
        },
      },
    )
      .then(({ data }) => {
        const refused: RefusedShift[] = data?.refused ?? [];
        if (refused.length) {
          Modal.warning({
            title: t('DIMONA.AUDIT.REFUSED_TITLE'),
            content: (
              <ul>
                {describeRefusedShifts(refused, refDimona.current).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            ),
          });
        }
        setRefreshCounter(moment().unix());
      })
      .catch((error) => {
        console.log(error);
      });
  };

  return (
    <ContainerView>
      <TableView className={className}>
        <Header setFilterSearch={setFilterSearch} onWantToSend={onWantToSend} />
        <Form form={form} scrollToFirstError={true}>
          <Table
            rowSelection={{
              type: 'checkbox',
              selectedRowKeys,
              ...rowSelection,
            }}
            dataSource={filteredDimona}
            columns={columns}
            loading={loadingDimona || filteringDimona}
            rowClassName={(record: IDimona) => (record.process ? 'processing' : '')}
            rowKey="shyftId"
            pagination={{ position: ['bottomCenter', 'bottomCenter'] }}
            onChange={() => resetSelectedRows()}
            locale={{
              emptyText:
                dimona.length === 0 ? (
                  <div className="dimona-all-good">
                    <div>{t('DIMONA.AUDIT.ALL_GOOD', { shifts: stats.futureShifts })}</div>
                    <div>{t('DIMONA.AUDIT.ALL_GOOD_SUB', { dimonas: stats.dimonasCreated })}</div>
                  </div>
                ) : (
                  <Empty description={t('DIMONA.AUDIT.NO_DATA')} />
                ),
            }}
          />
        </Form>
      </TableView>
    </ContainerView>
  );
};

export default styled(DimonaAuditPage)`
  .ant-empty-image {
    display: none;
  }
  .dimona-all-good {
    margin: 40px 0;
    color: ${colors.green};
    font-size: 20px;
    font-weight: bold;
    line-height: 1.8;
  }
  .ant-form-item-has-success {
    margin-bottom: 0;
  }
  .ant-table-row {
    &.processing {
      background-color: ${colors.greenExtraLight};
      .ant-table-selection-column .ant-checkbox-wrapper {
        display: none;
      }
    }
    
    .ant-form-item {
      margin: 0;
    }
  }
`;
