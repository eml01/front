import React, { useState } from 'react';
import { Dropdown, Menu, message, Popconfirm } from 'antd';
import { MoreOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { DriveFolder } from '../types';
import { useDeleteFolder } from '../hooks';
import { handleError } from '@/utils';
import EditFolderModal from './EditFolderModal';

interface FolderActionsProps {
  folder: DriveFolder;
  onUpdate?: (folder: DriveFolder) => void;
}

const FolderActions: React.FC<FolderActionsProps> = ({ folder, onUpdate }) => {
  const { t } = useTranslation();
  const [editModalVisible, setEditModalVisible] = useState(false);

  const { deleteFolder, isLoading: isDeleting } = useDeleteFolder(
    () => {
      message.success(t('users.drive.folders.delete-success'));
    },
    (error) => handleError(error),
  );

  const handleEdit = () => {
    setEditModalVisible(true);
  };

  const handleDelete = () => {
    deleteFolder(folder.id);
  };

  const handleEditSuccess = (updatedFolder: DriveFolder) => {
    onUpdate?.(updatedFolder);
  };

  const menu = (
    <Menu>
      <Menu.Item key="edit" onClick={handleEdit}>
        {t('users.drive.folders.edit-button')}
      </Menu.Item>
      <Menu.Item
        key="delete"
        danger
      >
        <Popconfirm
          title={t('users.drive.folders.delete-confirm-title')}
          okText={t('GLOBAL.YES')}
          cancelText={t('GLOBAL.NO')}
          onConfirm={handleDelete}
          okButtonProps={{ loading: isDeleting }}
        >
          <span>{t('users.drive.folders.delete-button')}</span>
        </Popconfirm>
      </Menu.Item>
    </Menu>
  );

  return (
    <>
      <Dropdown overlay={menu} trigger={['click']} placement="bottomRight">
        <MoreOutlined style={{ fontSize: 18, cursor: 'pointer', padding: 4 }} onClick={(e) => e.stopPropagation()} />
      </Dropdown>
      <EditFolderModal
        visible={editModalVisible}
        onClose={() => setEditModalVisible(false)}
        folder={folder}
        onSuccess={handleEditSuccess}
      />
    </>
  );
};

export default FolderActions;
