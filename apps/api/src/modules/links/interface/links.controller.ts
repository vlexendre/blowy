import { Matchmaker } from '../../vision/application/matchmaker';
import { toExplanation } from '../../vision/interface/vision.presenter';
import { Body, Controller, Delete, Get, Inject, Optional, Param, Post, Query } from '@nestjs/common';
import {
  Iso,
  type Link,
  type LinkAction,
  type Memories,
  type MessagesPage,
  SendMessageBody,
  Uuid,
} from '@blowy/contract';
import type { z } from 'zod';
import type { AuthUser } from '../../../integrations/auth/ports';
import { MEDIA_URL_SECONDS, type Storage } from '../../../integrations/storage/ports';
import { CurrentUser } from '../../../shared/auth.guard';
import { PROFILES, STORAGE } from '../../../shared/tokens';
import type { ProfilesRepository } from '../../me/ports';
import type { Locale } from '@blowy/content';
import { ReqLocale } from '../../../shared/locale';
import { RateLimit } from '../../../shared/user-rate-limit';
import { Idempotency } from '../../../shared/idempotency';
import { ZodPipe } from '../../../shared/zod.pipe';
import { ArchiveLink } from '../application/archive-link.usecase';
import { GetLink } from '../application/get-link.usecase';
import { GetMemories } from '../application/get-memories.usecase';
import type { LinkActionResult } from '../application/link-action';
import { ListLinks } from '../application/list-links.usecase';
import { ListMessages } from '../application/list-messages.usecase';
import { MarkRead } from '../application/mark-read.usecase';
import { ReviveLink } from '../application/revive-link.usecase';
import { SendMessage } from '../application/send-message.usecase';
import { ContentFilter } from '../../moderation/content-filter';
import { REVIEW_REPLIES, type ReviewReplies } from '../../../review/review-replies';
import { LinkPresenter } from './link.presenter';
import { HabitSharing } from '../../groups/sharing/habit-sharing';

const LinkId = new ZodPipe(Uuid);
const Before = new ZodPipe(Iso.datetime({ offset: true }).optional());

@Controller('v1/links')
export class LinksController {
  constructor(
    @Inject(ListLinks) private readonly listLinks: ListLinks,
    @Inject(GetLink) private readonly getLink: GetLink,
    @Inject(ArchiveLink) private readonly archiveLink: ArchiveLink,
    @Inject(ListMessages) private readonly listMessages: ListMessages,
    @Inject(SendMessage) private readonly sendMessage: SendMessage,
    @Inject(MarkRead) private readonly markRead: MarkRead,
    @Inject(ReviveLink) private readonly reviveLink: ReviveLink,
    @Inject(GetMemories) private readonly getMemories: GetMemories,
    @Inject(LinkPresenter) private readonly presenter: LinkPresenter,
    @Inject(STORAGE) private readonly storage: Storage,
    @Inject(ContentFilter) private readonly filter: ContentFilter,
    @Inject(HabitSharing) private readonly sharing: HabitSharing,
    @Inject(Idempotency) private readonly idempotency: Idempotency,
    @Optional() @Inject(REVIEW_REPLIES) private readonly review: ReviewReplies | null,
    @Inject(Matchmaker) private readonly matchmaker: Matchmaker,
    @Inject(PROFILES) private readonly profiles: ProfilesRepository,
  ) {}

  @Get()
  async list(@CurrentUser() user: AuthUser): Promise<Link[]> {
    return this.presenter.links(await this.listLinks.execute(user.userId), user.userId);
  }

  @Get(':id')
  async get(@CurrentUser() user: AuthUser, @Param('id', LinkId) id: string, @ReqLocale() locale: Locale): Promise<Link> {
    const link = await this.presenter.link(await this.getLink.execute(id, user.userId), user.userId);
    // Onglet « Le lien » : habitudes tenues tous les deux (spéc §25), si chacun les montre (`Audience`).
    const shared = (await this.sharing.sharedWith(user.userId, [link.other.id])).get(link.other.id);
    const vision = await this.together(user.userId, link.other.id, locale);
    return { ...link, ...(shared ? { sharedHabits: shared } : {}), ...vision };
  }

  /**
   * « Vous deux » (W-C6) : la compatibilité de vos deux visions et son explication (3 points communs, 1 différence),
   * telles que la présentation les donnait ; rien si l'une des deux visions est trop peu connue (jamais un chiffre seul).
   */
  private async together(userId: string, otherId: string, locale: Locale): Promise<Pick<Link, 'compatibility' | 'explanation'>> {
    const [me, other] = await Promise.all([this.profiles.findById(userId), this.profiles.findById(otherId)]);
    if (!me || !other) return {};
    const c = (await this.matchmaker.explainFor(await this.matchmaker.seeker(me), [other])).get(other.id);
    return c ? { compatibility: c.score, explanation: toExplanation(c, other.displayName, locale) } : {};
  }

  @Delete(':id')
  @RateLimit('write')
  async archive(@CurrentUser() user: AuthUser, @Param('id', LinkId) id: string): Promise<{ ok: true }> {
    await this.archiveLink.execute(id, user.userId);
    return { ok: true };
  }

  @Get(':id/messages')
  async messages(@CurrentUser() user: AuthUser, @Param('id', LinkId) id: string, @Query('before', Before) before?: string): Promise<MessagesPage> {
    const page = await this.listMessages.execute(id, user.userId, before ? new Date(before).toISOString() : null);
    return { messages: await this.presenter.messagesFor(page.link, page.messages, user.userId), nextBefore: page.nextBefore };
  }

  @Post(':id/messages')
  @RateLimit('message')
  async send(
    @CurrentUser() user: AuthUser,
    @Param('id', LinkId) id: string,
    @Body(new ZodPipe(SendMessageBody)) body: z.infer<typeof SendMessageBody>,
  ): Promise<LinkAction> {
    // Envoi optimiste : un réessai avec le même `clientId` rend la première réponse, sans écrire deux fois.
    return this.idempotency.once(`link:${user.userId}:${id}`, body.clientId, async () => {
      // Filtre des contenus (audit B6) : une violation nette n'est jamais écrite ; un cas limite est signalé après coup.
      const screened = await this.filter.screenMessage({ userId: user.userId, linkId: id, text: body.body });
      const result = await this.sendMessage.execute({ linkId: id, userId: user.userId, body: body.body, tone: body.tone });
      await this.filter.afterMessage({ userId: user.userId, linkId: id, text: body.body, screened, written: result.messages });
      // Compte de revue d'Apple : la personne fictive répond (rien pour un vrai lien).
      this.review?.afterUserMessage(id, user.userId);
      return this.action(result, user.userId);
    });
  }

  @Post(':id/read')
  async read(@CurrentUser() user: AuthUser, @Param('id', LinkId) id: string): Promise<{ ok: true }> {
    await this.markRead.execute(id, user.userId);
    return { ok: true };
  }

  @Post(':id/revive')
  @RateLimit('write')
  async revive(@CurrentUser() user: AuthUser, @Param('id', LinkId) id: string): Promise<LinkAction> {
    return this.action(await this.reviveLink.execute(id, user.userId), user.userId);
  }

  @Get(':id/memories')
  async memories(@CurrentUser() user: AuthUser, @Param('id', LinkId) id: string): Promise<Memories> {
    const result = await this.getMemories.execute(id, user.userId);
    const sign = (path: string | null): Promise<string | null> => (path ? this.storage.signedUrl(path, MEDIA_URL_SECONDS) : Promise.resolve(null));
    const photos = await Promise.all(
      result.photos.map(async (d) => ({ day: d.day, myPhotoUrl: await sign(d.myPath), theirPhotoUrl: await sign(d.theirPath) })),
    );
    return { milestones: result.milestones, photos, stats: { ...result.stats, photos: result.photoCount }, days: photos };
  }

  private async action(result: LinkActionResult, viewerId: string): Promise<LinkAction> {
    const [link, messages] = await Promise.all([
      this.presenter.link(result.link, viewerId),
      this.presenter.messagesFor(result.link, result.messages, viewerId),
    ]);
    return { link, messages };
  }
}
