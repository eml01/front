import TableView from '@/layouts/TableView';
import DrawerResource from '@/pages/app/components/drawers/Resource';
import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { IAttribut } from '@/types/attribut.model';
import { IResource } from '@/types/resource.model';
import { handleError } from '@/utils';
import { message, Table } from 'antd';
import axios from 'axios';
import React, { useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useParams } from 'react-router-dom';
import { arrayMove, SortableContainer, SortableElement } from 'react-sortable-hoc';
import AppTeamResourcesPage from '../../../team/resources';
import AppTeamAttributPage from '../../../team/resources/attribute';
import Header from './components/Header';
import ModalDeleteResourceConfirmation from './components/ModalDeleteResourceConfirmation';
import { useAttributesListTable } from './hooks';
import { useAppState } from '@/hooks/use-app-state';

const SortableElementItem = SortableElement((props: any) => <tr {...props} />);
const SortableContainerItem = SortableContainer((props: any) => <tbody {...props} />);

interface Props {
  className?: string;
}

const ManageResources: React.FC<Props> = ({ className }) => {
  const { dispatch } = useContext(AppContext);
  const { loadingResources, resources: _resources, activeDepartmentId } = useAppState();
  const { id, attributeId } = useParams() as any;
  const [resources, setResources] = useState<IResource[]>([]);
  const resourcesRef = useRef(resources);
  resourcesRef.current = resources;
  const { t } = useTranslation(undefined, { useSuspense: false });
  const [filteredResources, setFilteredResources] = useState<IResource[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [activeResource, setActiveResource] = useState<IResource | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [pendingAttribute, setPendingAttribute] = useState<IAttribut | null>(null);
  const [deleteModalVisible, setDeleteModalVisible] = useState<boolean>(false);
  const [deleteResourceId, setDeleteResourceId] = useState<string | null>(null);
  const history = useHistory();
  const pending = history.location.search.includes('pending=true');

  const resource = id ? resources.find((resource) => resource.id == id) : null;
  const attribute = attributeId
    ? resources.flatMap((resource) => resource.attributes).find((attribute) => attribute?.id == attributeId)
    : null;

  useEffect(() => {
    if (!attributeId) {
      setPendingAttribute(null);
    } else {
      getAttribute();
    }
  }, [attributeId]);

  useEffect(() => {
    if (!pending) return;
    getAttribute();
  }, [pending]);

  const getAttribute = () => {
    if (!id || !attributeId) return;
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/resources/${id}/${attributeId}`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .then(({ data }) => {
        setPendingAttribute(data.resource.attributes[0]);
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {});
  };

  useEffect(() => {
    setResources(_resources);
  }, [_resources]);

  useEffect(() => {
    setFilteredResources([]);
    if (resources && resources?.length) {
      const filteredResources = resources.filter((resource: any) => {
        return Object.keys(resource).some((key) => {
          if (typeof resource[key] === 'string') {
            return resource[key].toLowerCase().includes(searchTerm.toLowerCase());
          } else {
            return false;
          }
        });
      });
      setFilteredResources(filteredResources);
    }
  }, [resources, searchTerm]);

  const onWantToDelete = (resourceId: string) => {
    setDeleteResourceId(resourceId);
    setDeleteModalVisible(true);
  };

  const onDeleteSuccess = (resourceId: string) => {
    const resourcesCopy = [...resourcesRef.current];
    const index = resourcesCopy.findIndex((resource) => resource.id === resourceId);

    if (~index) {
      const resourcesResult = [...resourcesCopy];
      resourcesResult.splice(index, 1);
      dispatch({
        type: 'SET_RESOURCES',
        payload: resourcesResult,
      });
    }
  };

  const onDeleteError = (resourceId: string) => {
    const resourcesCopy = [...resourcesRef.current];
    dispatch({
      type: 'SET_RESOURCES',
      payload: resourcesCopy,
    });
  };

  const onSearchChange = (e: React.ChangeEvent) => {
    const value = (e.target as HTMLInputElement).value;
    setSearchTerm(value);
  };

  const onSave = (result: IResource[]) => {
    dispatch({
      type: 'SET_RESOURCES',
      payload: result,
    });
  };

  const onSortEnd = ({ oldIndex, newIndex }: any) => {
    const oldResources = [...resources];
    if (resources && oldIndex !== newIndex) {
      setIsLoading(true);
      const newResources: IResource[] = arrayMove(oldResources, oldIndex, newIndex);
      setResources(newResources);
      axios
        .patch(
          `${process.env.REACT_APP_API_URL}/v3/resources`,
          {
            resources: newResources.map((x) => x.id),
          },
          {
            params: {
              departmentId: activeDepartmentId,
            },
          },
        )
        .then((response) => {
          setResources(response.data?.resources);
          setIsLoading(false);
        })
        .catch((error) => {
          console.log(error);
          setResources(oldResources);
          setIsLoading(false);
        });
    }
  };

  const DraggableBodyRow = ({ className, style, ...restProps }: any) => {
    const index = resources.findIndex((x) => x.id === restProps['data-row-key']);
    return <SortableElementItem index={index} {...restProps} />;
  };
  const DraggableContainer = (props: any) => (
    <SortableContainerItem useDragHandle helperClass="row-dragging" onSortEnd={onSortEnd} {...props} />
  );

  const onRow = (resource: IResource) => {
    return {
      onClick: () => {
        history.push(`/app/settings/attributes/manage/${resource.id}`);
      },
    };
  };

  const onBack = () => {
    history.goBack();
  };

  const { columns } = useAttributesListTable(onWantToDelete, (resource) => setActiveResource(resource));

  return (
    <React.Fragment>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 15 }}>
        {(attribute || pendingAttribute || resource) && (
          <i className="icon-angle-left" style={{ fontSize: 16, cursor: 'pointer' }} onClick={onBack} />
        )}
        <h2 style={{ marginBottom: 0, marginLeft: resource ? -10 : 0 }}>
          {pendingAttribute
            ? pendingAttribute.name
            : attribute
            ? attribute.name
            : resource
            ? resource.name
            : t('GLOBAL.ATTRIBUTES')}
        </h2>
      </div>
      {!resource && (
        <span style={{ color: colors.grey }}>{t('SETTINGS.ATTRIBUTES.MANAGE_ATTRIBUTES.DESCRIPTION')}</span>
      )}
      <div style={{ backgroundColor: 'white', padding: 25, borderRadius: 10, marginTop: 25 }}>
        {!resource ? (
          <TableView>
            <Header disabled={false} onSearchChange={onSearchChange} onCreate={() => setActiveResource({})} />
            <Table
              className={`${className} row-clickable`}
              loading={loadingResources || isLoading}
              dataSource={filteredResources}
              columns={columns}
              rowKey="id"
              pagination={false}
              onRow={onRow}
              components={{
                body: {
                  wrapper: DraggableContainer,
                  row: DraggableBodyRow,
                },
              }}
            />
          </TableView>
        ) : attribute || pendingAttribute ? (
          <AppTeamAttributPage />
        ) : (
          <AppTeamResourcesPage />
        )}

        <DrawerResource
          departmentId={activeDepartmentId}
          resource={activeResource}
          visible={!!activeResource}
          onClose={() => setActiveResource(null)}
          onSave={onSave}
        />
        {deleteResourceId && (
          <ModalDeleteResourceConfirmation
            visible={deleteModalVisible}
            onClose={() => {
              setDeleteModalVisible(false);
              setDeleteResourceId(null);
            }}
            resourceId={deleteResourceId}
            departmentId={activeDepartmentId}
            onDeleteSuccess={onDeleteSuccess}
            onDeleteError={onDeleteError}
          />
        )}
      </div>
    </React.Fragment>
  );
};

export default ManageResources;
