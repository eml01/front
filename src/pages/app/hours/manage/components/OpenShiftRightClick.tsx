import React, { useState } from 'react';
import { Dropdown } from 'antd';
import { IShiftsByUser, PickerType } from '../redux/store';
import OpenShiftRightClickMenu from './OpenShiftRightClickMenu';

interface Props {
  children?: any;
  shiftsByUser: IShiftsByUser;
  picker: PickerType;
}
const OpenShiftRightClick: React.FC<Props> = ({ children, shiftsByUser, picker }) => {
  const [rightClickMenuVisible, setRightClickMenuVisible] = useState<boolean>(false);

  return (
    <Dropdown
      getPopupContainer={(trigger) => {
        return trigger.parentNode?.parentNode as HTMLElement;
      }}
      overlay={() => (
        <OpenShiftRightClickMenu
          shiftsByUser={shiftsByUser}
          picker={picker}
          close={() => {
            setRightClickMenuVisible(false);
          }}
        />
      )}
      trigger={['contextMenu']}
      visible={rightClickMenuVisible}
      onVisibleChange={(e) => {
        setRightClickMenuVisible(e);
      }}
    >
      {children}
    </Dropdown>
  );
};

export default OpenShiftRightClick;
