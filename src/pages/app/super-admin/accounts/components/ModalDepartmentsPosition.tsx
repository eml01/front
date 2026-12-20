import React, { FC, useEffect, useState } from 'react';
import axios from 'axios';
import MarkerClusterGroup from 'react-leaflet-markercluster';
import { Modal } from 'antd';
import { handleError } from '@/utils';
import L, { LatLngBoundsLiteral, Map } from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import { Link } from 'react-router-dom';

type ModalDepartmentsPositionProps = {
  visible: boolean;
  onClose: () => void;
};

type DepartmentsPosition = {
  id: string;
  account_id: string;
  lat: number;
  lng: number;
  company: string;
}[];

const currentClockingMarker = L.divIcon({
  html: `
    <svg width="15" height="15" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="7.5" cy="7.5" r="7" fill="#E23419" fill-opacity="0.7" stroke="white"/>
      <path d="M7.5 11L6.9925 10.5684C5.19 9.04142 4 8.03106 4 6.79837C4 5.78801 4.847 5 5.925 5C6.534 5 7.1185 5.26485 7.5 5.68011C7.8815 5.26485 8.466 5 9.075 5C10.153 5 11 5.78801 11 6.79837C11 8.03106 9.81 9.04142 8.0075 10.5684L7.5 11Z" fill="white"/>
    </svg>
`,
  className: 'svg-icon',
  iconSize: [15, 15],
  iconAnchor: [7, 7],
});

const ModalDepartmentsPositionModalContent = () => {
  const [data, setData] = useState<DepartmentsPosition | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/super-admin/departments-position`)
      .then(({ data }) => {
        setData(data);
        setLoading(data);
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const markerComponents = React.useMemo(() => {
    if (!data) {
      return null;
    }

    return data.map(({ id, lat, lng, company, account_id }) => {
      return (
        <Marker key={id} position={lat || lng ? [lat ?? 0, lng ?? 0] : [0, 0]} icon={currentClockingMarker}>
          <Popup>
            <Link to={`${account_id}/${id}`}>{company}</Link>
          </Popup>
        </Marker>
      );
    });
  }, [data]);

  if (loading || !data) {
    return <span>Loading</span>;
  }

  const departmentBounds: LatLngBoundsLiteral = data.filter((d) => d.lat || d.lng).map((d) => [d.lat ?? 0, d.lng ?? 0]);
  return (
    <MapContainer
      zoom={13}
      maxZoom={17}
      style={{
        width: '100%',
        borderRadius: 3,
        border: '1px solid #e6e5e5',
        height: '550px',
      }}
      whenCreated={(map: Map) => map.fitBounds(departmentBounds)}
    >
      <TileLayer
        attribution='<a href="https://www.maptiler.com/copyright/" target="_blank">&copy; MapTiler</a> <a href="https://www.openstreetmap.org/copyright" target="_blank">&copy; OpenStreetMap contributors</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {markerComponents}
    </MapContainer>
  );
};

const ModalDepartmentsPosition: FC<ModalDepartmentsPositionProps> = ({ visible, onClose }) => {
  return (
    <Modal
      title={'Departments Map'}
      destroyOnClose={true}
      visible={visible}
      width={'75%'}
      footer={null}
      onCancel={onClose}
    >
      <ModalDepartmentsPositionModalContent />
    </Modal>
  );
};

export default ModalDepartmentsPosition;
