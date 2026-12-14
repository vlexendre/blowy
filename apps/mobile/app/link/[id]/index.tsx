import type { Link } from '@blowy/contract';
import {
  Banner,
  ChatThread,
  Composer,
  EmptyState,
  FeatureRow,
  Glyph,
  Header,
  LinkNightTemplate,
  LinkTemplate,
  Pressable,
  ScreenTemplate,
  SleepPanel,
  SheetTemplate,
  Skeleton,
  Text,
  Button,
  type MessageLook,
  color,
} from '@blowy/ui';
import type { Message } from '@blowy/contract';
import { ApiError } from '@blowy/api-client';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { memo, useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ScreenMotion } from '@/core';
import { useDraft, useRefusal } from '@/features/chat';
import { useMe, useStoryShare } from '@/features/me';
import { confirmAction } from '@/features/session';
import {
  chatDayLabel,
  errorText,
  useArchiveLink,
  useLevelUps,
  useLink,
  useLinkChat,
  useLinkMinimoas,
  useMarkRead,
  useMinimoaGuide,
  useMemories,
  useUpdateLinkMinimoas,
  useWake,
} from '@/features/links';
import { accueil } from '@/locales/accueil';
import { rencontre } from '@/locales/rencontres';
import { formatDate } from '@/locales/runtime';
import {
  chat as chatText,
  link as t,
  memories as memText,
  minimoas as minimoaText,
  options as optionsText,
  sleep as sleepText,
  today as todayText,
} from '@/locales/chats';

/**
 * Deux onglets : le chat (par défaut) et « Le lien » (son état en une phrase, les niveaux, les étapes). Un lien
 * endormi (`warmth` « endormi », ADA-2027 item 27) s'ouvre sur son écran de sieste : « Le réveiller » ou « Le laisser
 * partir » ; rien n'est bloqué, réveillé il rouvre le chat.
 * Sans photo du jour, il n'y a plus rien à faire ailleurs que dans le chat : la journée et les souvenirs tiennent sur
 * une seule page. Les anciens liens profonds (`?tab=today`, `?tab=memories`) ouvrent « Le lien ».
 */

type Tab = 'chat' | 'lien';
const tabOf = (v: unknown): Tab | null =>
  v === 'chat' ? 'chat' : v === 'lien' || v === 'today' || v === 'memories' ? 'lien' : null;

export default function LinkScreen() {
  const params = useLocalSearchParams<{ id: string; tab?: string }>();
  const id = params.id;
  const router = useRouter();
  const link = useLink(id);
  // « Le lien » (W-C6) : la date de la rencontre et le nombre de messages.
  const memories = useMemories(id);
  const [tab, setTab] = useState<Tab | null>(tabOf(params.tab));
  // Un lien profond (`?tab=lien`) vers un écran déjà ouvert change d'onglet.
  useEffect(() => {
    const next = tabOf(params.tab);
    if (next) setTab(next);
  }, [params.tab]);
  const [notice, setNotice] = useState<Notice | null>(null);
  useEffect(() => {
    if (notice?.tone !== 'success') return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const l = link.data;
  // Les minimoas de ce chat : accord de lecture (demandé une fois la conversation lancée), coupure, explication des rôles.
  const minimoas = useLinkMinimoas(id);
  const updateMinimoas = useUpdateLinkMinimoas(id);
  const guide = useMinimoaGuide();
  // Le fil (envoi optimiste compris) : lu une fois ici, passé au fil et au champ. Le texte tapé vit dans le champ seul
  // (une frappe ne redessine ni l'écran ni le fil).
  const chat = useLinkChat(id);
  const thread = chat.thread;
  const onReport = useCallback(
    (m: MessageLook) => {
      const found = thread.messages.find((x) => x.id === m.id);
      if (found) setReporting(found);
    },
    [thread.messages],
  );
  const [defaultNoticeClosed, setDefaultNoticeClosed] = useState(false);
  const [rolesOpen, setRolesOpen] = useState(false);
  const [reporting, setReporting] = useState<Message | null>(null);
  // Lien endormi passé (« Le réveiller », ou « Retour » puis le chat) : on reste dans le chat pour cette visite.
  const [awake, setAwake] = useState(false);
  const levelUps = useLevelUps(id, l?.level);
  const goChats = useCallback(
    () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/chats')),
    [router],
  );

  // Lien quitté, ou disparu (blocage) : retour à la liste.
  const gone =
    l?.status === 'archived' ||
    (link.error instanceof ApiError && (link.error.code === 'not_found' || link.error.code === 'forbidden'));
  useEffect(() => {
    if (l?.status === 'archived') router.replace('/(tabs)/chats');
  }, [l?.status, router]);

  if (!l) {
    return (
      <ScreenMotion>
        <ScreenTemplate header={<Header onBack={goChats} backLabel={t.back} />}>
          {link.isPending ? (
            <View style={styles.gap}>
              <Skeleton height={44} radius="pill" />
              <Skeleton height={320} radius="xl" />
              <Skeleton height={140} radius="lg" />
            </View>
          ) : gone ? (
            <EmptyState
              peek
              mood="triste"
              title={t.gone}
              actionLabel={t.backToChats}
              onAction={() => router.replace('/(tabs)/chats')}
            />
          ) : (
            <Banner
              tone="error"
              title={t.loadError}
              text={link.error?.message ?? ''}
              actionLabel={t.retry}
              onAction={() => void link.refetch()}
            />
          )}
        </ScreenTemplate>
      </ScreenMotion>
    );
  }

  // Par défaut : le chat (maquettes : une ligne de la liste ouvre V6-Chat) ; un lien endormi s'ouvre sur sa sieste.
  const active: Tab = tab ?? 'chat';

  // Lien endormi : écran plein, sans onglets (ancien V6-Fantome, adouci).
  if (l.warmth === 'endormi' && !awake) {
    return (
      <ScreenMotion>
        <SleepBody
          link={l}
          onBack={goChats}
          onLeft={() => router.replace('/(tabs)/chats')}
          onWoken={() => setAwake(true)}
        />
      </ScreenMotion>
    );
  }

  const mm = minimoas.data;
  const muted = mm?.muted ?? false;
  // Pas de demande d'accord dans le chat (maquette V7) : sans réponse, les minimoas parlent sans lire
  // (`consent.mine` null) ; l'accord reste dans Options à tout moment.
  const toggleMuted = () =>
    updateMinimoas.mutate(
      { muted: !muted },
      {
        onSuccess: (next) =>
          setNotice({ tone: 'success', text: next.muted ? chatText.mutedNotice : chatText.unmutedNotice }),
        onError: () => setNotice({ tone: 'error', text: chatText.muteError }),
      },
    );

  if (active === 'lien') {
    const met = memories.data?.milestones.find((m) => m.kind === 'met');
    const msgs = memories.data?.stats.messages;
    return (
      <ScreenMotion>
        <LinkNightTemplate
          onBack={() => setTab('chat')}
          backLabel={t.back}
          onOptions={() => router.push(`/link/${l.id}/options`)}
          optionsLabel={t.options}
          me={{ species: l.myPet.species, outfit: l.myPet.outfit, label: l.myPet.name }}
          them={{ species: l.other.pet.species, outfit: l.other.pet.outfit, label: `${l.other.pet.name} · ${l.other.displayName}` }}
          title={memText.heroTitle(l.other.displayName)}
          subtitle={met?.on ? memText.presented(l.myPet.name, formatDate(met.on, { day: 'numeric', month: 'long' })) : memText.presentedNoDate(l.myPet.name)}
          stats={[
            { value: String(l.streak), label: memText.statStreak(l.streak) },
            { value: memText.statLevel(l.level), label: memText.statLevelLabel },
            // « % même vision » seulement avec son explication ; sinon les messages échangés (vrais chiffres).
            ...(l.compatibility !== undefined && l.explanation
              ? [{ value: rencontre.percent(l.compatibility), label: rencontre.sameLifeShort }]
              : msgs !== undefined
                ? [{ value: String(msgs), label: memText.statMessages(msgs) }]
                : []),
          ]}
          together={l.explanation ? { label: memText.storyKicker, common: l.explanation.common.map((c) => c.text), explore: l.explanation.explore.text } : null}
          primaryLabel={todayText.ctaWrite(l.other.displayName)}
          onPrimary={() => setTab('chat')}
        />
      </ScreenMotion>
    );
  }

  return (
    <ScreenMotion>
      <LinkTemplate
        other={l.other}
        myPet={l.myPet}
        subtitle={l.streak > 0 ? accueil.streak(l.streak) : null}
        streak={l.streak > 0 ? { label: String(l.streak), accessibilityLabel: accueil.streak(l.streak) } : null}
        onHeaderPress={() => setTab('lien')}
        headerHint={memText.openLink}
        onBack={goChats}
        backLabel={t.back}
        levelUp={levelUps}
        notice={
          // Accord venu du réglage par défaut : la question n'est pas posée, mais l'état reste visible, en une ligne.
          active === 'chat' &&
          mm &&
          mm.consent.byDefault &&
          mm.consent.mine !== null &&
          !defaultNoticeClosed ? (
            <Banner
              tone="info"
              text={minimoaText.byDefault(mm.consent.mine)}
              actionLabel={minimoaText.byDefaultChange}
              onAction={() => router.push(`/link/${l.id}/options`)}
              onClose={() => setDefaultNoticeClosed(true)}
              closeLabel={minimoaText.guideClose}
            />
          ) : active === 'chat' && mm && mm.consent.mine !== null && guide.seen === false ? (
            <Banner
              tone="info"
              title={minimoaText.guideTitle}
              actionLabel={minimoaText.guideMore}
              onAction={() => setRolesOpen(true)}
              onClose={guide.dismiss}
              closeLabel={minimoaText.guideClose}
            />
          ) : undefined
        }
        footer={
          <ChatComposer
              link={l}
              autoFocus={awake}
              send={chat.send}
              notice={notice}
              onNotice={setNotice}
              onRhythm={() => setRolesOpen(true)}
              // W-C5 : rien au-dessus du champ (le rythme des minimoas et l'accord restent dans les options du lien).
              rhythm={null}
            />
        }
      >
        <ChatBody link={l} chat={chat} onReport={onReport} />
      </LinkTemplate>


      {/* Les rôles des minimoas, une fois, en lisant à son rythme. */}
      <SheetTemplate
        visible={rolesOpen}
        onClose={() => setRolesOpen(false)}
        title={minimoaText.rolesTitle}
        scroll
        closeLabel={minimoaText.guideClose}
        footer={
          <Button
            label={minimoaText.guideClose}
            onPress={() => {
              setRolesOpen(false);
              guide.dismiss();
            }}
          />
        }
      >
        {minimoaText.roles.map((r) => (
          <FeatureRow key={r.key} icon={r.icon} title={r.title} text={r.text} />
        ))}
        <Text size={15} muted>
          {minimoaText.rolesNote}
        </Text>
      </SheetTemplate>

      {/* Appui long sur un message de l'autre : le signaler (la modération ne voit que lui et son contexte immédiat). */}
      <SheetTemplate
        visible={!!reporting}
        onClose={() => setReporting(null)}
        title={chatText.reportTitle}
        closeLabel={chatText.cancel}
        footer={
          <>
            <Button
              label={chatText.reportAction}
              variant="danger"
              onPress={() => {
                const m = reporting;
                setReporting(null);
                if (m)
                  router.push({ pathname: '/link/[id]/signaler', params: { id: l.id, messageId: m.id } });
              }}
            />
            <Button label={chatText.cancel} variant="ghost" onPress={() => setReporting(null)} />
          </>
        }
      >
        {reporting?.body ? (
          <Text variant="bodyBold" size={17}>
            {chatText.quote(reporting.body)}
          </Text>
        ) : null}
        <Text size={15} muted>
          {chatText.reportText}
        </Text>
      </SheetTemplate>
    </ScreenMotion>
  );
}


type Notice = { tone: 'success' | 'error' | 'info'; text: string };

function NoticeBanner({ notice, onClose }: { notice: Notice; onClose: () => void }) {
  return (
    <Banner
      tone={notice.tone}
      text={notice.text}
      onClose={notice.tone === 'info' ? undefined : onClose}
      closeLabel={todayText.dismiss}
    />
  );
}

// ── Le lien : la journée, la semaine, le prochain niveau, les étapes ───────────
// Encre sombre sur jaune, orange et rose ; blanc sur violet (docs/DESIGN.md : jamais de petit texte blanc sur corail).


/** Les niveaux, titres seuls. */



// ── Chat ─────────────────────────────────────────────────────────────────────
type LinkChat = ReturnType<typeof useLinkChat>;

const ChatBody = memo(function ChatBody({
  link,
  chat,
  onReport,
}: {
  link: Link;
  chat: LinkChat;
  onReport: (m: MessageLook) => void;
}) {
  const { thread, looks, retry } = chat;
  useMarkRead(link.id, thread.messages[0]?.id);
  const dayLabel = useCallback((day: string) => chatDayLabel(day), []);
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = thread;
  const older = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (thread.isPending && looks.length === 0) {
    return (
      <View style={[styles.body, styles.padded]}>
        <Skeleton width="60%" height={52} radius="lg" />
        <Skeleton width="50%" height={44} radius="lg" style={styles.right} />
        <Skeleton width="70%" height={64} radius="lg" />
      </View>
    );
  }
  if (thread.isError && looks.length === 0) {
    return (
      <View style={styles.padded}>
        <Banner
          tone="error"
          title={chatText.loadError}
          text={thread.error.message}
          actionLabel={chatText.retry}
          onAction={() => void thread.refetch()}
        />
      </View>
    );
  }
  return (
    <ChatThread
      messages={looks}
      myPet={link.myPet}
      other={link.other}
      dayLabel={dayLabel}
      onEndReached={older}
      loadingOlder={isFetchingNextPage}
      lockedPhotoLabel={chatText.lockedPhoto}
      typingLabel={chatText.typing}
      roleLabel={chatText.role}
      onMessageLongPress={onReport}
      longPressHint={chatText.longPressHint}
      sendingLabel={chatText.sending}
      failedLabel={chatText.failed}
      onRetry={retry}
      empty={
        <EmptyState
          peek
          seed={link.id}
          species={link.myPet.species}
          mood="salut"
          title={chatText.emptyTitle}
          text={chatText.emptyText(link.myPet.name, link.other.pet.name)}
        />
      }
    />
  );
});

/**
 * Le champ : son texte vit ici (et dans la mémoire du fil : changer d'onglet ou revenir plus tard le retrouve).
 * Envoyer vide le champ tout de suite ; le message est déjà dans le fil.
 */
function ChatComposer({
  link,
  send,
  notice,
  onNotice,
  rhythm,
  onRhythm,
  autoFocus,
}: {
  link: Link;
  /** Juste réveillé : le clavier s'ouvre, le premier mot est à un geste. */
  autoFocus?: boolean;
  send: (body: string) => void;
  rhythm: string | null;
  /** La ligne du rythme ouvre les rôles des minimoas (l'explication reste à un tap, jamais affichée en continu). */
  onRhythm: () => void;
  notice: Notice | null;
  onNotice: (n: Notice | null) => void;
}) {
  const [draft, setDraft] = useDraft(`link:${link.id}`);
  const { refusal, clear } = useRefusal(`link:${link.id}`);
  const closed = link.status !== 'active';
  const edit = (v: string) => {
    setDraft(v);
    if (refusal) clear();
  };
  const submit = () => {
    const body = draft.trim();
    if (!body) return;
    setDraft('');
    send(body);
  };
  return (
    <View style={styles.composer}>
      {notice ? <NoticeBanner notice={notice} onClose={() => onNotice(null)} /> : null}
      {refusal?.code === 'content_refused' ? (
        <Banner
          tone="error"
          title={refusal.message || chatText.notSent}
          text={chatText.refusedKeep}
          onClose={clear}
          closeLabel={todayText.dismiss}
        />
      ) : refusal ? (
        <Banner
          tone="error"
          title={chatText.notSent}
          text={errorText(refusal, chatText.sendError, { link_not_active: chatText.closedDisabled })}
          onClose={clear}
          closeLabel={todayText.dismiss}
        />
      ) : null}
      {rhythm ? (
        <Pressable
          onPress={onRhythm}
          accessibilityRole="button"
          accessibilityLabel={`${rhythm} ${chatText.rhythmA11y}`}
          hitSlop={12}
          dimTo={0.6}
          scaleTo={1}
          haptic={false}
          style={styles.rhythm}
        >
          <Text size={13} muted numberOfLines={1} style={styles.shrink}>
            {rhythm}
          </Text>
          <Glyph name="chevron" size={12} color={color.mute} />
        </Pressable>
      ) : null}
      <Composer
        value={draft}
        onChangeText={edit}
        onSend={submit}
        placeholder={chatText.placeholder(link.other.displayName, link.myPet.name)}
        disabled={closed}
        disabledText={chatText.closedDisabled}
        sendLabel={chatText.send}
        autoFocus={autoFocus}
      />
    </View>
  );
}

// ── Lien endormi ────────────────────────────────────────────────────────────
/** Titre d'alerte en casse de phrase (« QUITTER CE LIEN ? » → « Quitter ce lien ? », « ¿Salir de este vínculo? »). */
const sentence = (text: string): string => {
  const lower = text.toLocaleLowerCase();
  const first = lower.search(/\p{L}/u);
  return first < 0 ? lower : lower.slice(0, first) + lower.charAt(first).toLocaleUpperCase() + lower.slice(first + 1);
};

function SleepBody({
  link,
  onBack,
  onLeft,
  onWoken,
}: {
  link: Link;
  onBack: () => void;
  onLeft: () => void;
  onWoken: () => void;
}) {
  const wake = useWake(link.id);
  const archive = useArchiveLink();
  const error = wake.isError
    ? errorText(wake.error, sleepText.wakeError)
    : archive.isError
      ? errorText(archive.error, sleepText.wakeError)
      : null;
  return (
    <SleepPanel
      onBack={onBack}
      backLabel={t.back}
      badge={sleepText.badge(link.other.displayName)}
      pet={link.myPet}
      title={sleepText.title}
      text={sleepText.text(link.other.displayName)}
      speech={sleepText.speech(link.other.displayName)}
      speakerLabel={sleepText.speaker(link.myPet.name)}
      wakeLabel={sleepText.wake}
      leaveLabel={sleepText.leave}
      onWake={() => wake.mutate(undefined, { onSuccess: onWoken })}
      onLeave={() =>
        // Geste destructif : alerte du système d'abord (comme Options › Quitter le lien), rien ne part avant.
        confirmAction({
          title: sentence(optionsText.leaveTitle.map((seg) => seg.text).join('')),
          message: optionsText.leaveText(link.other.displayName),
          confirm: optionsText.leaveConfirm,
          cancel: optionsText.cancel,
          destructive: true,
          onConfirm: () => archive.mutate(link.id, { onSuccess: onLeft }),
        })
      }
      waking={wake.isPending}
      leaving={archive.isPending}
      error={error}
    />
  );
}

const styles = StyleSheet.create({
  gap: { gap: 16, paddingTop: 8 },
  // Maquettes du lien : blocs séparés de 10, 12 sous les onglets (dont 8 posés par l'en-tête du gabarit).
  body: { gap: 10, paddingTop: 4 },
  todoTitle: { letterSpacing: 1.32, marginTop: 4, marginLeft: 4 },
  steps: { gap: 10, marginTop: 14 },
  padded: { paddingHorizontal: 16 },
  right: { alignSelf: 'flex-end' },
  grow: { flex: 1, minWidth: 0, gap: 4 },
  nextRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  progress: { gap: 6, marginTop: 12 },
  composer: { gap: 8 },
  rhythm: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 20,
  },
  shrink: { flexShrink: 1 },
  notice: { paddingTop: 12 },
});
