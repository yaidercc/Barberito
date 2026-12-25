import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/shared/hooks/useToast';
import { toAppError } from '@/shared/lib/errors';
import { queryKeys } from '@/shared/lib/query-keys';
import {
  createService,
  updateService,
  type ManagedService,
  type ServiceValues,
} from '../api/services.api';

/** Crear, editar, desactivar y activar servicios. */
export function useSaveService(barberId: string) {
  const queryClient = useQueryClient();
  const showToast = useToast();

  /** Las horas libres dependen de la duración, y la agenda muestra el nombre y el color. */
  function refresh() {
    for (const { all } of [queryKeys.services, queryKeys.slots, queryKeys.agenda]) {
      void queryClient.invalidateQueries({ queryKey: all });
    }
  }

  /** Sin `id` crea uno nuevo. Si falla, lanza el error para mostrarlo en el formulario. */
  async function save(values: ServiceValues, id?: string): Promise<void> {
    if (id) await updateService(id, values);
    else await createService(barberId, values);
    refresh();
    showToast({ message: id ? 'Servicio guardado' : 'Servicio agregado' });
  }

  /** Avisa el resultado, con "Deshacer" al desactivar. */
  async function setActive(service: ManagedService, isActive: boolean): Promise<void> {
    try {
      await updateService(service.id, { is_active: isActive });
      showToast(
        isActive
          ? { message: `${service.name} está activo` }
          : {
              message: `${service.name} quedó desactivado`,
              actions: [{ label: 'Deshacer', onClick: () => void setActive(service, true) }],
            },
      );
    } catch (error) {
      showToast({ message: toAppError(error).message });
    } finally {
      refresh();
    }
  }

  return { save, setActive };
}
