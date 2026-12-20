import { useAppState } from '@/hooks/use-app-state';
import axios from 'axios';
import { useEffect, useState } from 'react';

export interface AvailableCode {
  id: number;
  code: string;
  name: string;
  shortcode?: string | null;
  hr_partner: number | null;
  is_custom: boolean;
  is_special: boolean;
}

const baseUrl = `${process.env.REACT_APP_API_URL}/v3/hr/rules-v2/codes`;

export const useAvailableCodes = () => {
  const { activeDepartment } = useAppState();
  const [codes, setCodes] = useState<AvailableCode[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    if (!activeDepartment?.id) return;
    setLoading(true);
    axios
      .get<AvailableCode[]>(baseUrl, { params: { departmentId: activeDepartment.id } })
      .then(({ data }) => setCodes(data))
      .catch(() => setCodes([]))
      .finally(() => setLoading(false));
  }, [activeDepartment?.id]);

  return { codes, loading };
};
