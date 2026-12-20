import { useDebouncedValue } from '@/pages/app/team/recruitment/hooks/useDebouncedValue';
import { AutoComplete } from 'antd';
import React, { useEffect, useState } from 'react';

export type AddressSuggestion = {
  address: string;
  city: string;
  zip: string;
  country: string;
};

type PhotonFeature = {
  properties: {
    name?: string;
    housenumber?: string;
    street?: string;
    city?: string;
    town?: string;
    village?: string;
    postcode?: string;
    countrycode?: string;
    country?: string;
  };
};

type Props = {
  value?: string;
  onChange?: (value: string) => void;
  onSelectAddress: (suggestion: AddressSuggestion) => void;
  placeholder?: string;
};

const toSuggestion = (f: PhotonFeature): AddressSuggestion => {
  const p = f.properties;
  const street = p.street ? `${p.street}${p.housenumber ? ` ${p.housenumber}` : ''}` : p.name ?? '';
  return {
    address: street,
    city: p.city ?? p.town ?? p.village ?? '',
    zip: p.postcode ?? '',
    country: (p.countrycode ?? '').toUpperCase(),
  };
};

const labelOf = (s: AddressSuggestion, country?: string): string =>
  [s.address, [s.zip, s.city].filter(Boolean).join(' '), country].filter(Boolean).join(', ');

// Free-text address input with suggestions from Photon (photon.komoot.io),
// the OpenStreetMap geocoder built for search-as-you-type: no API key, free
// usage. Nominatim explicitly forbids autocomplete, Google Places is paid.
const AddressAutocomplete: React.FC<Props> = ({ value, onChange, onSelectAddress, placeholder }) => {
  const [options, setOptions] = useState<{ value: string; label: string; suggestion: AddressSuggestion }[]>([]);
  const debounced = useDebouncedValue(value ?? '', 300);

  useEffect(() => {
    const query = debounced.trim();
    if (query.length < 3) {
      setOptions([]);
      return undefined;
    }

    const controller = new AbortController();
    (async () => {
      try {
        const res = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=6`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as { features?: PhotonFeature[] };
        const seen = new Set<string>();
        const next: { value: string; label: string; suggestion: AddressSuggestion }[] = [];
        (data.features ?? []).forEach((f, i) => {
          const suggestion = toSuggestion(f);
          if (!suggestion.address) return;
          const label = labelOf(suggestion, f.properties.country);
          if (seen.has(label)) return;
          seen.add(label);
          next.push({ value: `${i}-${label}`, label, suggestion });
        });
        setOptions(next);
      } catch {
        // Suggestions are best effort: typing stays fully manual on failure.
      }
    })();

    return () => controller.abort();
  }, [debounced]);

  return (
    <AutoComplete
      value={value}
      onChange={(v) => onChange?.(v as string)}
      onSelect={(_, option) => {
        const picked = (option as { suggestion: AddressSuggestion }).suggestion;
        onChange?.(picked.address);
        onSelectAddress(picked);
      }}
      options={options.map((o) => ({ value: o.value, label: o.label, suggestion: o.suggestion }))}
      placeholder={placeholder}
      defaultActiveFirstOption={false}
    />
  );
};

export default AddressAutocomplete;
