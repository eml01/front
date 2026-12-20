import { getFolders } from '../api';
import { DriveFolder } from '../types';
import { useQuery } from '@tanstack/react-query';

export const useGetFolders = () => {
  const { data = [], isLoading, error } = useQuery<DriveFolder[]>({
    queryKey: ['get-folders'],
    queryFn: getFolders,
  });

  return {
    folders: data,
    isLoading,
    error,
  };
};
