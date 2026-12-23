import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { api, unwrap } from '../../api/client';
import type { components } from '../../api/schema';
import { sessionMarker } from '../../api/sessionMarker';
import { myListingQuery } from './myListingsQuery';
import { MAX_PHOTOS, selectPhotos, type PhotoFailure } from './photoFiles';
import {
  photoActionFailure,
  UNCONFIRMED,
  UNCONFIRMED_STALE,
  uploadFailure,
  type PhotoAction,
} from './photoMessages';

type MyListing = components['schemas']['MyListingResponseDto'];

/** A operação em andamento: uma por vez. */
export type PhotoSending =
  | { type: 'upload'; current: number; total: number }
  | { type: PhotoAction; photoId: string };

/** O que a última operação deu, até a próxima ação. */
export type PhotoNotice =
  | { type: 'success'; message: string }
  | { type: 'error'; message: string }
  // `round` muda a cada escolha: o alerta é remontado e leva o foco de novo.
  | {
      type: 'upload';
      round: number;
      added: number;
      failures: PhotoFailure[];
    };

interface PhotosState {
  /** Foto com a confirmação de apagar aberta: uma por vez. */
  confirming: string | null;
  /** Foto que recebe o foco de volta depois do "Não, manter". */
  kept: string | null;
  sending: PhotoSending | null;
  notice: PhotoNotice | null;
  /** O back disse, numa ação, que o anúncio não existe para este usuário. */
  gone: boolean;
}

const IDLE: PhotosState = {
  confirming: null,
  kept: null,
  sending: null,
  notice: null,
  gone: false,
};

const REFRESH_FAILED_MESSAGE =
  'Não foi possível atualizar as fotos. Tente de novo.';

const SUCCESS: Record<PhotoAction, string> = {
  cover: 'Capa trocada.',
  delete: 'Foto apagada.',
};

const OPTIONS = {
  // Offline, o modo padrão deixaria o envio pausado e o mandaria sozinho
  // quando a rede voltasse (risco 15 do audit).
  networkMode: 'always',
  gcTime: 0,
  retry: false,
} as const;

/** A sessão caiu ou a pessoa saiu da conta: nada mais dela é buscado. */
const signedOut = () => sessionMarker.get() === null;

/**
 * Enviar, trocar a capa e apagar as fotos de um anúncio. A fila continua na
 * foto em andamento mesmo com a tela fechada, e não manda as seguintes.
 */
export function useListingPhotos(listing: MyListing, onAction: () => void) {
  const { id } = listing;
  const queryClient = useQueryClient();
  const [state, setState] = useState<PhotosState>(IDLE);
  // O estado só muda no próximo render: sem esta trava, dois cliques seguidos
  // fariam dois envios.
  const lock = useRef(false);
  const rounds = useRef(0);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const { queryKey } = myListingQuery(id);

  const uploadPhoto = useMutation({
    ...OPTIONS,
    mutationFn: (file: File) => {
      const form = new FormData();
      form.append('file', file);
      return unwrap(
        api.POST('/listings/{id}/photos', {
          params: { path: { id } },
          // O contrato tipa o arquivo como texto; quem monta o corpo é o
          // bodySerializer, que também define o Content-Type com o boundary.
          body: { file: '' },
          bodySerializer: () => form,
        }),
      );
    },
  });

  const reorderPhotos = useMutation({
    ...OPTIONS,
    mutationFn: (photoIds: string[]) =>
      unwrap(
        api.PUT('/listings/{id}/photos/order', {
          params: { path: { id } },
          body: { photoIds },
        }),
      ),
  });

  const deletePhoto = useMutation({
    ...OPTIONS,
    mutationFn: (photoId: string) =>
      unwrap(
        api.DELETE('/listings/{id}/photos/{photoId}', {
          params: { path: { id, photoId } },
        }),
      ),
  });

  /**
   * Grava no anúncio em cache. Uma busca em andamento é cancelada antes, para
   * não desfazer a mudança ao chegar. Sem anúncio em cache (tela fechada ou
   * sessão encerrada), não cria um.
   */
  async function write(change: (current: MyListing) => MyListing) {
    await queryClient.cancelQueries({ queryKey, exact: true });
    queryClient.setQueryData(queryKey, (current) => current && change(current));
  }

  /** Busca o anúncio de novo, e o resto que mostra as fotos dele. */
  async function refresh() {
    queryClient.removeQueries({ queryKey: ['listing', id], exact: true });
    await queryClient.invalidateQueries({ queryKey: ['listings'] });
  }

  function finish(changes: Partial<PhotosState>) {
    lock.current = false;
    setState({ ...IDLE, ...changes });
  }

  async function upload(files: File[]) {
    if (lock.current || files.length === 0) return;
    onAction();
    const { send, failures } = selectPhotos(
      files,
      MAX_PHOTOS - listing.photos.length,
    );
    const round = ++rounds.current;
    if (send.length === 0) {
      setState({
        ...IDLE,
        notice: { type: 'upload', round, added: 0, failures },
      });
      return;
    }
    lock.current = true;
    let added = 0;
    let gone = false;

    for (const [position, { index, file }] of send.entries()) {
      if (!mounted.current) break;
      setState({
        ...IDLE,
        sending: { type: 'upload', current: position + 1, total: send.length },
      });
      try {
        const changed = await uploadPhoto.mutateAsync(file);
        added += 1;
        await write(() => changed);
      } catch (error) {
        if (signedOut()) break;
        const failure = uploadFailure(error);
        failures.push({ index, name: file.name, reason: failure.reason });
        if (failure.next) continue;
        for (const rest of send.slice(position + 1)) {
          failures.push({
            index: rest.index,
            name: rest.file.name,
            reason: 'Não enviada.',
          });
        }
        gone = failure.notFound;
        break;
      }
    }

    if (signedOut()) return;
    // Uma foto gravada cuja resposta se perdeu aparece aqui.
    await refresh();
    // Sem a busca nova, a grade é a de antes: conferir nela enganaria.
    if (queryClient.getQueryState(queryKey)?.status === 'error') {
      for (const failure of failures) {
        if (failure.reason === UNCONFIRMED) failure.reason = UNCONFIRMED_STALE;
      }
    }
    failures.sort((a, b) => a.index - b.index);
    finish({ gone, notice: { type: 'upload', round, added, failures } });
  }

  /** A capa e o apagar: mesma trava, mesmos erros. */
  async function act(
    action: PhotoAction,
    photoId: string,
    send: () => Promise<(current: MyListing) => MyListing>,
    /** A mudança já está no anúncio que o servidor devolveu? */
    applied: (current: MyListing) => boolean,
  ) {
    if (lock.current) return;
    lock.current = true;
    onAction();
    setState({ ...IDLE, sending: { type: action, photoId } });
    const succeed = () =>
      finish({ notice: { type: 'success', message: SUCCESS[action] } });

    try {
      await write(await send());
    } catch (error) {
      if (signedOut()) return;
      const failure = photoActionFailure(error, action);
      if (failure.type === 'message') {
        finish({ notice: { type: 'error', message: failure.message } });
        return;
      }
      await refresh();
      if (failure.type === 'notFound') {
        finish({ gone: true });
        return;
      }
      // Se a busca nova falhou, o anúncio em cache é o de antes.
      const fresh = queryClient.getQueryState(queryKey);
      const failed = fresh?.status === 'error';
      if (failure.type === 'unconfirmed') {
        if (!failed && fresh?.data && applied(fresh.data)) succeed();
        else finish({ notice: { type: 'error', message: failure.message } });
        return;
      }
      finish({
        notice: {
          type: 'error',
          message: failed ? REFRESH_FAILED_MESSAGE : failure.message,
        },
      });
      return;
    }
    if (signedOut()) return;
    await refresh();
    succeed();
  }

  return {
    ...state,
    busy: state.sending !== null,
    upload,
    /** "Usar como capa": a foto vai para o começo, as outras mantêm a ordem. */
    makeCover: (photoId: string) =>
      act(
        'cover',
        photoId,
        async () => {
          const others = listing.photos
            .map((item) => item.id)
            .filter((other) => other !== photoId);
          const changed = await reorderPhotos.mutateAsync([photoId, ...others]);
          return () => changed;
        },
        (current) => current.photos[0]?.id === photoId,
      ),
    /** "Sim, apagar". O 204 não traz o anúncio: tira a foto do que há. */
    remove: (photoId: string) =>
      act(
        'delete',
        photoId,
        async () => {
          await deletePhoto.mutateAsync(photoId);
          return (current) => ({
            ...current,
            photos: current.photos.filter((item) => item.id !== photoId),
          });
        },
        (current) => !current.photos.some((item) => item.id === photoId),
      ),
    /** "Apagar": abre a confirmação. */
    ask: (photoId: string) => {
      if (lock.current) return;
      onAction();
      setState({ ...IDLE, confirming: photoId });
    },
    /** "Não, manter". */
    keep: () => {
      if (lock.current) return;
      onAction();
      setState((current) => ({ ...IDLE, kept: current.confirming }));
    },
  };
}
