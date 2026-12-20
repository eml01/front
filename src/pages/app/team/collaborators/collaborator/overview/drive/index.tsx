import Icon from '@/components/icon/Icon';
import AuthContext from '@/context';
import { useAppState } from '@/hooks/use-app-state';
import { getContracts } from '@/pages/app/documents/contracts/api';
import { getDocuments } from '@/pages/app/documents/documents/api';
import { IDepartment } from '@/types/department.model';
import { IUser } from '@/types/user.model';
import {
  ClockCircleOutlined,
  CloseOutlined,
  FilePdfOutlined,
  FileTextOutlined,
  FolderOutlined,
  LockOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import { faLock } from '@fortawesome/free-solid-svg-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Modal } from 'antd';
import axios from 'axios';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useLocation } from 'react-router-dom';
import styled from 'styled-components';
import FolderView from './FolderView';
import RecentFilesList from './components/RecentFilesList';
import { useGetFolders } from './hooks';
import { DriveFolder, FolderType } from './types';
import CreateFolderModal from './components/CreateFolderModal';
import FolderActions from './components/FolderActions';
import colors from '@/styles/colors';

interface Props {
  className?: string;
  user?: IUser;
  department?: IDepartment;
  activeSubTab: string;
  setActiveSubTab: React.Dispatch<React.SetStateAction<string>>;
}


const ShyfterDrive: React.FC<Props> = ({ className, user, department, activeSubTab, setActiveSubTab }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const history = useHistory();
  const location = useLocation();
  const { activeDepartmentId } = useAppState();
  const [selectedFolder, setSelectedFolder] = useState<FolderType>(null);
  const [onboardingModalVisible, setOnboardingModalVisible] = useState(false);
  const [createFolderModalVisible, setCreateFolderModalVisible] = useState(false);
  const queryClient = useQueryClient();
  const {
    state: { userDetails },
  } = useContext(AuthContext);

  const { folders: customFolders = [] } = useGetFolders();

  // Fetch contracts count
  const contractsParams = useMemo(
    () => ({
      userRecordId: user?.recordId || undefined,
      per_page: 1,
      page: 1,
    }),
    [user?.recordId],
  );

  const { data: contractsData } = useQuery({
    queryKey: ['get-contracts-count-drive', activeDepartmentId, contractsParams],
    queryFn: () => getContracts(contractsParams),
    enabled: !!activeDepartmentId,
  });

  // Fetch documents count
  const documentsParams = useMemo(
    () => ({
      userRecordId: user?.recordId || undefined,
      per_page: 1,
      page: 1,
    }),
    [user?.recordId],
  );

  const { data: documentsData } = useQuery({
    queryKey: ['get-documents-count-drive', activeDepartmentId, documentsParams],
    queryFn: () => getDocuments(documentsParams),
    enabled: !!activeDepartmentId,
  });

  // Fetch custom files for "Sécurisés" and "Autres" counts
  const { data: customFilesData } = useQuery({
    queryKey: ['get-custom-files-count-drive', user?.recordId],
    queryFn: async () => {
      if (!user?.recordId) throw new Error('User record ID is required');
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/v3/users/${user.recordId}/custom-files?departmentId=${activeDepartmentId}`,
      );
      return response.data;
    },
    enabled: !!user?.recordId,
  });

  // Calculate secured and autres counts
  const securedCount = useMemo(() => {
    if (!customFilesData) return 0;
    return customFilesData.filter(
      (file: any) => file.secured === true || file.is_secure === true || file.secure === true,
    ).length;
  }, [customFilesData]);

  const autresCount = useMemo(() => {
    if (!customFilesData) return 0;
    return customFilesData.filter((file: any) => file.type == null && file.drive_folder_id === null).length;
  }, [customFilesData]);

  // Filter payslips from custom-files
  const payslipsCount = useMemo(() => {
    if (!customFilesData) return 0;
    return customFilesData.filter((file: any) => file.type === 'payslip').length;
  }, [customFilesData]);

  // Calculate contracts count (API contracts + custom files with type=contract)
  const contractsCount = useMemo(() => {
    const apiCount = contractsData?.meta?.total || 0;
    const customFilesCount = customFilesData
      ? customFilesData.filter((file: any) => file.type === 'contract').length
      : 0;
    return apiCount + customFilesCount;
  }, [contractsData?.meta?.total, customFilesData]);

  // Calculate documents count (API documents + custom files with type=document)
  const documentsCount = useMemo(() => {
    const apiCount = documentsData?.meta?.total || 0;
    const customFilesCount = customFilesData
      ? customFilesData.filter((file: any) => file.type === 'document').length
      : 0;
    return apiCount + customFilesCount;
  }, [documentsData?.meta?.total, customFilesData]);

  // Check if user has seen onboarding
  const { data: onboardingData } = useQuery({
    queryKey: ['check-drive-onboarding', activeDepartmentId],
    queryFn: async () => {
      if (!activeDepartmentId) throw new Error('Department ID is required');
      const response = await axios.get(`${process.env.REACT_APP_API_URL}/v3/drive/onboarding/check`, {
        params: { departmentId: activeDepartmentId },
      });
      return response.data;
    },
    enabled: !!activeDepartmentId,
  });

  // Create onboarding mutation
  const createOnboardingMutation = useMutation({
    mutationFn: async () => {
      if (!activeDepartmentId) throw new Error('Department ID is required');
      const response = await axios.post(`${process.env.REACT_APP_API_URL}/v3/drive/onboarding`, {
        departmentId: activeDepartmentId,
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['check-drive-onboarding'] });
      setOnboardingModalVisible(false);
    },
  });

  // Show onboarding modal if user hasn't seen it
  useEffect(() => {
    if (onboardingData?.data?.hasSeenOnboarding === false) {
      setOnboardingModalVisible(true);
    }
  }, [onboardingData]);

  const handleOnboardingClose = () => {
    createOnboardingMutation.mutate();
  };

  const folders = useMemo(() => {
    const standardFolders = [
      {
        key: 'secures' as FolderType,
        name: `Sécurisés (${securedCount})`,
        icon: <Icon icon={['far', 'folder']} color={'#EA4335'} fontSize={48} />,
        showLockIcon: true,
        isCustom: false,
      },
      {
        key: 'payslips' as FolderType,
        name: `${t('PAYSLIPS.TITLE')} (${payslipsCount})`,
        icon: <Icon icon={['far', 'folder']} color={'#9C27B0'} fontSize={48} />,
        showLockIcon: true,
        lockIconColor: '#9C27B0',
        isCustom: false,
      },
      {
        key: 'contracts' as FolderType,
        name: `${t('GLOBAL.CONTRACTS')} (${contractsCount})`,
        icon: <Icon icon={['far', 'folder']} color={'#4285F4'} fontSize={48} />,
        isCustom: false,
      },
      {
        key: 'documents' as FolderType,
        name: `${t('GLOBAL.DOCUMENTS')} (${documentsCount})`,
        icon: <Icon icon={['far', 'folder']} color={'#34A853'} fontSize={48} />,
        isCustom: false,
      },
      {
        key: 'autres' as FolderType,
        name: `Autres (${autresCount})`,
        icon: <Icon icon={['far', 'folder']} color={'#FBBC04'} fontSize={48} />,
        isCustom: false,
      },
    ];

    const customFolderItems = customFolders.map((folder: DriveFolder) => {
      const count = customFilesData?.filter((f: any) => f.drive_folder_id == folder.id)?.length;
      return {
        key: folder.id as FolderType,
        name: `${folder.name} (${count || 0})`,
        icon: <Icon icon={['far', 'folder']} color={folder.color || '#4285F4'} fontSize={48} />,
        isCustom: true,
        folderData: folder,
      };
    });

    return [...standardFolders, ...customFolderItems];
  }, [t, payslipsCount, contractsCount, documentsCount, securedCount, autresCount, customFolders, customFilesData]);

  useEffect(() => {
    const pathParts = location.pathname.split('/');
    const payslipsIndex = pathParts.indexOf('payslips');
    if (payslipsIndex !== -1 && !userDetails?.params?.params?.payslips_access) {
      history.replace(`/app/team/collaborators/${user?.recordId}/drive`);
      return;
    }
    if (payslipsIndex !== -1 && pathParts[payslipsIndex + 1] && !isNaN(Number(pathParts[payslipsIndex + 1]))) {
      setSelectedFolder('payslips');
      setActiveSubTab('PAYSLIPS');
      return;
    }

    // Handle browser back/forward navigation
    const drivePath = `/app/team/collaborators/${user?.recordId}/drive`;
    const currentPath = location.pathname;

    if (currentPath === drivePath) {
      // We're on the main drive page
      setSelectedFolder(null);
      setActiveSubTab('');
    } else if (currentPath.startsWith(`${drivePath}/`)) {
      // We're in a folder
      const folderName = currentPath.replace(`${drivePath}/`, '').split('/')[0];
      const folderMap: { [key: string]: FolderType } = {
        contracts: 'contracts',
        documents: 'documents',
        secures: 'secures',
        autres: 'autres',
        payslips: 'payslips',
      };
      const folder = folderMap[folderName];
      if (folder) {
        if (folder === 'payslips' && !userDetails?.params?.params?.payslips_access) {
          history.replace(`/app/team/collaborators/${user?.recordId}/drive`);
          return;
        }
        setSelectedFolder(folder);
        setActiveSubTab(folder.toUpperCase());
      } else {
        const customFolder = customFolders.find((f: DriveFolder) => f.id === folderName);
        setSelectedFolder(customFolder ? folderName : null);
        setActiveSubTab('');
      }
    } else {
      // Not in drive, use activeSubTab if available
      if (activeSubTab === '' || !activeSubTab) {
        setSelectedFolder(null);
      } else {
        const folderMap: { [key: string]: FolderType } = {
          CONTRACTS: 'contracts',
          DOCUMENTS: 'documents',
          SECURES: 'secures',
          AUTRES: 'autres',
          PAYSLIPS: 'payslips',
        };
        const folder = folderMap[activeSubTab.toUpperCase()];
        if (folder) {
          setSelectedFolder(folder);
        } else {
          setSelectedFolder(null);
        }
      }
    }
  }, [activeSubTab, location.pathname, setActiveSubTab, user?.recordId, customFolders]);

  const handleFolderClick = (folder: FolderType, isCustom: boolean = false) => {
    if (!folder) return;
    if (folder === 'payslips' && !userDetails?.params?.params?.payslips_access) return;
    setSelectedFolder(folder);
    if (isCustom) {
      setActiveSubTab('');
    } else {
      const folderKey = folder.toUpperCase();
      setActiveSubTab(folderKey);
    }
    history.push(`/app/team/collaborators/${user?.recordId}/drive/${folder}`);
  };

  const handleBackClick = () => {
    setSelectedFolder(null);
    setActiveSubTab('');
    history.push(`/app/team/collaborators/${user?.recordId}/drive`);
  };

  if (selectedFolder) {
    return (
      <FolderView
        className={className}
        user={user}
        department={department}
        folderType={selectedFolder}
        onBack={handleBackClick}
      />
    );
  }

  return (
    <div className={className}>
      <h3 className="drive-title">Shyfter Drive</h3>
      <div className="drive-description">
        {t('GLOBAL.SHYFTER_DRIVE_DESCRIPTION')
          .split('\n')
          .map((line, index) => (
            <p key={index} style={{ margin: 0 }}>
              {line}
            </p>
          ))}
      </div>
      <div className="folders-grid">
        {folders.map((folder) => (
          <div key={folder.key} className="folder-card" onClick={() => handleFolderClick(folder.key, folder.isCustom)}>
            <div className="folder-icon">
              {folder.icon}
              {'showLockIcon' in folder && folder.showLockIcon && (
                <div
                  className="lock-icon"
                  style={{ color: ('lockIconColor' in folder ? folder.lockIconColor : undefined) || '#ea4335' }}
                >
                  <Icon icon={faLock} />
                </div>
              )}
              {folder.isCustom && 'folderData' in folder && folder.folderData && (
                <div className="folder-actions-wrapper" onClick={(e) => e.stopPropagation()}>
                  <FolderActions folder={folder.folderData} />
                </div>
              )}
            </div>
            <div className="folder-name">{folder.name}</div>
          </div>
        ))}
        <div className={'folder-card'} onClick={() => setCreateFolderModalVisible(true)}>
          <div className={'folder-icon'}>
            <Icon icon={['fas', 'folder-plus']} color={colors.green} fontSize={48} />
          </div>
          <div className="folder-name create">
            {t('users.drive.folders.create-button')}
          </div>
        </div>
      </div>
      <CreateFolderModal visible={createFolderModalVisible} onClose={() => setCreateFolderModalVisible(false)} />
      <RecentFilesList user={user} />
      <StyledModal
        title={null}
        visible={onboardingModalVisible}
        onCancel={handleOnboardingClose}
        footer={null}
        closable={false}
        maskClosable={false}
        width={750}
      >
        <OnboardingContent>
          <CloseButton onClick={handleOnboardingClose}>
            <CloseOutlined />
          </CloseButton>
          <OnboardingHeader>
            <OnboardingIcon>
              <FolderOutlined />
            </OnboardingIcon>
            <OnboardingTitle>{t('DRIVE.ONBOARDING.TITLE')}</OnboardingTitle>
            <OnboardingDescription>{t('DRIVE.ONBOARDING.DESCRIPTION')}</OnboardingDescription>
          </OnboardingHeader>

          <OnboardingFeatures>
            <FeatureCard>
              <FeatureIcon $color="blue">
                <FileTextOutlined />
              </FeatureIcon>
              <FeatureContent>
                <FeatureTitle>{t('DRIVE.ONBOARDING.FEATURE_1')}</FeatureTitle>
              </FeatureContent>
            </FeatureCard>

            <FeatureCard>
              <FeatureIcon $color="yellow">
                <ClockCircleOutlined />
              </FeatureIcon>
              <FeatureContent>
                <FeatureTitle>{t('DRIVE.ONBOARDING.FEATURE_2')}</FeatureTitle>
              </FeatureContent>
            </FeatureCard>

            <FeatureCard>
              <FeatureIcon $color="red">
                <LockOutlined />
              </FeatureIcon>
              <FeatureContent>
                <FeatureTitle>{t('DRIVE.ONBOARDING.FEATURE_3')}</FeatureTitle>
              </FeatureContent>
            </FeatureCard>

            <FeatureCard>
              <FeatureIcon $color="purple">
                <FilePdfOutlined />
              </FeatureIcon>
              <FeatureContent>
                <FeatureTitle>{t('DRIVE.ONBOARDING.FEATURE_4')}</FeatureTitle>
              </FeatureContent>
            </FeatureCard>
          </OnboardingFeatures>

          <OnboardingFooter>
            <GotItButton type="primary" size="large" onClick={handleOnboardingClose}>
              {t('DRIVE.ONBOARDING.GOT_IT')}
            </GotItButton>
          </OnboardingFooter>
        </OnboardingContent>
      </StyledModal>
    </div>
  );
};

const ShyfterDriveStyled = styled(ShyfterDrive)`
  padding: 20px;
  background: #fff;
  min-height: 100%;

  .drive-title {
    font-size: 24px;
    font-weight: 600;
    color: #202124;
    margin-bottom: 16px;
    max-width: 1200px;
  }

  .drive-description {
    max-width: 1200px;
    margin: 0 32px 21px 0;
    color: darkgray;
    line-height: 1.6;
    font-size: 14px;

    p {
      margin: 0 0 8px 0;

      &:last-child {
        margin-bottom: 0;
      }
    }
  }

  .folders-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
    max-width: 1200px;

    .folders-section-title {
      font-size: 18px;
      font-weight: 600;
      color: #202124;
      margin: 0;
    }

    .create-folder-button {
      display: flex;
      align-items: center;
      gap: 8px;
    }
  }

  .folders-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
    gap: 24px;
    padding: 10px 0;
    max-width: 1200px;

    @media screen and (max-width: 768px) {
      grid-template-columns: repeat(2, 1fr);
      gap: 16px;
    }

    @media screen and (max-width: 480px) {
      grid-template-columns: 1fr;
    }
  }

  .folder-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 32px 24px;
    background: #fff;
    border: 1px solid #e0e0e0;
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.2s ease;
    min-height: 160px;

    &:hover {
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
      transform: translateY(-2px);
      border-color: #d0d0d0;

      .folder-actions-wrapper {
        display: flex !important;
      }
    }

    &:active {
      transform: translateY(0);
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.1);
    }

    .folder-icon {
      margin-bottom: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;

      .lock-icon {
        position: absolute;
        top: -8px;
        right: -8px;
        background: #fff;
        border-radius: 50%;
        padding: 4px;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        color: #ea4335;
        font-size: 14px;
      }

      .folder-actions-wrapper {
        position: absolute;
        top: -8px;
        left: -8px;
        background: #fff;
        border-radius: 50%;
        padding: 4px;
        display: none;
        align-items: center;
        justify-content: center;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        z-index: 10;
      }
    }

    .folder-name {
      font-size: 14px;
      font-weight: 500;
      color: #202124;
      text-align: center;
      word-break: break-word;
      
      &.create {
        color: ${colors.green};
      }
    }
  }

  .onboarding-content {
    padding: 0;

    .onboarding-header {
      text-align: center;
      margin-bottom: 32px;

      .onboarding-icon {
        width: 40px;
        height: 40px;
        margin: 0 auto 24px;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);

        .anticon {
          font-size: 20px;
          color: #fff;
        }
      }

      .onboarding-title {
        font-size: 28px;
        font-weight: 600;
        color: #202124;
        margin: 0 0 12px 0;
      }

      .onboarding-description {
        font-size: 16px;
        color: #5f6368;
        margin: 0;
        line-height: 1.5;
      }
    }

    .onboarding-features {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      grid-template-rows: repeat(2, 1fr);
      gap: 20px;
      margin-bottom: 32px;
      width: 100%;

      @media screen and (max-width: 600px) {
        grid-template-columns: 1fr;
        grid-template-rows: auto;
      }

      .feature-card {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: flex-start;
        text-align: center;
        padding: 28px 20px;
        background: #fff;
        border: 1px solid #e8eaed;
        border-radius: 12px;
        transition: all 0.2s ease;
        min-height: 180px;

        &:hover {
          border-color: #dadce0;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
          transform: translateY(-2px);
        }

        .feature-icon {
          width: 64px;
          height: 64px;
          min-width: 64px;
          min-height: 64px;
          border-radius: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 16px;
          flex-shrink: 0;

          .anticon {
            display: inline-block;
            font-size: 32px;
            line-height: 1;
          }

          &.feature-icon-blue {
            background-color: #e3f2fd !important;

            .anticon {
              color: #4285f4 !important;
            }
          }

          &.feature-icon-yellow {
            background-color: #fff3e0 !important;

            .anticon {
              color: #fbbc04 !important;
            }
          }

          &.feature-icon-red {
            background-color: #ffebee !important;

            .anticon {
              color: #ea4335 !important;
            }
          }

          &.feature-icon-purple {
            background-color: #f3e5f5 !important;

            .anticon {
              color: #9c27b0 !important;
            }
          }
        }

        .feature-content {
          width: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;

          .feature-title {
            font-size: 14px;
            font-weight: 500;
            color: #202124;
            margin: 0;
            line-height: 1.5;
            text-align: center;
          }
        }
      }
    }

    .onboarding-footer {
      text-align: center;
      padding-top: 24px;
      border-top: 1px solid #e8eaed;

      .got-it-button {
        min-width: 140px;
        height: 44px;
        font-size: 16px;
        font-weight: 500;
        border-radius: 8px;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
      }
    }
  }
`;

const StyledModal = styled(Modal)`
  .ant-modal {
    max-height: 90vh;
  }

  .ant-modal-content {
    border-radius: 16px;
    overflow: hidden;
    max-height: 90vh;
    display: flex;
    flex-direction: column;
  }

  .ant-modal-body {
    padding: 32px;
    overflow-y: auto;
    flex: 1;
    max-height: calc(90vh - 110px);

    @media screen and (max-width: 600px) {
      padding: 16px;
      max-height: calc(90vh - 80px);
    }
  }
`;

const OnboardingContent = styled.div`
  padding: 0;
  position: relative;
`;

const CloseButton = styled.button`
  position: absolute;
  top: 0;
  right: 0;
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #5f6368;
  font-size: 18px;
  transition: color 0.2s ease;
  z-index: 10;

  &:hover {
    color: #202124;
  }

  &:focus {
    outline: none;
  }
`;

const OnboardingHeader = styled.div`
  text-align: center;
  margin-bottom: 20px;
`;

const OnboardingIcon = styled.div`
  width: 40px;
  height: 40px;
  margin: 0 auto 12px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.3);

  .anticon {
    font-size: 20px;
    color: #fff;
  }
`;

const OnboardingTitle = styled.h4`
  font-size: 20px;
  font-weight: 600;
  color: #202124;
  margin: 0 0 8px 0;
`;

const OnboardingDescription = styled.p`
  font-size: 13px;
  color: #5f6368;
  margin: 0;
  line-height: 1.4;
`;

const OnboardingFeatures = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  grid-template-rows: repeat(2, 1fr);
  gap: 12px;
  margin-bottom: 20px;
  width: 100%;

  @media screen and (max-width: 600px) {
    grid-template-columns: 1fr;
    grid-template-rows: auto;
  }
`;

const FeatureCard = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  text-align: center;
  padding: 16px 12px;
  background: #fff;
  border: 1px solid #e8eaed;
  border-radius: 8px;
  transition: all 0.2s ease;
  min-height: 140px;

  &:hover {
    border-color: #dadce0;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
    transform: translateY(-2px);
  }
`;

const FeatureIcon = styled.div<{ $color: 'blue' | 'yellow' | 'red' | 'purple' }>`
  width: 48px;
  height: 48px;
  min-width: 48px;
  min-height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 12px;
  flex-shrink: 0;

  .anticon {
    display: inline-block;
    font-size: 24px;
    line-height: 1;
  }

  ${(props) => {
    switch (props.$color) {
      case 'blue':
        return `
          background-color: #e3f2fd;
          .anticon {
            color: #4285f4;
          }
        `;
      case 'yellow':
        return `
          background-color: #fff3e0;
          .anticon {
            color: #fbbc04;
          }
        `;
      case 'red':
        return `
          background-color: #ffebee;
          .anticon {
            color: #ea4335;
          }
        `;
      case 'purple':
        return `
          background-color: #f3e5f5;
          .anticon {
            color: #9c27b0;
          }
        `;
      default:
        return '';
    }
  }}
`;

const FeatureContent = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
`;

const FeatureTitle = styled.h3`
  font-size: 13px;
  font-weight: 500;
  color: #202124;
  margin: 0;
  line-height: 1.4;
  text-align: center;
`;

const OnboardingFooter = styled.div`
  text-align: center;
  padding-top: 16px;
  border-top: 1px solid #e8eaed;
`;

const GotItButton = styled(Button)`
  min-width: 120px;
  height: 36px;
  font-size: 14px;
  font-weight: 500;
  border-radius: 6px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
`;

export default ShyfterDriveStyled;
