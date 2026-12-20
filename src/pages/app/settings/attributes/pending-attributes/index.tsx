import TableView from '@/layouts/TableView';
import { BackTop, Table } from 'antd';
import Axios from 'axios';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Header from './components/Header';
import { usePendingAttributes } from './hooks';
import { useAppState } from '@/hooks/use-app-state';

export interface IPendingResource {
  resourceName: string;
  resourceId: string;
  attributeName: string;
  attributeId: string;
  date: number;
}

const PendingAttributes: React.FC = () => {
  const { activeDepartmentId } = useAppState()
  const [resources, setResources] = useState<IPendingResource[]>([]);
  const [filteredResources, setFilteredResources] = useState<IPendingResource[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const { i18n } = useTranslation(undefined, { useSuspense: false });
  const { columns } = usePendingAttributes();

  useEffect(() => {
    moment.tz.setDefault('Atlantic/Reykjavik');
    moment.updateLocale(i18n.language, {
      week: {
        dow: 1,
      },
    });
  }, [i18n.language]);

  useEffect(() => {
    if (!location?.pathname) {
      return;
    }
    let mounted = true;
    setIsLoading(true);
    const cancelTokenSource = Axios.CancelToken.source();
    Axios.get(`${process.env.REACT_APP_API_URL}/v3/pending-resources`, {
      params: {
        departmentId: activeDepartmentId,
      },
      cancelToken: cancelTokenSource.token,
    })
      .then((response) => {
        if (mounted) {
          const resources = response.data;
          setResources(resources);
          setFilteredResources(resources);
          setIsLoading(false);
        }
      })
      .catch((error) => {
        if (mounted) {
          setIsLoading(false);
        }
        console.error(error);
      });

    return () => {
      mounted = false;
      cancelTokenSource.cancel();
    };
  }, [location]);

  const onSearchChange = (e: React.ChangeEvent) => {
    const value = (e.target as HTMLInputElement).value;
    if (resources) {
      const filteredUsers = resources.filter((resource) => {
        return resource?.attributeName?.toLowerCase().includes(value.toLowerCase());
      });
      setFilteredResources(filteredUsers);
    } else {
      setFilteredResources([]);
    }
  };

  return (
    <TableView>
      <BackTop visibilityHeight={20}>
        <i className="icon-up-big"></i>
      </BackTop>
      <Header onSearchChange={onSearchChange} disabled={isLoading} />
      <Table
        loading={isLoading}
        dataSource={filteredResources}
        columns={columns}
        rowKey="attributeId"
        pagination={false}
      />
    </TableView>
  );
};

export default PendingAttributes;
