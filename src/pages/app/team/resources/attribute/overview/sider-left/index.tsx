import { IAttribut } from '@/types/attribut.model';
import { IResource } from '@/types/resource.model';
import { UploadOutlined } from '@ant-design/icons';
import { Button, Layout, Upload, message } from 'antd';
import ImgCrop from 'antd-img-crop';
import { default as Axios, default as axios } from 'axios';
import { icon as LIcon, Marker as LMarker } from 'leaflet';
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';
import 'leaflet/dist/leaflet.css';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MapContainer, Marker, TileLayer } from 'react-leaflet';
import { useHistory, useParams } from 'react-router-dom';
import styled from 'styled-components';
import ModalDeleteAttributeConfirmation from './ModalDeleteAttributeConfirmation';
import { useAppState } from '@/hooks/use-app-state';
require('leaflet/dist/leaflet.css');

const DefaultIcon = LIcon({
  iconUrl: icon,
  shadowUrl: iconShadow,
});

LMarker.prototype.options.icon = DefaultIcon;

const { Sider } = Layout;

interface Props {
  className?: string;
  resource?: IResource;
  departmentId?: string;
}

const SiderLeft: React.FC<Props> = ({ className, resource, departmentId }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const { dispatch, resources } = useAppState();
  const { id, attributeId } = useParams() as any;
  const [fileList, setFileList] = useState<any[]>([]);
  const [attribute, setAttribute] = useState<IAttribut | null>(null);
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [loadingValidation, setLoadingValidation] = useState<boolean>(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState<boolean>(false);
  const history = useHistory();

  useEffect(() => {
    setAttribute(null);
    setPosition(null);
    setFileList([]);
    if (resource?.attributes?.length) {
      const attribute = resource.attributes[0];
      setAttribute(attribute);
      const image = attribute?.image;

      const { lat, lng } = attribute;

      if (image) {
        setFileList([
          {
            uid: '-1',
            status: 'done',
            url: image,
          },
        ]);
      }

      if (lat && lng) {
        setPosition({ lat, lng });
      }
    }
  }, [resource]);

  const pictureCustomRequest = (options: any) => {
    const { onSuccess, onError, file } = options;
    const formData = new FormData();
    formData.append('file', file);
    Axios({
      method: 'POST',
      url: `${process.env.REACT_APP_API_URL}/v3/resources/${id}/${attributeId}/picture`,
      params: {
        departmentId,
      },
      data: formData,
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
      .then((response) => {
        const { url, status } = response.data;
        setFileList([
          {
            ...file,
            url,
            status,
          },
        ]);
        onSuccess(response, file);
      })
      .catch((error) => {
        message.error(t('FORMS.PICTURE_UPLOAD_ERROR'));
        onError(error);
        console.log(error);
      });
  };

  const onPictureRemove = async (file: any) => {
    return new Promise<boolean>((resolve, reject) => {
      Axios.delete(`${process.env.REACT_APP_API_URL}/v3/resources/${id}/${attributeId}/picture`, {
        params: {
          departmentId,
        },
      })
        .then(() => {
          resolve(true);
          setFileList([]);
        })
        .catch((error) => {
          message.error(t('FORMS.PICTURE_DELETION_ERROR'));
          console.error(error);
          reject(false);
        });
    });
  };

  const onRemove = () => {
    setDeleteModalVisible(true);
  };

  const onDeleteAttributeSuccess = () => {
    const index = resources.findIndex((r) => r.id === resource!.id);

    if (~index) {
      const resourcesResult = [...resources];
      resourcesResult[index] = {
        ...resourcesResult[index],
        attributes: resourcesResult[index].attributes?.filter((attr) => attr.id !== attributeId) || [],
      };
      dispatch({
        type: 'SET_RESOURCES',
        payload: resourcesResult,
      });
    }
  }

  const validateResource = () => {
    setLoadingValidation(true);
    axios
      .patch(
        `${process.env.REACT_APP_API_URL}/v3/resources/validation/${resource?.id}/${resource?.attributes?.[0]?.id}`,
        {},
        {
          params: {
            departmentId,
            approvePending: true,
          },
        },
      )
      .then(() => {
        setLoadingValidation(false);
        history.push(`/app/settings/attributes/manage/${resource?.id}`);
      })
      .catch((error) => {
        console.error(error);
        message.error('GLOBAL.AN_ERROR_OCCURRED');
        setLoadingValidation(false);
      });
  };

  if (!attribute) {
    return (
      <div className={className}>
        <div className="go-back">
          <Button onClick={() => history.goBack()}>
            <i className="icon-angle-left"></i>
            {t('GLOBAL.BACK')}
          </Button>
        </div>
      </div>
    );
  } else {
    return (
      <div className={className} style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div style={{ position: resource?.resourceType === 'PLACE' && position ? 'absolute' : 'initial', left: 325 }}>
          <ImgCrop>
            <Upload
              listType="picture-card"
              customRequest={pictureCustomRequest}
              onRemove={onPictureRemove}
              fileList={fileList}
              accept="image/*"
            >
              {fileList.length < 1 && (
                <div style={{ margin: 10 }}>
                  {t('GLOBAL.UPLOAD_PICTURE')}
                  <UploadOutlined style={{ marginLeft: 10 }} />
                </div>
              )}
            </Upload>
          </ImgCrop>
        </div>
        {resource?.resourceType === 'PLACE' && position && (
          <div style={{ height: 310, width: '100%' }}>
            <MapContainer
              style={{
                position: 'absolute',
                left: 0,
                height: 310,
                width: 310,
                padding: 10,
                borderRadius: 3,
              }}
              maxZoom={20}
              zoom={16}
              center={[position.lat, position.lng]}
              scrollWheelZoom={false}
            >
              <TileLayer
                attribution='<a href="https://www.maptiler.com/copyright/" target="_blank">&copy; MapTiler</a> <a href="https://www.openstreetmap.org/copyright" target="_blank">&copy; OpenStreetMap contributors</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <Marker position={[position.lat, position.lng]}></Marker>
            </MapContainer>
          </div>
        )}
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <Button className="delete-btn" type="primary" danger onClick={onRemove}>
            <i className="icon-trash-empty"></i>
            {t('RESOURCES.REMOVE_ATTRIBUTE')}
          </Button>
          {!!resource?.pending && (
            <Button className="validate-btn" loading={loadingValidation} onClick={validateResource} type="primary">
              {t('GLOBAL.VALIDATE')}
            </Button>
          )}
        </div>
        <ModalDeleteAttributeConfirmation
          visible={deleteModalVisible}
          onClose={() => setDeleteModalVisible(false)}
          onDeleteSuccess={onDeleteAttributeSuccess}
          id={id}
          attributeId={attributeId}
          departmentId={departmentId}
        />
      </div>
    );
  }
};

const SiderLeftStyled = styled(SiderLeft)`
  .ant-layout-sider-children {
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    align-items: center;
    position: relative;

    .go-back {
      position: absolute;
      top: 20px;
      left: -5px;

      button {
        padding-left: 15px;
        padding-right: 20px;
      }
    }
  }

  .description {
    display: flex;

    .delete-btn {
      align-self: flex-start;
    }
    .validate-btn {
      align-self: flex-start;
    }
  }

  .ant-upload.ant-upload-select-picture-card {
    width: 200px !important;
  }
`;

export default SiderLeftStyled;
