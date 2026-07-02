import { useMutation } from '@tanstack/react-query';

import { useAuth } from '@/context/AuthContext';
import { exportUserData } from '@/lib/dataExport';

export function useExportData() {
  const { user } = useAuth();

  return useMutation({
    mutationFn: () => exportUserData(user!.id),
  });
}
