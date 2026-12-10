/**
 * Contrat « Plans » (docs/adr/0001-plans.md §2). Tout par ajout : routes neuves, schémas neufs, champs facultatifs sur
 * l'existant (`MeZ.plans`, `OnboardBody.tastes`, `LinkZ.originPlan`, `ReportBody.planId`). Les anciennes builds
 * n'appellent aucune de ces routes et ne reçoivent aucune de ces formes.
 *
 * Règles de forme, à tenir par l'API :
 * - aucune réponse ne porte un genre ni la raison d'une attente ;
 * - avant confirmation de ma place : ni nom, ni voie, ni point du lieu (`venue` null), ni prénom d'autrui (sauf celui
 *   de qui pose), visages flous ;
 * - les nombres (`tour`, `seatsTaken`, compteurs) sont réels.
 *
 * `FaceZ`, `PublicPetZ` et `OkZ` viennent de `../index` : l'import est circulaire, ils sont donc lus au premier usage
 * (`z.lazy`), comme dans `groupes.ts`.
 */
import {
  DISTANCE_BANDS,
  PLACE_KINDS,
  PLAN_CAPACITY_MAX,
  PLAN_CAPACITY_MIN,
  PLAN_CITIES,
  PLAN_DAY_CHOICES,
  PLAN_FEELINGS,
  PLAN_MOMENTS,
  PLAN_STATUSES,
  PLAN_TITLE_MAX,
  PLAN_TITLE_MIN,
  TASTE_QUESTIONS,
} from '@blowy/domain';
import { z } from 'zod';
import { FaceZ, PublicPetZ } from '../index';
import { LatLngZ } from './vision';

const Id = z.string().uuid();
const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const Iso = z.string();
const count = z.number().int().min(0);
const Face = z.lazy(() => FaceZ);
const Pet = z.lazy(() => PublicPetZ);

// ── Briques ──────────────────────────────────────────────────────────────────
export const PlanCityZ = z.enum(PLAN_CITIES);
/**
 * Une ville quelconque (commune, slug : `paris`, `saint-etienne`) : les villes s'ouvrent par réglage (`open_cities`).
 * Les champs `PlanCityZ` d'avant restent, limités aux cinq villes de lancement (anciennes builds).
 */
export const CityIdZ = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(60);
/** Une ville ouverte, telle que l'app la montre. */
export const OpenCityChoiceZ = z.object({
  id: z.string(),
  name: z.string(),
  mine: z.boolean(),
  /** Voir, poser, rejoindre : sa ville toujours, les autres avec Minimoa+. */
  open: z.boolean(),
  /** Centre de la ville, arrondi à 0,01° (~1 km) : l'état « hors ville » la situe. Absent : ancienne API. */
  center: LatLngZ.optional(),
});
export const PlaceKindZ = z.enum(PLACE_KINDS);
export const DistanceBandZ = z.enum(DISTANCE_BANDS);
export const PlanMomentZ = z.enum(PLAN_MOMENTS);
export const PlanDayChoiceZ = z.enum(PLAN_DAY_CHOICES);
export const PlanStatusZ = z.enum(PLAN_STATUSES);
export const PlanFeelingZ = z.enum(PLAN_FEELINGS);
/** Ma place à ce plan : aucune, en attente (sans raison), confirmée, ou c'est mon plan. */
export const MY_SEATS = ['none', 'pending', 'confirmed', 'host'] as const;
export const MySeatZ = z.enum(MY_SEATS);
export type MySeat = z.infer<typeof MySeatZ>;

/** Lieu tel que montré avant confirmation : son type et une bande de distance, rien d'autre. */
export const PlanPlaceHintZ = z.object({ kind: PlaceKindZ, band: DistanceBandZ });

// ── Cartes et fiche ──────────────────────────────────────────────────────────
/** Un plan sur la carte et dans la liste du Quartier. */
export const PlanCardZ = z.object({
  id: Id,
  title: z.string(),
  startsAt: Iso,
  moment: PlanMomentZ,
  place: PlanPlaceHintZ,
  /** Épingle : `shownPosition(lieu, plan.id)`, maille de 600 m décalée de façon stable ; jamais le point du lieu. */
  spot: LatLngZ,
  /** Places prises (en attente ou confirmées, qui pose comprise). */
  seatsTaken: count,
  capacity: z.number().int().min(PLAN_CAPACITY_MIN).max(PLAN_CAPACITY_MAX),
  womenOnly: z.boolean(),
  /** Mis en avant par le minimoa (lot 2 ; toujours faux avant). */
  featured: z.boolean(),
  /** Minimoa de qui pose (médaillon de l'épingle). */
  hostPet: Pet,
  /**
   * La pile de visages des places actives, par ordre d'arrivée : visage (flou, sauf règles de `PlanSeatZ`), son adresse
   * et le minimoa ; jamais de prénom ni d'identifiant.
   */
  faces: z.array(z.object({ face: Face, avatarUrl: z.string().nullable(), pet: Pet })).optional(),
});
export type PlanCard = z.infer<typeof PlanCardZ>;

/**
 * Une place à la tablée. `key` : opaque, stable pour ce plan (ni identifiant ni rang). `userId` et `displayName`
 * seulement entre places confirmées du même plan (le prénom de qui pose est toujours donné).
 */
export const PlanSeatZ = z.object({
  key: z.string(),
  host: z.boolean(),
  me: z.boolean(),
  face: Face,
  /** Photo nette (`face` = clear) ou vignette floue (`blurred`) ; null si cachée. */
  avatarUrl: z.string().nullable(),
  pet: Pet,
  userId: Id.nullable(),
  displayName: z.string().nullable(),
});
export type PlanSeat = z.infer<typeof PlanSeatZ>;

/** Le lieu en clair : seulement pour une place confirmée (et pour qui pose, qui connaît son lieu). */
export const PlanVenueZ = z.object({
  name: z.string(),
  kind: PlaceKindZ,
  /** Voie sans numéro. */
  street: z.string().nullable(),
  point: LatLngZ,
  /** « © les contributeurs d’OpenStreetMap » pour un lieu issu d'OpenStreetMap (licence ODbL), à afficher avec lui. */
  attribution: z.string().nullable().optional(),
});
export type PlanVenue = z.infer<typeof PlanVenueZ>;

/** Fiche d'un plan (`GET /v1/plans/:id`, et réponse des gestes). */
export const PlanDetailZ = PlanCardZ.extend({
  status: PlanStatusZ,
  my: MySeatZ,
  seats: z.array(PlanSeatZ),
  /** null tant que ma place n'est pas confirmée (sauf pour qui pose). */
  venue: PlanVenueZ.nullable(),
  /** « Pourquoi Nino te le montre » (une phrase née d'un fait), null sinon. */
  why: z.string().nullable(),
  /** L'histoire de la tablée : au plus trois phrases (lot 2 ; vide avant). */
  story: z.array(z.string()).max(3),
  /**
   * Les mêmes faits que `story`, écrits sans aucun prénom (« 2 personnes de cette table… »), pour la carte partagée
   * (`V7-Histoire`). Place confirmée d'un plan confirmé seulement ; absent ou vide sinon.
   */
  storyShared: z.array(z.string()).max(3).optional(),
  /** La tournée (qui pose seulement) : nombres réels de personnes à qui le plan a été montré, et parties. */
  tour: z.object({ shown: count, joined: count }).nullable(),
  /** Chat du plan, pour une place confirmée : quand il s'efface, combien de non lus. */
  chat: z.object({ erasesAt: Iso, unread: count }).nullable(),
  /** Lien de partage (`minimoa.app/p/<code>`), null si le plan ne se partage pas. */
  shareUrl: z.string().nullable(),
  /**
   * Plan d'une autre ville que la mienne, sans Minimoa+ (ouvert par un lien partagé) : la fiche se lit, mais s'asseoir
   * demande Minimoa+ (« Avec Minimoa+ » au lieu de « J’en suis »). Absent : faux.
   */
  plusRequired: z.boolean().optional(),
  /** Seuil de confirmation figé à la pose : 2 (« dès qu’une personne dit oui ») ou 3 (« dès deux personnes »). */
  minTable: z.union([z.literal(2), z.literal(3)]).optional(),
  /**
   * D9 · Minimoa+ montrerait-il un visage de plus ici ? 1 si au moins une place confirmée (hors qui pose, hors moi)
   * deviendrait nette, sinon 0 (déjà Minimoa+, lendemain, rien à gagner). Jamais un compte exact : aucun indice sur une
   * place en attente. L'app n'affiche « Voir les visages » que si > 0.
   */
  plusFaces: count.optional(),
});
export type PlanDetail = z.infer<typeof PlanDetailZ>;

/** Un de mes plans (Quartier, « Plans en cours » de Chats). */
export const MyPlanZ = PlanCardZ.extend({
  status: PlanStatusZ,
  my: MySeatZ,
  /** Dernier message du chat (place confirmée seulement) : prénom de l'auteur (null pour le minimoa ou le service). */
  lastMessage: z.object({ authorName: z.string().nullable(), body: z.string(), at: Iso }).nullable(),
  unread: count,
});
export type MyPlan = z.infer<typeof MyPlanZ>;

// ── Quartier ─────────────────────────────────────────────────────────────────
export const PlansQuery = z.object({
  moment: PlanMomentZ.optional(),
  /** Une autre ville que la sienne (Minimoa+) ; absente : sa ville. */
  city: PlanCityZ.optional(),
  /** Une ville ouverte quelconque (prévaut sur `city`). */
  cityId: CityIdZ.optional(),
});
export type PlansQuery = z.infer<typeof PlansQuery>;

export const PlanCityChoiceZ = z.object({
  id: PlanCityZ,
  name: z.string(),
  mine: z.boolean(),
  /** Voir, poser, rejoindre : sa ville toujours, les autres avec Minimoa+. */
  open: z.boolean(),
});

/** `GET /v1/plans` : l'accueil Quartier. */
export const PlansHomeZ = z.object({
  city: PlanCityZ,
  /** Faux quand la position réelle est hors des villes ouvertes (« Minimoa n’est pas encore dans ta ville. »). */
  cityOpen: z.boolean(),
  cities: z.array(PlanCityChoiceZ),
  /** La ville montrée (une ville ouverte quelconque) et son nom ; `city` garde la plus proche des cinq. Absent : ancienne API. */
  cityId: z.string().optional(),
  cityName: z.string().optional(),
  /** Toutes les villes ouvertes (au lieu des cinq de `cities`). Absent : ancienne API. */
  openCities: z.array(OpenCityChoiceZ).optional(),
  zone: z.object({ id: z.string(), name: z.string() }),
  moment: PlanMomentZ,
  counts: z.object({ tonight: count, weekend: count }),
  /** Plan mis en avant et la phrase du minimoa (lot 2) ; null sinon. */
  featured: z.object({ plan: PlanCardZ, line: z.string() }).nullable(),
  plans: z.array(PlanCardZ),
  mine: z.array(MyPlanZ),
  /**
   * Inscrits de ma zone visibles sur la carte (réel, arrondi au multiple de 5 inférieur : « Nino préviendra les
   * 10 voisins inscrits. ») ; null sous 5, pour ne désigner personne. Absent : pas de zone.
   */
  neighbors: count.nullable().optional(),
});
export type PlansHome = z.infer<typeof PlansHomeZ>;

/** `GET /v1/plans/mine` : « Plans en cours ». */
export const MyPlansZ = z.object({ plans: z.array(MyPlanZ) });
export type MyPlans = z.infer<typeof MyPlansZ>;

// ── Poser ────────────────────────────────────────────────────────────────────
/** Heure locale du lieu, « 20:30 ». */
export const PlanTimeZ = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const PosePlanBody = z.object({
  title: z.string().trim().min(PLAN_TITLE_MIN).max(PLAN_TITLE_MAX),
  day: PlanDayChoiceZ,
  time: PlanTimeZ,
  placeId: Id,
  capacity: z.number().int().min(PLAN_CAPACITY_MIN).max(PLAN_CAPACITY_MAX),
  /** « Entre filles » (montré aux femmes et aux personnes non binaires seulement) ; absent : non. */
  womenOnly: z.boolean().optional(),
});
export type PosePlanBody = z.infer<typeof PosePlanBody>;

// ── Chat du plan ─────────────────────────────────────────────────────────────
export const PLAN_MESSAGE_AUTHOR_VIEWS = ['me', 'other', 'pet', 'system'] as const;
export const PlanMessageZ = z.object({
  id: Id,
  author: z.enum(PLAN_MESSAGE_AUTHOR_VIEWS),
  /** Prénom de l'auteur (place confirmée), nom du minimoa, ou null (service). */
  authorName: z.string().nullable(),
  /** Place de l'auteur dans `seats` (même `key`), null pour le minimoa ou le service. */
  seatKey: z.string().nullable(),
  kind: z.enum(['text', 'event']),
  /** Texte, ou phrase de l'événement écrite dans la langue de la requête (« Tom s’assoit à la table. »). */
  body: z.string(),
  createdAt: Iso,
  /** Clé d'idempotence de l'envoi, rendue à son auteur seulement. */
  clientId: Id.optional(),
});
export type PlanMessage = z.infer<typeof PlanMessageZ>;

export const PlanMessagesQuery = z.object({ before: Iso.optional() });
export type PlanMessagesQuery = z.infer<typeof PlanMessagesQuery>;
export const PlanMessagesZ = z.object({
  /** Du plus récent au plus ancien. */
  messages: z.array(PlanMessageZ),
  /** Suite : `before` à renvoyer, null s'il n'y a rien de plus ancien. */
  nextBefore: Iso.nullable(),
  erasesAt: Iso,
  /** Vrai une fois effacé (écran `efface`) : plus de messages ni de champ. */
  closed: z.boolean(),
});
export type PlanMessages = z.infer<typeof PlanMessagesZ>;
/** `clientId` : clé d'idempotence (même rôle que dans `SendMessageBody`). */
export const SendPlanMessageBody = z.object({ body: z.string().trim().min(1).max(2000), clientId: Id.optional() });
export type SendPlanMessageBody = z.infer<typeof SendPlanMessageBody>;

// ── Le lendemain ─────────────────────────────────────────────────────────────
/** Une personne croisée (place confirmée) : à qui dire bonjour. */
export const PlanAfterPersonZ = z.object({
  userId: Id,
  displayName: z.string(),
  avatarUrl: z.string().nullable(),
  pet: Pet,
  /** Mon bonjour est parti (jamais : le sien vers moi). */
  helloSent: z.boolean(),
  /** Bonjour mutuel : le lien (né de ce plan, ou déjà là) ; absent sinon. Ouvre le chat dans Chats. */
  linkId: Id.optional(),
});
export const PlanAfterZ = z.object({
  plan: z.object({ id: Id, title: z.string(), localDay: Day, kind: PlaceKindZ }),
  /** Mon ressenti, null tant que je n'ai pas répondu. */
  feeling: PlanFeelingZ.nullable(),
  people: z.array(PlanAfterPersonZ),
  /** Faux quand la feuille du lendemain est fermée. */
  open: z.boolean(),
});
export type PlanAfter = z.infer<typeof PlanAfterZ>;
export const PlanAfterBody = z.object({
  feeling: PlanFeelingZ.optional(),
  /** Personnes à qui dire bonjour (places confirmées du même plan). Idempotent. */
  hellos: z.array(Id).max(PLAN_CAPACITY_MAX - 1).optional(),
});
export type PlanAfterBody = z.infer<typeof PlanAfterBody>;

// ── Lieux ────────────────────────────────────────────────────────────────────
export const PlacesQuery = z.object({
  /** Zone autour de laquelle chercher (`quartiers.ts`) ; absente : la mienne. */
  near: z.string().max(20).optional(),
  q: z.string().trim().max(60).optional(),
});
export type PlacesQuery = z.infer<typeof PlacesQuery>;
/** Un lieu de la liste, vu par qui pose (qui connaît son lieu) : nom, type, voie, bande. */
export const PlaceItemZ = z.object({
  id: Id,
  name: z.string(),
  kind: PlaceKindZ,
  street: z.string().nullable(),
  band: DistanceBandZ,
  /** 2 ou 3 selon le type de lieu, pour un début avant 22 h (« Confirmé dès 3 »). */
  minTable: z.union([z.literal(2), z.literal(3)]),
});
export type PlaceItem = z.infer<typeof PlaceItemZ>;
export const PlacesZ = z.object({
  places: z.array(PlaceItemZ),
  /** « © les contributeurs d’OpenStreetMap » si un lieu de la liste en vient (licence ODbL) : à afficher sous la liste. */
  attribution: z.string().nullable().optional(),
});

/**
 * « Proposer un lieu » (`POST /v1/places/proposals`) : un lieu public qui manque à la liste. Toujours relu à la main
 * avant d'être proposé à quiconque ; refusé tout de suite s'il ressemble à un domicile (texte, ou point à moins de
 * 250 m de ta zone de domicile) ou s'il est hors de ta ville ; trois par jour au plus.
 */
export const PlaceProposalBody = z.object({
  name: z.string().trim().min(2).max(80),
  kind: PlaceKindZ,
  street: z.string().trim().min(2).max(120).optional(),
  point: LatLngZ,
  note: z.string().trim().max(200).optional(),
  /**
   * Code postal du lieu (5 chiffres) : nécessaire hors des quartiers de la liste (une ville ouverte ailleurs), pour sa
   * zone (`cp-38000`), comme l'import. Absent là-bas : refus « postcode ».
   */
  postcode: z.string().regex(/^\d{5}$/).optional(),
});
export type PlaceProposalBody = z.infer<typeof PlaceProposalBody>;
export const PlaceProposalZ = z.object({ id: Id, status: z.literal('draft') });
export type PlaceProposal = z.infer<typeof PlaceProposalZ>;
export type Places = z.infer<typeof PlacesZ>;

// ── Les cinq questions ───────────────────────────────────────────────────────
const choice = <T extends readonly [string, ...string[]]>(values: T) => z.enum(values);
/** Réponses aux cinq questions de l'inscription (toutes obligatoires si l'objet est envoyé). */
export const TastesAnswersZ = z.object({
  envie: choice(TASTE_QUESTIONS.envie),
  table: choice(TASTE_QUESTIONS.table),
  quartier: choice(TASTE_QUESTIONS.quartier),
  curiosite: choice(TASTE_QUESTIONS.curiosite),
  fin: choice(TASTE_QUESTIONS.fin),
});
export type TastesAnswers = z.infer<typeof TastesAnswersZ>;

/** Une question (texte dans la langue de la requête) et ses deux choix. */
export const TasteQuestionZ = z.object({
  id: z.string(),
  text: z.string(),
  choices: z.array(z.object({ id: z.string(), label: z.string(), hint: z.string().nullable() })).min(2),
});
export type TasteQuestion = z.infer<typeof TasteQuestionZ>;
export const TastesZ = z.object({
  questions: z.array(TasteQuestionZ),
  /** Mes réponses, par question. */
  answers: z.record(z.string(), z.string()),
  /** Les cinq questions ont une réponse. */
  done: z.boolean(),
  /** La question du jour (facultative, lot 2) ; null sinon. */
  daily: TasteQuestionZ.nullable(),
  /** « Ce que Nino sait de toi » : puces écrites depuis les réponses. */
  summary: z.array(z.string()),
});
export type Tastes = z.infer<typeof TastesZ>;
const TasteAnswerZ = z.object({ questionId: z.string().regex(/^[a-z0-9_]{1,40}$/), choice: z.string().regex(/^[a-z0-9_]{1,40}$/) });
export const TastesBody = z.object({ answers: z.array(TasteAnswerZ).min(1).max(6) });
export type TastesBody = z.infer<typeof TastesBody>;

// ── Page web d'un plan partagé ───────────────────────────────────────────────
/** Ni visage, ni prénom, ni lieu : titre, moment, type de lieu, zone, places, minimoas. */
export const PublicPlanZ = z.object({
  title: z.string(),
  startsAt: Iso,
  localDay: Day,
  moment: PlanMomentZ.nullable(),
  kind: PlaceKindZ,
  zone: z.object({ id: z.string(), name: z.string() }),
  seatsTaken: count,
  capacity: z.number().int().min(PLAN_CAPACITY_MIN).max(PLAN_CAPACITY_MAX),
  pets: z.array(Pet),
  /** Faux une fois le plan passé, annulé ou retiré : la page le dit sans rien montrer de plus. */
  open: z.boolean(),
});
export type PublicPlan = z.infer<typeof PublicPlanZ>;

/**
 * D8 · Aperçu avant la connexion (V7-Apercu, public, sans compte) : la ville choisie (ou celle du point), sinon rien.
 * `latitude`/`longitude` : seulement pour choisir la ville et le quartier, jamais gardés.
 */
export const PlansPreviewQuery = z.object({
  city: PlanCityZ.optional(),
  /** Une ville ouverte quelconque (prévaut sur `city`). */
  cityId: CityIdZ.optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
});
export type PlansPreviewQuery = z.infer<typeof PlansPreviewQuery>;
export const PlansPreviewZ = z.object({
  /** La ville de l'aperçu ; null hors des villes ouvertes (« Minimoa n’est pas encore dans ta ville »). Hors des cinq : la plus proche des cinq. */
  city: z.object({ id: PlanCityZ, name: z.string() }).nullable(),
  /** La ville ouverte de l'aperçu (quelconque) ; null hors des villes ouvertes. Absent : ancienne API. */
  openCity: z.object({ id: z.string(), name: z.string(), center: LatLngZ.optional() }).nullable().optional(),
  /** Toutes les villes ouvertes et leur centre arrondi (état « hors ville »). Absent : ancienne API. */
  openCities: z.array(z.object({ id: z.string(), name: z.string(), center: LatLngZ })).optional(),
  /** Le quartier du point, s'il est connu (« Ce soir, dans le Marais »). */
  zone: z.object({ id: z.string(), name: z.string() }).nullable(),
  /** Nombre réel de plans ouverts à venir de la ville montrables publiquement ; 0 : état vide honnête. */
  count: count,
  /** Trois au plus, les plus proches dans le temps (ceux du quartier d'abord) : ni prénom, ni visage, ni lieu. */
  plans: z.array(PublicPlanZ).max(3),
});
export type PlansPreview = z.infer<typeof PlansPreviewZ>;

/** D10 · Un plan retrouvé par son code de partage (connecté) : son identifiant, seulement s'il est visible pour moi. */
export const PlanByCodeZ = z.object({ planId: Id });
export type PlanByCode = z.infer<typeof PlanByCodeZ>;

// ── Ajouts à l'existant ──────────────────────────────────────────────────────
/** `MeZ.plans` : ce qu'il faut pour entrer dans Plans (photo, « Tu es », questions) et les limites du moment. */
export const MePlansZ = z.object({
  /** Photo prise sur le moment et contrôlée (verdict `ok`) ; null : pas encore (ni poser, ni s'asseoir). */
  photoVerifiedAt: Iso.nullable(),
  /** « Tu es » répondu. */
  genderSetAt: Iso.nullable(),
  tastesDone: z.boolean(),
  limits: z.object({
    /** Rythme des plans posés : un par semaine (gratuit) ou par jour (Minimoa+). */
    posePer: z.enum(['week', 'day']),
    canPose: z.boolean(),
    /** Prochain jour où poser redevient possible (écran `limite`), null si c'est possible. */
    poseNextOn: Day.nullable(),
    seatsPerPlanDay: count,
  }),
});
export type MePlans = z.infer<typeof MePlansZ>;
/** `LinkZ.originPlan` : « Rencontrés au plan de jeudi ». */
export const LinkOriginPlanZ = z.object({ planId: Id, localDay: Day });

/** Bloquer depuis une tablée : la place visée (`PlanSeatZ.key`) ; le serveur retrouve la personne, rien n'est révélé. */
export const PlanBlockBody = z.object({ seatKey: z.string().min(8).max(40) });
export type PlanBlockBody = z.infer<typeof PlanBlockBody>;

// ── Souvenirs et « Le mois du quartier » (maquette §3.10, §3.11) ──────────────
/**
 * Un souvenir : un plan qui a eu lieu, où ma place était confirmée. Partageable tel quel : ni prénom, ni visage, ni lieu
 * (le type de lieu seulement) ; les minimoas des autres par leur espèce seule.
 */
export const PlanSouvenirZ = z.object({
  planId: Id,
  localDay: Day,
  title: z.string(),
  kind: PlaceKindZ,
  /** Places confirmées (moi compris). */
  table: count,
  pets: z.array(Pet),
  /** « 5 inconnus, 0 silence gênant (d’après Nino). » : les autres minimoas montrés (ni moi, ni une place cachée). */
  line: z.string(),
  /** Liens nés de ce plan et encore là (« Ce qu’il en reste : 2 liens »). */
  links: count,
});
export type PlanSouvenir = z.infer<typeof PlanSouvenirZ>;
export const PlanSouvenirsZ = z.object({ items: z.array(PlanSouvenirZ) });
export type PlanSouvenirs = z.infer<typeof PlanSouvenirsZ>;

/** `GET /v1/plans/recap?month=2027-03` (défaut : le mois dernier). */
export const PlanRecapQuery = z.object({ month: z.string().regex(/^\d{4}-\d{2}$/).optional() });
export type PlanRecapQuery = z.infer<typeof PlanRecapQuery>;
/** « Le mois du quartier » : chiffres agrégés de ma zone, jamais une personne ; null sous 20 plans dans le mois. */
export const PlanRecapZ = z.object({
  month: z.string(),
  /** « mars », dans la langue de la requête. */
  monthLabel: z.string(),
  zone: z.object({ id: z.string(), name: z.string() }),
  posed: count,
  /** Part (%, arrondie vers le bas) des plans dans un lieu où l'on mange. */
  eatShare: z.number().int().min(0).max(100),
  /** Le titre du mois (relu par l'équipe), ou null. */
  titleOfMonth: z.string().nullable(),
  /** Moi ce mois-là : plans vécus, personnes croisées (distinctes), liens nés de ces plans et encore là. */
  me: z.object({ plans: count, strangers: count, stayed: count }),
});
export type PlanRecap = z.infer<typeof PlanRecapZ>;
export const PlanRecapResultZ = z.object({ recap: PlanRecapZ.nullable() });
export type PlanRecapResult = z.infer<typeof PlanRecapResultZ>;

// ── Administration : « Lieux » (ADR §7) ───────────────────────────────────────
export const PlaceStatusZ = z.enum(['draft', 'listed', 'retired']);
export const AdminPlaceZ = z.object({
  id: Id,
  name: z.string(),
  kind: PlaceKindZ,
  street: z.string().nullable(),
  zoneId: z.string(),
  city: z.string(),
  /** Département (code INSEE) ; null pour une ancienne ligne. */
  departement: z.string().nullable().optional(),
  status: PlaceStatusZ,
  /** osm · team · ambassador · suggestion (« Proposer un lieu ») ; jamais qui l'a proposé. */
  source: z.string(),
  sourceRef: z.string().nullable(),
  point: LatLngZ,
  /** Mot de la personne qui l'a proposé. */
  note: z.string().nullable(),
  reviewedAt: z.string().nullable(),
  reviewedBy: z.string().nullable(),
  createdAt: z.string(),
});
export type AdminPlace = z.infer<typeof AdminPlaceZ>;
export const AdminPlacesZ = z.object({
  items: z.array(AdminPlaceZ),
  counts: z.object({ draft: count, listed: count, retired: count }),
});
export type AdminPlaces = z.infer<typeof AdminPlacesZ>;
export const AdminPlacesQuery = z
  .object({
    /** Une des cinq villes (anciens lecteurs) ; `cityId` la remplace. */
    city: PlanCityZ.optional(),
    cityId: CityIdZ.optional(),
    departement: z.string().regex(/^(?:0[1-9]|1[0-9]|2[1-9]|[3-8][0-9]|9[0-5]|2A|2B|97[1-6])$/).optional(),
    kind: PlaceKindZ.optional(),
    status: PlaceStatusZ.default('draft'),
    q: z.string().trim().max(60).optional(),
  })
  .refine((q) => !!(q.city || q.cityId || q.departement), { message: 'Choisis une ville ou un département', path: ['cityId'] });
export type AdminPlacesQuery = z.infer<typeof AdminPlacesQuery>;
/** Valider (« lieu public » confirmé, obligatoire) ou refuser, par lot. */
export const AdminPlaceReviewBody = z
  .object({ ids: z.array(Id).min(1).max(200), decision: z.enum(['list', 'retire']), publicPlace: z.boolean().optional() })
  .refine((b) => b.decision !== 'list' || b.publicPlace === true, { message: 'Confirme que c’est un lieu public', path: ['publicPlace'] });
export type AdminPlaceReviewBody = z.infer<typeof AdminPlaceReviewBody>;
export const AdminPlaceReviewResultZ = z.object({ ok: z.literal(true), changed: count });
export const AdminPlaceEditBody = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  kind: PlaceKindZ.optional(),
  street: z.string().trim().min(1).max(160).nullable().optional(),
});
export type AdminPlaceEditBody = z.infer<typeof AdminPlaceEditBody>;

// ── Administration : villes ouvertes (fondateur, 10/12) ──────────────────────
export const AdminCityZ = z.object({
  id: z.string(),
  name: z.string(),
  departement: z.string(),
  center: LatLngZ,
  radiusKm: z.number(),
  open: z.boolean(),
  openedAt: Iso.nullable(),
  /** E-mail de qui l'a ouverte (« lancement » pour les cinq villes). */
  openedBy: z.string().nullable(),
  /** Lieux de la ville par statut. */
  places: z.object({ draft: count, listed: count, retired: count }),
});
export const AdminCitiesZ = z.object({
  items: z.array(AdminCityZ),
  /** Communes qui ont des lieux mais pas encore de ligne de ville (à ouvrir), les plus riches en lieux validés d'abord. */
  candidates: z.array(z.object({ id: z.string(), departement: z.string().nullable(), listed: count, draft: count })),
});
export type AdminCities = z.infer<typeof AdminCitiesZ>;
export type AdminCity = z.infer<typeof AdminCityZ>;
/**
 * Ouvrir ou fermer une ville (confirmation obligatoire, journal `city_open` / `city_close`). Ouvrir une commune qui n'a
 * pas encore de ligne la crée : nom donné, centre et rayon tirés de ses lieux validés.
 */
export const AdminCityBody = z.object({
  open: z.boolean(),
  confirm: z.literal(true),
  /** Nom affiché (« Saint-Étienne ») ; obligatoire pour créer une ville. */
  name: z.string().trim().min(1).max(80).optional(),
});
export type AdminCityBody = z.infer<typeof AdminCityBody>;

// ── Administration : chiffres des plans (agrégés) ────────────────────────────
export const AdminPlanStatsQuery = z.object({ weeks: z.coerce.number().int().min(1).max(26).default(8) });
export const AdminPlanStatsRowZ = z.object({
  /** Lundi de la semaine. */
  week: Day,
  city: z.string(),
  posed: count,
  confirmed: count,
  /** Part des plans finis (hors en cours) qui ont été confirmés, 0 à 1 ; null sans plan fini. */
  confirmationRate: z.number().min(0).max(1).nullable(),
  tookPlace: count,
  cancelled: count,
  notEnough: count,
  removed: count,
});
export const AdminPlanStatsZ = z.object({
  rows: z.array(AdminPlanStatsRowZ),
  totals: AdminPlanStatsRowZ.omit({ week: true, city: true }),
  /** Vrai quand la lecture a atteint son plafond : chiffres partiels (ajout, revue globale M6). */
  partial: z.boolean().optional(),
});
export type AdminPlanStats = z.infer<typeof AdminPlanStatsZ>;

// ── Administration : « Titres à relire » (ADR §5, 4) ─────────────────────────
export const AdminPlanTitleZ = z.object({
  id: Id,
  title: z.string(),
  city: z.string(),
  zoneId: z.string(),
  startsAt: z.string(),
  status: z.string(),
  /** 0 à 100 : monte quand l'IA hésite. */
  risk: z.number().int().min(0).max(100),
  /** Signalements ouverts de ce plan. */
  reports: z.number().int().min(0),
  /** Masqué après deux signalements distincts, en attendant cette relecture. */
  hidden: z.boolean(),
  createdAt: z.string(),
});
export type AdminPlanTitle = z.infer<typeof AdminPlanTitleZ>;
export const AdminPlanTitlesZ = z.object({ items: z.array(AdminPlanTitleZ) });
export type AdminPlanTitles = z.infer<typeof AdminPlanTitlesZ>;
export const AdminPlanTitlesQuery = z.object({ city: z.string().max(20).optional() });
/** « C’est bon » ou « Retirer ». */
export const AdminPlanTitleDecisionBody = z.object({ decision: z.enum(['ok', 'remove']) });
export type AdminPlanTitleDecisionBody = z.infer<typeof AdminPlanTitleDecisionBody>;

// ── Routes ───────────────────────────────────────────────────────────────────
export const plansRoutes = {
  /** POST (`PlaceProposalBody`) : « Proposer un lieu ». */
  placeProposals: () => '/v1/places/proposals',
  /** Administration : GET la vue « Lieux » · POST `/review` · PATCH `/:id`. */
  adminPlaces: () => '/admin/places',
  /** GET : villes connues et communes à ouvrir · POST /:id (`AdminCityBody`) : ouvrir, fermer. */
  adminCities: () => '/admin/cities',
  adminCity: (id: string) => `/admin/cities/${encodeURIComponent(id)}`,
  adminPlacesReview: () => '/admin/places/review',
  adminPlace: (id: string) => `/admin/places/${encodeURIComponent(id)}`,
  /** Administration : chiffres des plans par ville et par semaine. */
  adminPlanStats: () => '/admin/plans/stats',
  /** GET : mes souvenirs (plans vécus), du plus récent au plus ancien. */
  planSouvenirs: () => '/v1/plans/souvenirs',
  /** GET (`PlanRecapQuery`) : « Le mois du quartier ». */
  planRecap: () => '/v1/plans/recap',
  /** Administration : GET la file « Titres à relire » · POST `/:id` (`AdminPlanTitleDecisionBody`). */
  adminPlanTitles: () => '/admin/plans/titles',
  adminPlanTitle: (id: string) => `/admin/plans/titles/${encodeURIComponent(id)}`,
  /** GET (`PlansQuery`) : l'accueil Quartier · POST (`PosePlanBody`) : poser un plan. */
  plans: () => '/v1/plans',
  /** GET : « Plans en cours ». */
  plansMine: () => '/v1/plans/mine',
  /** GET : fiche. Poser : POST sur `plans` (`PosePlanBody`). */
  plan: (id: string) => `/v1/plans/${id}`,
  /** GET (connecté, D10) : l'identifiant d'un plan à partir de son code de partage (`/p/<code>`). */
  planByCode: (code: string) => `/v1/plans/by-code/${encodeURIComponent(code)}`,
  /** POST : « J’en suis » (idempotent). */
  planJoin: (id: string) => `/v1/plans/${id}/join`,
  /** POST : « Me retirer » (idempotent). */
  planLeave: (id: string) => `/v1/plans/${id}/leave`,
  /** POST : « Annuler mon plan » (qui pose ; idempotent). */
  planCancel: (id: string) => `/v1/plans/${id}/cancel`,
  /** GET (`PlanMessagesQuery`) · POST (`SendPlanMessageBody`) : chat du plan. */
  planMessages: (id: string) => `/v1/plans/${id}/messages`,
  /** POST : chat lu. */
  planRead: (id: string) => `/v1/plans/${id}/read`,
  /** GET · POST (`PlanAfterBody`) : le lendemain. */
  planAfter: (id: string) => `/v1/plans/${id}/after`,
  /** POST (`PlanBlockBody`) : bloquer quelqu'un d'une tablée par sa place, sans connaître son identité. */
  planBlock: (id: string) => `/v1/plans/${id}/block`,
  /** GET (`PlacesQuery`) : lieux de la liste. */
  places: () => '/v1/places',
  /** GET · POST (`TastesBody`) : les cinq questions et la question du jour. */
  tastes: () => '/v1/tastes',
  /** GET (public, `PlansPreviewQuery`) : aperçu des plans avant la connexion (D8). */
  plansPreview: () => '/v1/public/plans/preview',
  /** GET (public) : page web d'un plan partagé. */
  publicPlan: (code: string) => `/v1/public/plans/${code}`,
} as const;
