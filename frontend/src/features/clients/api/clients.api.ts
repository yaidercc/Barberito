import { unwrap } from '@/shared/lib/errors';
import { supabase } from '@/shared/lib/supabase';

export interface ClientResult {
  id: string;
  name: string;
  phone: string | null;
}

/** Busca por parte del nombre o del teléfono. Con el texto vacío, los de visita más reciente. */
export async function searchClients(text: string): Promise<ClientResult[]> {
  return unwrap(await supabase.rpc('search_clients', { p_query: text }));
}
