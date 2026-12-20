import { IAddress } from '@/types/address.model';
import { AutoComplete } from 'antd';
import { SizeType } from 'antd/es/config-provider/SizeContext';
import { debounce } from 'lodash';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
// The Google Maps script can fail to load (ad blockers, network), so services are created lazily
const isGoogleMapsLoaded = () => typeof window !== 'undefined' && !!(window as any).google?.maps?.places;
const createService = () => new google.maps.places.AutocompleteService();
const createGeocoder = () => new google.maps.Geocoder();
let service: ReturnType<typeof createService> | null = null;
let geocoder: ReturnType<typeof createGeocoder> | null = null;

const getService = () => {
  if (!service && isGoogleMapsLoaded()) {
    service = createService();
  }
  return service;
};

const getGeocoder = () => {
  if (!geocoder && isGoogleMapsLoaded()) {
    geocoder = createGeocoder();
  }
  return geocoder;
};

interface Props {
  className?: string;
  value?: string;
  size?: SizeType;
  onChange?: (value: string) => void;
  onAddressChange: (address: IAddress) => void;
  disabled?: boolean;
  /** When set, geocode this address once on mount and emit the resolved address (incl. lat/lng) via onAddressChange. */
  prefillAddress?: string | null;
}

const PlaceAutocomplete: React.FC<Props> = ({
  className,
  value,
  size,
  disabled,
  onChange,
  onAddressChange,
  prefillAddress,
}) => {
  const { t } = useTranslation(undefined, { useSuspense: true });
  const [options, setOptions] = useState<{ value: string }[]>([]);
  const selectedOptionRef = useRef<any>(null);
  const autocompleteRef = useRef<HTMLFormElement>(null);

  const onAddressSearch = useCallback((searchText: string) => {
    setOptions([]);

    if (!searchText) {
      return;
    }
    getService()?.getQueryPredictions({ input: searchText }, (predictions) => {
      if (predictions) {
        const newOptions = predictions.map((item: any) => ({
          value: item.description,
          key: item.place_id,
        }));
        setOptions(newOptions);
      } else {
        setOptions([]);
      }
    });
  }, []);

  const debouncedSearch = useMemo(() => debounce(onAddressSearch, 300), [onAddressSearch]);

  const buildAddressFromResult = (result: any): IAddress => {
    const { address_components, formatted_address, geometry } = result;
    const address: IAddress = {
      address: formatted_address,
      fullAddress: formatted_address,
      city: null,
      country: null,
      lat: null,
      street: null,
      lng: null,
      streetNumber: null,
      zip: null,
    };
    if (address_components) {
      for (let i = 0; i < address_components.length; i++) {
        const address_component = address_components[i];
        if (address_component) {
          if (address_component?.types?.includes('street_number')) {
            address.streetNumber = address_component.long_name;
          }
          if (address_component?.types?.includes('route')) {
            address.street = address_component.long_name;
          }
          if (address_component?.types?.includes('locality')) {
            address.city = address_component.long_name;
          }
          if (address_component?.types?.includes('country')) {
            address.country = address_component.short_name;
          }
          if (address_component?.types?.includes('postal_code')) {
            address.zip = address_component.long_name;
          }
        }
      }
    }
    address.lat = geometry?.location?.lat();
    address.lng = geometry?.location?.lng();
    return address;
  };

  const onAddressSelect = (options: any) => {
    if (!options) {
      onAddressChange({});
    }
    if (options) {
      const geocoder = getGeocoder();
      if (!geocoder) {
        onAddressChange({});
        return;
      }
      geocoder.geocode({ placeId: options.key }, (response) => {
        if (response?.length) {
          onAddressChange(buildAddressFromResult(response[0]));
        } else {
          onAddressChange({});
        }
      });
    }
  };

  const prefilledAddressRef = useRef<string | null>(null);
  useEffect(() => {
    if (!prefillAddress || prefilledAddressRef.current === prefillAddress) {
      return;
    }
    prefilledAddressRef.current = prefillAddress;
    getGeocoder()?.geocode({ address: prefillAddress }, (response) => {
      if (response?.length) {
        onAddressChange(buildAddressFromResult(response[0]));
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefillAddress]);

  return (
    <AutoComplete
      className={className}
      ref={autocompleteRef}
      options={options}
      onSelect={(value, option) => {
        selectedOptionRef.current = option;
        autocompleteRef.current?.blur();
      }}
      onBlur={() => {
        if (!selectedOptionRef.current) {
          onAddressSelect(options?.[0] || null);
        } else {
          onAddressSelect(selectedOptionRef.current);
          selectedOptionRef.current = null;
        }
      }}
      onSearch={debouncedSearch}
      onChange={onChange}
      value={value}
      placeholder={t('FORMS.ADDRESS_SEARCH')}
      allowClear={true}
      style={{ width: '100%' }}
      size={size || 'middle'}
      disabled={disabled || false}
    />
  );
};

export default PlaceAutocomplete;
