import { useEffect, useState } from 'react';
import { IIacFilterFieldType } from '../types/iac-filter-field.types';

export const useIacFilterFieldOptions = (fieldType: IIacFilterFieldType | null) => {
  const [activeFieldOptions, setActiveFieldOptions] = useState<string[]>([]);

  useEffect(() => {
    if (!fieldType) return;
    switch (fieldType) {
      case 'int': {
        setActiveFieldOptions(['equals-to', 'greater-than', 'smaller-than', 'is-null', 'is-not-null']);
        break;
      }
      case 'string': {
        setActiveFieldOptions([
          'equals-to',
          'not-equals-to',
          'starts-with',
          'ends-with',
          'contains',
          'is-null',
          'is-not-null',
        ]);
        break;
      }
      case 'boolean': {
        setActiveFieldOptions(['is', 'is-not']);
        break;
      }
      case 'date': {
        setActiveFieldOptions([
          'date',
          'date-before',
          'date-before-or-equal',
          'date-after',
          'date-after-or-equal',
          'is-null',
          'is-not-null',
        ]);
        break;
      }
      default: {
        setActiveFieldOptions([]);
      }
    }
  }, [fieldType]);

  return {
    activeFieldOptions,
  };
};
