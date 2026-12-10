/**
 * Photo prise sur le moment (V7-Verif, ADR §9) : la photo de la caméra frontale est envoyée par le ticket existant,
 * puis enregistrée comme photo de profil. Le serveur la contrôle (`selfie_retry` : visage pas entier ou illisible ;
 * `content_refused` : photo inappropriée) ; « vérifiée » veut dire « prise sur le moment et contrôlée ».
 */
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { keys, useApi, usePorts } from '@/core';

export function useSelfie() {
  const api = useApi();
  const { media } = usePorts();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (uri: string) => {
      const ticket = await api.me.avatarTicket('image/jpeg');
      await media.upload(ticket, { uri, contentType: 'image/jpeg' });
      const me = await api.me.setAvatar(ticket.path);
      qc.setQueryData(keys.me, me);
      return me;
    },
  });
}
