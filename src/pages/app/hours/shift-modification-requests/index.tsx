import TableView from '@/layouts/TableView';
import AppContext from '@/pages/app/context';
import { IShiftRequest } from '@/types/shift-request.model';
import { BackTop } from 'antd';
import Axios from 'axios';
import React, { useContext, useEffect, useState } from 'react';
import Header from './components/Header';
import ModalProceedShiftRequest from './components/ModalProceedShiftRequest';
import ShiftRequestsTable from './components/ShiftRequestsTable';

const ShiftModificationRequestsPage: React.FC = () => {
  const {
    state: { activeDepartmentId, activeSection },
  } = useContext(AppContext);
  const [shiftRequests, setShiftRequests] = useState<IShiftRequest[]>([]);
  const [shiftRequest, setShiftRequest] = useState<IShiftRequest | null>(null);
  const [filteredShiftRequests, setFilteredShiftRequests] = useState<IShiftRequest[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [shiftRequestActionCounter, setShiftRequestActionCounter] = useState<number>(0);

  useEffect(() => {
    let mounted = true;
    setShiftRequests([]);
    setFilteredShiftRequests([]);
    setIsLoading(true);
    if (activeDepartmentId) {
      const cancelTokenSource = Axios.CancelToken.source();
      Axios.get(`${process.env.REACT_APP_API_URL}/v3/shift-requests`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
        .then((response) => {
          setIsLoading(false);
          if (mounted) {
            const requests = response.data?.requests || [];
            setShiftRequests(requests);
            setFilteredShiftRequests(requests);
          }
        })
        .catch((error) => {
          setIsLoading(false);
          console.error(error);
        });

      return () => {
        mounted = false;
        cancelTokenSource.cancel();
      };
    }
  }, [activeDepartmentId, shiftRequestActionCounter]);

  useEffect(() => {
    if (activeSection) {
      setFilteredShiftRequests(shiftRequests.filter((r) => String(r.shift?.section) == activeSection));
    } else {
      setFilteredShiftRequests(shiftRequests);
    }
  }, [activeSection, shiftRequests]);

  const onSearchChange = (e: React.ChangeEvent) => {
    const value = (e.target as HTMLInputElement).value;
    if (shiftRequests) {
      const filteredShiftRequests = shiftRequests.filter((shiftRequest: IShiftRequest) => {
        return shiftRequest.shift?.user?.displayName?.toLowerCase().includes(value.toLowerCase());
      });
      setFilteredShiftRequests(filteredShiftRequests);
    } else {
      setFilteredShiftRequests([]);
    }
  };

  const onRequestStatusChange = (
    status:
      | 'ALL'
      | 'REQUEST_OPEN'
      | 'REQUEST_APROVED'
      | 'REQUEST_CLOSED'
      | 'REQUEST_TRANSFERRED'
      | 'REQUEST_PENDING',
  ) => {
    switch (status) {
      case 'REQUEST_OPEN':
      case 'REQUEST_APROVED':
      case 'REQUEST_PENDING':
        setFilteredShiftRequests(shiftRequests.filter((r) => r.status === status));
        break;

      case 'REQUEST_CLOSED':
        setFilteredShiftRequests(
          shiftRequests.filter((r) => (r.status === status || r.status == 'REQUEST_REJECTED') && r.transfered === null),
        );
        break;

      case 'REQUEST_TRANSFERRED':
        setFilteredShiftRequests(shiftRequests.filter((r) => r.transfered !== null));
        break;

      default:
        setFilteredShiftRequests(shiftRequests);
    }
  };

  return (
    <TableView>
      <BackTop visibilityHeight={20}>
        <i className="icon-up-big"></i>
      </BackTop>
      <Header onSearchChange={onSearchChange} disabled={isLoading} onRequestStatusChange={onRequestStatusChange} />
      <ShiftRequestsTable
        displayName={true}
        loading={isLoading}
        dataSource={filteredShiftRequests}
        setShiftRequest={setShiftRequest}
      />
      <ModalProceedShiftRequest
        departmentId={activeDepartmentId}
        shiftRequest={shiftRequest}
        onClose={() => setShiftRequest(null)}
        onSave={() => setShiftRequestActionCounter(shiftRequestActionCounter + 1)}
      />
    </TableView>
  );
};

export default ShiftModificationRequestsPage;
