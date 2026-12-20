import { FC, useEffect } from 'react';
import { useMap } from 'react-leaflet';
import { LatLngBoundsLiteral } from 'leaflet';

type LocationWidgetTriggerResizeProps = {
  editing: boolean;
  bounds: LatLngBoundsLiteral;
};

const LocationWidgetTriggerResize: FC<LocationWidgetTriggerResizeProps> = ({ editing, bounds }) => {
  const map = useMap();
  useEffect(() => {
    if (!map) return;

    if (editing) {
      map.dragging.disable();
    } else {
      map.dragging.enable();
      setTimeout(() => {
        map.invalidateSize();
      }, 500);
    }

    return () => {
      map.dragging.enable();
    };
  }, [map, editing]);

  useEffect(() => {
    if (!map) return;

    setTimeout(() => {
      map.fitBounds(bounds);
    }, 300);
  }, [map, bounds]);

  return null;
};

export default LocationWidgetTriggerResize;
