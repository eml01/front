import { useAppState } from '@/hooks/use-app-state';
import ContainerView from '@/layouts/ContainerView';
import AppContext from '@/pages/app/context';
import { IUserRole } from '@/types/user-role.model';
import { IUser } from '@/types/user.model';
import Axios from 'axios';
import React, { useContext, useEffect, useState } from 'react';
import { Redirect, Route, Switch, useHistory, useLocation, useRouteMatch } from 'react-router-dom';
import CollaboratorsList from './List';
import AppTeamCollaboratorPage from './collaborator';
import { useCollaboratorsTable } from './hooks';

export type ExportMode = 'XLS' | 'PDF' | null;

const AppTeamCollaboratorsPage: React.FC = () => {
  const { dispatch: appContextDispatch } = useContext(AppContext);
  const { users, loadingUsers, activeDepartmentId, activeSection } = useAppState();
  const { path, url } = useRouteMatch();
  const [filteredUsers, setFilteredUsers] = useState<IUser[]>([]);
  const [displayedColumns, setDisplayedColumns] = useState<any[]>([]);
  const [columnFilters, setColumnFilters] = useState<
    Map<string, { name: string; value: boolean; resourceType?: string }>
  >(new Map());
  const history = useHistory();

  const [filterSearch, setFilterSearch] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string | null>(null);
  const [filterRole, setFilterRole] = useState<string | null>(null);
  const [exportMode, setExportMode] = useState<ExportMode>(null);
  const location = useLocation();

  const { columns } = useCollaboratorsTable((filters) => setColumnFilters(filters));

  useEffect(() => {
    if (location?.pathname?.endsWith('all') || typeof activeSection !== 'undefined') {
      getUsers();
    }
    // eslint-disable-next-line
  }, [location?.pathname, activeSection]);

  const getUsers = () => {
    appContextDispatch({
      type: 'SET_LOADING_USERS',
      payload: true,
    });
    Axios.get(`${process.env.REACT_APP_API_URL}/v3/users`, {
      params: {
        departmentId: activeDepartmentId,
        sectionId: activeSection,
      },
    })
      .then((response) => {
        const { data } = response;
        appContextDispatch({
          type: 'SET_USERS',
          payload: data.users,
        });
        appContextDispatch({
          type: 'SET_USERS_FIELDS',
          payload: data.fields,
        });
      })
      .catch((error) => {
        console.error(error);
        appContextDispatch({
          type: 'SET_USERS',
          payload: [],
        });
        appContextDispatch({
          type: 'SET_USERS_FIELDS',
          payload: [],
        });
      })
      .finally(() => {
        appContextDispatch({
          type: 'SET_LOADING_USERS',
          payload: false,
        });
      });
  };

  useEffect(() => {
    setDisplayedColumns(
      columns.filter((column) => {
        return columnFilters.get(column.dataIndex)?.value || false;
      }),
    );
    // eslint-disable-next-line
  }, [columnFilters, columns]);

  useEffect(() => {
    if (users) {
      const filteredUsers = users.filter((user: IUser) => {
        let showUser = true;
        if (filterSearch) {
          showUser = Object.keys(user).some((key) => {
            if (typeof (user as any)[key] === 'string') {
              return (user as any)[key].toLowerCase().includes(filterSearch.toLowerCase());
            } else {
              return false;
            }
          });
        }
        if (showUser && filterStatus) {
          showUser = user.category?.id === filterStatus;
        }
        if (showUser && filterRole) {
          showUser = (user.role as IUserRole)?.id === filterRole;
        }
        return showUser;
      });
      setFilteredUsers(filteredUsers as IUser[]);
    } else {
      setFilteredUsers([]);
    }
  }, [users, filterSearch, filterStatus, filterRole]);

  const onRowClick = (user: IUser) => {
    history.push(`/app/team/collaborators/${user.recordId}`);
  };

  const onRow = (user: IUser) => {
    return {
      onClick: () => {
        onRowClick(user);
      },
    };
  };

  return (
    <React.Fragment>
      <Switch>
        <Route exact path={`${path}`} render={() => <Redirect to={`${url}/all`} />} />
        <Route path={`${path}/all`}>
          <ContainerView>
            <CollaboratorsList
              columns={displayedColumns}
              dataSource={filteredUsers}
              columnFilters={columnFilters}
              loading={loadingUsers}
              departmentId={activeDepartmentId}
              filterSearch={filterSearch}
              filterStatus={filterStatus || undefined}
              filterRole={filterRole || undefined}
              onRow={onRow}
              setColumnFilters={setColumnFilters}
              setExportMode={setExportMode}
              setFilterRole={setFilterRole}
              setFilterSearch={setFilterSearch}
              setFilterStatus={setFilterStatus}
              userIds={filteredUsers?.map((user) => user.recordId!) || []}
            />
          </ContainerView>
        </Route>
        <Route path={`${path}/:id`}>
          <AppTeamCollaboratorPage />
        </Route>
      </Switch>
      {/* <ModalExport
        departmentId={activeDepartmentId}
        mode={exportMode}
        userIds={filteredUsers?.map((user) => user.recordId!) || []}
        fields={usersFields}
        onClose={() => setExportMode(null)}
      /> */}
    </React.Fragment>
  );
};

export default AppTeamCollaboratorsPage;
