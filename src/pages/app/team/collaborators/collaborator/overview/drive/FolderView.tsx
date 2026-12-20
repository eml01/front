import AuthContext from '@/context';
import { useAppState } from '@/hooks/use-app-state';
import PayslipImportDetail from '@/pages/app/payslips/components/payslip-import-detail';
import PayslipsList from '@/pages/app/payslips/components/payslips-list';
import { IDepartment } from '@/types/department.model';
import { IUser } from '@/types/user.model';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Button } from 'antd';
import axios from 'axios';
import React, { useContext, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useParams } from 'react-router-dom';
import styled from 'styled-components';
import FilesList from '../documents/components/FilesList';
import DriveContractsList from './components/DriveContractsList';
import DriveDocumentsList from './components/DriveDocumentsList';
import { FolderType } from './types';
import { useGetFolders } from './hooks';

interface Props {
  className?: string;
  user?: IUser;
  department?: IDepartment;
  folderType: FolderType;
  onBack: () => void;
}

const FolderView: React.FC<Props> = ({ className, user, department, folderType, onBack }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const params = useParams<{ logId?: string }>();
  const { folders: customFolders = [] } = useGetFolders();

  const isCustomFolder = folderType && !['contracts', 'documents', 'secures', 'autres', 'payslips'].includes(folderType);
  const customFolder = useMemo(() => {
    if (isCustomFolder && folderType) {
      return customFolders.find((f) => f.id === folderType);
    }
    return null;
  }, [isCustomFolder, folderType, customFolders]);

  // Fetch all custom-files and filter payslips when folderType is 'payslips' and not on detail page
  const { data: customFilesData } = useQuery({
    queryKey: ['get-custom-files-folder-view', user?.recordId],
    queryFn: async () => {
      if (!user?.recordId) throw new Error('User record ID is required');
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/v3/users/${user.recordId}/custom-files?departmentId=${activeDepartmentId}`,
      );
      return response.data || [];
    },
    enabled: !!user?.recordId && folderType === 'payslips' && !params.logId,
  });

  // Filter payslips from custom-files
  const payslipsCount = useMemo(() => {
    if (!customFilesData) return 0;
    return customFilesData.filter((file: any) => file.type === 'payslip').length;
  }, [customFilesData]);

  const getFolderName = () => {
    if (isCustomFolder && customFolder) {
      return customFolder.name;
    }
    switch (folderType) {
      case 'contracts':
        return t('GLOBAL.CONTRACTS');
      case 'documents':
        return t('GLOBAL.DOCUMENTS');
      case 'secures':
        return t('GLOBAL.SECURED_FOLDER');
      case 'autres':
        return t('GLOBAL.OTHERS_FOLDER');
      case 'payslips':
        return `${t('PAYSLIPS.TITLE')} (${payslipsCount})`;
      default:
        return '';
    }
  };

  const renderContent = () => {
    // If we're on a payslips detail page (with logId)
    if (folderType === 'payslips' && params.logId) {
      return <PayslipImportDetail userRecordId={user?.recordId || undefined} />;
    }

    if (isCustomFolder) {
      return <FilesList user={user} filterSecured={undefined} isAutresFolder={undefined} folderId={customFolder?.id} />;
    }

    switch (folderType) {
      case 'contracts':
        return <DriveContractsList userRecordId={user?.recordId || undefined} />;
      case 'documents':
        return <DriveDocumentsList userRecordId={user?.recordId || undefined} />;
      case 'secures':
        return <FilesList user={user} filterSecured={true} />;
      case 'autres':
        return <FilesList user={user} filterSecured={undefined} isAutresFolder={true} />;
      case 'payslips':
        return <PayslipsList userRecordId={user?.recordId || undefined} />;
      default:
        return null;
    }
  };

  return (
    <div className={className}>
      <div className="folder-header">
        <Button type="text" icon={<ArrowLeftOutlined />} onClick={onBack} className="back-button">
          {getFolderName()}
        </Button>
      </div>
      <div className="folder-content">{renderContent()}</div>
    </div>
  );
};

const FolderViewStyled = styled(FolderView)`
  padding: 20px;
  background: #fff;
  min-height: 100%;

  .folder-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 24px;
    padding-bottom: 16px;
    border-bottom: 1px solid #e0e0e0;

    .back-button {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 4px 12px;
      font-size: 20px;
    }

    .lock-icon-header {
      display: flex;
      align-items: center;
      justify-content: center;
      color: #ea4335;
      font-size: 20px;
    }

    .folder-title {
      margin: 0;
      font-size: 24px;
      font-weight: 500;
      color: #202124;
    }
  }

  .folder-content {
    width: 100%;
  }
`;

export default FolderViewStyled;
