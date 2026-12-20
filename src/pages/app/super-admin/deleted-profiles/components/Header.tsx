import { IDeletedProfile } from '@/types/super-admin/deleted-profiles/deleted-profiles.model';
import { Input } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface Props {
  className?: string;
  deletedProfiles: IDeletedProfile[];
  setFilteredDeletedProfiles: React.Dispatch<React.SetStateAction<IDeletedProfile[]>>;
}

const Header: React.FC<Props> = ({ className, deletedProfiles, setFilteredDeletedProfiles }) => {
  const { t } = useTranslation();

  const onSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (!value || value == '') {
      setFilteredDeletedProfiles(deletedProfiles);
    } else {
      const filtered = deletedProfiles.filter(
        (deletedProfile) =>
          deletedProfile.record_id.toLowerCase().includes(value.toLowerCase()) ||
          deletedProfile.department_id.toLowerCase().includes(value.toLowerCase()) ||
          deletedProfile.departmentName.toLowerCase().includes(value.toLowerCase()) ||
          deletedProfile.first_name.toLowerCase().includes(value.toLowerCase()) ||
          deletedProfile.last_name.toLowerCase().includes(value.toLowerCase()) ||
          deletedProfile.email.toLowerCase().includes(value.toLowerCase()),
      );
      setFilteredDeletedProfiles(filtered);
    }
  };

  return (
    <div className={className}>
      <h2>Deleted profiles</h2>
      <div className="right">
        <Input className="search-input" placeholder="Search" onChange={onSearch} />
      </div>
    </div>
  );
};

export default styled(Header)`
  padding: 20px 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;

  .right {
    display: flex;
    align-items: center;
    gap: 10px;

    .search-input {
      width: 250px;
    }
  }
`;
