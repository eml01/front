import { useWindowSize } from '@/hooks/use-window-size';
import { UploadOutlined } from '@ant-design/icons';
import { DatePicker, Form, Input, message, Upload } from 'antd';
import ImgCrop from 'antd-img-crop';
import { FormInstance } from 'antd/lib/form';
import Axios from 'axios';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import styled from 'styled-components';
import { IAdminAccountSettings } from '..';

interface Props {
  className?: string;
  form: FormInstance;
  department?: Partial<IAdminAccountSettings['department']>;
}

const Theme: React.FC<Props> = ({ className, form, department }) => {
  const [departmentLogofileList, setDepartmentLogoFileList] = useState<any[]>([]);
  const [posLogofileList, setPosLogoFileList] = useState<any[]>([]);
  const { departmentId } = useParams();
  const disabled = departmentId === 'new';
  const { windowSize } = useWindowSize();

  useEffect(() => {
    onReset();
  }, [department]);

  const onReset = () => {
    if (department?.departmentLogo) {
      setDepartmentLogoFileList([
        {
          uid: '-1',
          status: 'done',
          url: department?.departmentLogo,
        },
      ]);
    } else {
      setDepartmentLogoFileList([]);
    }

    if (department?.posLogo) {
      setPosLogoFileList([
        {
          uid: '-1',
          status: 'done',
          url: department?.posLogo,
        },
      ]);
    } else {
      setPosLogoFileList([]);
    }
  };

  const pictureCustomRequest = (options: any, type: string) => {
    const { onSuccess, onError, file } = options;
    const formData = new FormData();
    formData.append('file', file);

    const url =
      type === 'departmentLogo'
        ? `${process.env.REACT_APP_API_URL}/v3/departments/${departmentId}/picture`
        : `${process.env.REACT_APP_API_URL}/v3/departments/${departmentId}/pos-picture`;

    Axios({
      method: 'POST',
      url,
      data: formData,
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
      .then((response) => {
        const { url, status } = response.data;
        if (type === 'departmentLogo') {
          setDepartmentLogoFileList([
            {
              ...file,
              url,
              status,
            },
          ]);
        } else {
          setPosLogoFileList([
            {
              ...file,
              url,
              status,
            },
          ]);
        }
        onSuccess(response, file);
      })
      .catch((error) => {
        message.error(`La photo n'as pas pu être téléversée`);
        onError(error);
        console.log(error);
      });
  };

  const onPictureRemove = async (file: any, type: string) => {
    return new Promise<boolean>((resolve, reject) => {
      const url =
        type === 'departmentLogo'
          ? `${process.env.REACT_APP_API_URL}/v3/departments/${departmentId}/picture`
          : `${process.env.REACT_APP_API_URL}/v3/departments/${departmentId}/pos-picture`;

      Axios.delete(url)
        .then(() => {
          resolve(true);
          if (type === 'departmentLogo') {
            setDepartmentLogoFileList([]);
          } else {
            setPosLogoFileList([]);
          }
        })
        .catch((error) => {
          message.error(`La photo n'as pas pu être supprimée`);
          console.error(error);
          reject(false);
        });
    });
  };

  return (
    <div className={`${className} card-shadow`}>
      <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <div>
          <label>Logo du département</label>
          <ImgCrop>
            <Upload
              disabled={disabled}
              listType="picture-card"
              customRequest={(e) => pictureCustomRequest(e, 'departmentLogo')}
              onRemove={(e) => onPictureRemove(e, 'departmentLogo')}
              fileList={departmentLogofileList}
              accept="image/*"
            >
              {departmentLogofileList.length < 1 && <UploadOutlined />}
            </Upload>
          </ImgCrop>
        </div>

        <div>
          <label>Logo tablette POS</label>
          <ImgCrop
            aspect={500 / 500}
            cropperProps={{
              cropSize: {
                width: 500,
                height: 500,
              },
            }}
          >
            <Upload
              disabled={disabled}
              listType="picture-card"
              customRequest={(e) => pictureCustomRequest(e, 'posLogo')}
              onRemove={(e) => onPictureRemove(e, 'posLogo')}
              fileList={posLogofileList}
              accept="image/png"
            >
              {posLogofileList.length < 1 && <UploadOutlined />}
            </Upload>
          </ImgCrop>
        </div>
      </div>
      <div
        style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 15, width: '100%' }}
      >
        <Form.Item label="Couleur de base" name={['department', 'primaryColor']} style={{ flex: 1 }}>
          <Input placeholder="Couleur de base" style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item label="Couleur secondaire" name={['department', 'secondaryColor']} style={{ flex: 1 }}>
          <Input placeholder="Couleur secondaire" style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item label="Churn date" name={['account', 'churnDate']} style={{ flex: 1 }}>
          <DatePicker
            style={{ width: '100%' }}
            disabledDate={(current) => current && current <= moment().startOf('day')}
          />
        </Form.Item>
      </div>
    </div>
  );
};

export default styled(Theme)`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  flex-grow: 0;
  > div {
    margin-right: 50px;
    .ant-upload-picture-card-wrapper {
      margin-top: 10px;
      display: block;
    }
    &:last-child {
      margin-right: 0;
      flex: 1;
    }
  }

  @media screen and (max-width: 900px) {
    flex-direction: column;

    > div {
      width: 100%;
    }
  }
`;
