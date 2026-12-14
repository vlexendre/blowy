import { Body, Controller, Delete, Get, HttpCode, Inject, Post, Put, Query } from '@nestjs/common';
import {
  ChosenCityZ,
  LocationBody,
  type LocationStatus,
  type MapDto,
  MapQuery,
  type VisionProfileDto,
  type VisionTest,
  VisionTestBody,
  type VisionPreview,
} from '@blowy/contract';
import { type Locale, visionText } from '@blowy/content';
import { ReqLocale } from '../../../shared/locale';
import { axisConfidences, shapeOf, starsForAnswers } from '@blowy/domain';
import type { z } from 'zod';
import type { AuthUser } from '../../../integrations/auth/ports';
import { CurrentUser, Public } from '../../../shared/auth.guard';
import { RateLimit } from '../../../shared/user-rate-limit';
import { ZodPipe } from '../../../shared/zod.pipe';
import { AvatarBlurs, type BlurredFaces, NO_BLURRED_FACES, faceOf } from '../../me/application/avatar-blurs';
import { toPerson } from '../../me/interface/person.presenter';
import { moodForShape } from '../../pets/application/pet-catch-up';
import { toPublicPet } from '../../pets/interface/pet.presenter';
import { GetMap, type MapResult } from '../application/get-map.usecase';
import { type LocationState, Locations } from '../application/locations';
import { MyVision } from '../application/vision.usecases';
import { toExplanation, toLocationStatus, toVisionProfile, toVisionTest } from './vision.presenter';

const status = (s: LocationState): LocationStatus => toLocationStatus(s.profile, s.place, s.plus);

const latLng = (p: { lat: number; lng: number }) => ({ latitude: p.lat, longitude: p.lng });

const pinPerson = (p: MapResult['pins'][number], faces: BlurredFaces) => {
  const { face, avatarUrl } = faceOf(faces, p.profile.id);
  return toPerson(p.profile, toPublicPet(p.pet, moodForShape(shapeOf(p.pet.needs))), face, avatarUrl);
};

export const toMapDto = (r: MapResult, locale: Locale = 'fr', faces: BlurredFaces = NO_BLURRED_FACES): MapDto => ({
  status: r.status,
  message: r.status === 'no_location' ? visionText.in(locale).map.noLocation : null,
  scope: r.scope,
  center: r.center ? latLng(r.center) : null,
  radiusKm: r.radiusKm,
  pins: r.pins.map((p) => ({
    // Sur la carte, personne n'a de lien noué avec toi (les liens n'ont pas d'épingle) : jamais la photo d'origine
    // (décision 7, docs/ADA-2027.md : gratuit ou Minimoa+), seulement la vignette très floue faite par le serveur, ou le
    // minimoa tant qu'elle n'existe pas. Et l'activité du jour.
    user: pinPerson(p, faces),
    activeToday: p.activeToday,
    position: latLng(p.match.shown),
    compatibility: p.match.score,
    explanation: toExplanation(p.match, p.profile.displayName, locale),
    relation: p.relation.kind,
    encounterId: p.relation.kind === 'waved_you' ? p.relation.encounterId : null,
  })),
  beyond: { count: r.beyond.count, strong: r.beyond.strong, label: visionText.in(locale).map.beyond(r.beyond.count), blurred: r.beyond.blurred.map(latLng) },
  ...(r.everyone
    ? {
        everyone: r.everyone.map((e) => ({
          ...(e.profile && e.pet ? { user: toPerson(e.profile, toPublicPet(e.pet, moodForShape(shapeOf(e.pet.needs))), faceOf(faces, e.profile.id).face, faceOf(faces, e.profile.id).avatarUrl) } : {}),
          position: latLng(e.position),
          species: e.species,
          compatible: e.compatible,
          relation: e.relation,
        })),
      }
    : {}),
  ...(r.around ? { around: { count: r.around.count, label: visionText.in(locale).map.around(r.around.count), blurred: r.around.blurred.map(latLng), ...(r.around.species ? { species: r.around.species } : {}) } } : {}),
  discreet: r.discreet,
  canChangeCity: r.canChangeCity,
});

@Controller('v1')
export class VisionController {
  constructor(
    @Inject(MyVision) private readonly vision: MyVision,
    @Inject(Locations) private readonly locations: Locations,
    @Inject(GetMap) private readonly getMap: GetMap,
    @Inject(AvatarBlurs) private readonly blurs: AvatarBlurs,
  ) {}

  /** Public : le test se passe avant la connexion (les réponses partent avec l'inscription). */
  @Public()
  @Get('vision/test')
  test(@ReqLocale() locale: Locale): VisionTest {
    return toVisionTest(locale);
  }

  @RateLimit('write')
  @Post('vision/test')
  async retake(
    @CurrentUser() user: AuthUser,
    @Body(new ZodPipe(VisionTestBody)) body: z.infer<typeof VisionTestBody>,
    @ReqLocale() locale: Locale,
  ): Promise<VisionProfileDto> {
    // W-B5b : 3 étoiles par réponse du test repassé.
    return { ...toVisionProfile(await this.vision.retakeTest(user.userId, body.answers), locale), starsEarned: starsForAnswers(body.answers.length) };
  }

  /** Aperçu du test repassé, au fil des réponses (W-A3 : « Ta vision se précise ») ; rien n'est enregistré. */
  @RateLimit('write')
  @Post('vision/test/preview')
  @HttpCode(200)
  async preview(@CurrentUser() user: AuthUser, @Body(new ZodPipe(VisionTestBody)) body: z.infer<typeof VisionTestBody>): Promise<VisionPreview> {
    const { before, after } = await this.vision.previewTest(user.userId, body.answers);
    return { before: axisConfidences(before), after: axisConfidences(after) };
  }

  @Get('vision')
  async mine(@CurrentUser() user: AuthUser, @ReqLocale() locale: Locale): Promise<VisionProfileDto> {
    return toVisionProfile(await this.vision.get(user.userId), locale);
  }

  @RateLimit('write')
  @Post('me/location')
  async locate(@CurrentUser() user: AuthUser, @Body(new ZodPipe(LocationBody)) body: z.infer<typeof LocationBody>): Promise<LocationStatus> {
    return status(await this.locations.record(user.userId, { lat: body.latitude, lng: body.longitude }, body.consent === true));
  }

  @RateLimit('write')
  @Delete('me/location')
  async forget(@CurrentUser() user: AuthUser): Promise<LocationStatus> {
    return status(await this.locations.forget(user.userId));
  }

  @RateLimit('write')
  @Put('me/city')
  async chooseCity(@CurrentUser() user: AuthUser, @Body(new ZodPipe(ChosenCityZ)) body: z.infer<typeof ChosenCityZ>): Promise<LocationStatus> {
    return status(await this.locations.chooseCity(user.userId, { label: body.label, lat: body.latitude, lng: body.longitude }));
  }

  /** Zone choisie à la main, sans localisation (gratuit ; une fois tous les 30 jours sans Minimoa+). */
  @RateLimit('write')
  @Put('me/area')
  async chooseArea(@CurrentUser() user: AuthUser, @Body(new ZodPipe(ChosenCityZ)) body: z.infer<typeof ChosenCityZ>): Promise<LocationStatus> {
    return status(await this.locations.chooseArea(user.userId, { label: body.label, lat: body.latitude, lng: body.longitude }));
  }

  @RateLimit('write')
  @Delete('me/city')
  async clearCity(@CurrentUser() user: AuthUser): Promise<LocationStatus> {
    return status(await this.locations.clearCity(user.userId));
  }

  @Get('map')
  async map(@CurrentUser() user: AuthUser, @Query(new ZodPipe(MapQuery)) query: z.infer<typeof MapQuery>, @ReqLocale() locale: Locale): Promise<MapDto> {
    const map = await this.getMap.execute(user.userId, query);
    return toMapDto(map, locale, await this.blurs.urls([...map.pins.map((p) => p.profile), ...(map.everyone ?? []).flatMap((e) => (e.profile ? [e.profile] : []))]));
  }
}
