/**
 * Types de la base, alignés sur supabase/migrations. Ils typent le client Supabase :
 * une colonne ou une table mal nommée dans un dépôt devient une erreur de compilation.
 * À régénérer après chaque migration (`supabase gen types typescript`), ou à compléter à la main.
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Table<Row, Optional extends keyof Row = never> = {
  Row: Row;
  Insert: Omit<Row, Optional> & Partial<Pick<Row, Optional>>;
  Update: Partial<Row>;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<
        {
          id: string;
          display_name: string;
          birthdate: string;
          gender: string;
          seeking: string;
          whom: string | null;
          locale: string;
          discreet: boolean;
          sensitive_consent_at: string | null;
          location_consent_at: string | null;
          avatar_path: string | null;
          invite_code: string;
          words_code: string;
          plus_until: string | null;
          welcome_sent_at: string | null;
          created_at: string;
          last_active_on: string;
          inactivity_noticed_on: string | null;
          chat_reading_default: string;
          ai_proofs_consent: boolean | null;
          ai_proofs_consent_at: string | null;
          /** Migration 20261115200000_audit : monde d'exemple du compte de revue d'Apple. */
          review_world: string | null;
          /** Migration 20261115200000_audit : photo de profil vérifiée par le filtre. */
          avatar_checked_at: string | null;
          /** Migration 20261117120000_groupes : « Montrer mes habitudes » (spéc §25). */
          show_habits: boolean;
          /** Migration 20261208100000_plans : photo prise sur le moment et contrôlée (ADR 0001 §9). */
          selfie_verified_at: string | null;
          /** Migration 20261208100000_plans : « Tu es » répondu ou changé. */
          gender_set_at: string | null;
          selfie_pending_path: string | null;
          /** Migration 20261211101000_profiles_languages : « Tu parles » (ISO 639-1, six au plus). */
          languages: string[];
          /** Migration 20261216100000_profiles_map_photo : « Ma photo nette sur la carte » (faux par défaut). */
          map_photo: boolean;
        },
        | 'gender'
        | 'seeking'
        | 'whom'
        | 'locale'
        | 'discreet'
        | 'sensitive_consent_at'
        | 'location_consent_at'
        | 'avatar_path'
        | 'plus_until'
        | 'welcome_sent_at'
        | 'created_at'
        | 'last_active_on'
        | 'inactivity_noticed_on'
        | 'chat_reading_default'
        | 'ai_proofs_consent'
        | 'ai_proofs_consent_at'
        | 'review_world'
        | 'avatar_checked_at'
        | 'show_habits'
        | 'selfie_verified_at'
        | 'gender_set_at'
        | 'selfie_pending_path'
        | 'languages'
        | 'map_photo'
      >;
      pets: Table<
        {
          id: string;
          owner_id: string;
          name: string;
          species: string;
          social: number;
          play: number;
          tender: number;
          talk: number;
          decayed_on: string;
          hunger: number;
          energy: number;
          mood: number;
          needs_at: string;
          sociability: number;
          care_days: number;
          last_care_on: string | null;
          best_streak: number;
          outfit: Json;
          renamed_at: string | null;
          created_at: string;
        },
        | 'id'
        | 'social'
        | 'play'
        | 'tender'
        | 'talk'
        | 'decayed_on'
        | 'hunger'
        | 'energy'
        | 'mood'
        | 'needs_at'
        | 'sociability'
        | 'care_days'
        | 'last_care_on'
        | 'best_streak'
        | 'outfit'
        | 'renamed_at'
        | 'created_at'
      >;
      pet_items: Table<
        { pet_id: string; item_id: string; source: string; acquired_at: string },
        'acquired_at'
      >;
      pet_events: Table<
        { id: number; pet_id: string; kind: string; delta: Json; created_at: string },
        'id' | 'delta' | 'created_at'
      >;
      links: Table<
        {
          id: string;
          user_a: string;
          user_b: string;
          status: string;
          lives: number;
          xp: number;
          level: number;
          streak: number;
          /** Série du lien : jours d'affilée où les deux se sont écrit (20261115190000). */
          best_streak: number;
          duo_days: number;
          last_active_on: string;
          last_tick_on: string;
          /** V6, plus écrite depuis 20261115190000 (remplacée par last_duo_day_on) ; à supprimer plus tard. */
          last_duo_photo_on: string | null;
          last_duo_day_on: string | null;
          recent_days: Json;
          milestones: Json;
          write_reminder_on: string | null;
          revived: boolean;
          message_xp_on: string | null;
          message_xp: number;
          last_message_at: string;
          created_at: string;
          /** Migration 20261208100000_plans : lien né d'un plan (« Rencontrés au plan de jeudi »). */
          origin_plan_id: string | null;
        },
        | 'id'
        | 'status'
        | 'lives'
        | 'xp'
        | 'level'
        | 'streak'
        | 'best_streak'
        | 'duo_days'
        | 'last_duo_photo_on'
        | 'last_duo_day_on'
        | 'recent_days'
        | 'milestones'
        | 'write_reminder_on'
        | 'revived'
        | 'message_xp_on'
        | 'message_xp'
        | 'last_message_at'
        | 'created_at'
        | 'origin_plan_id'
      >;
      messages: Table<
        {
          id: string;
          link_id: string;
          author_kind: string;
          author_id: string | null;
          kind: string;
          body: string | null;
          media_path: string | null;
          created_at: string;
          pet_role: string | null;
          visible_to: string | null;
        },
        'id' | 'author_id' | 'body' | 'media_path' | 'created_at' | 'pet_role' | 'visible_to'
      >;
      link_reads: Table<{ link_id: string; user_id: string; last_read_at: string }, 'last_read_at'>;
      /** Anciennes photos du jour (V6) : lecture seule depuis 20261115190000, gardées pour les souvenirs des liens. */
      daily_photos: Table<
        { id: string; link_id: string; user_id: string; day: string; media_path: string; created_at: string },
        'id' | 'created_at'
      >;
      encounters: Table<
        {
          id: string;
          from_user: string;
          to_user: string;
          status: string;
          intro: string | null;
          created_at: string;
          status_at: string;
        },
        'id' | 'status' | 'intro' | 'created_at' | 'status_at'
      >;
      word_votes: Table<
        { id: number; target_user: string; words: string[]; voter_hash: string; created_at: string },
        'id' | 'created_at'
      >;
      blocks: Table<
        { blocker: string; blocked: string; created_at: string; via_plan: boolean; via_plan_id: string | null; ref: string | null },
        'created_at' | 'via_plan' | 'via_plan_id' | 'ref'
      >;
      reports: Table<
        {
          id: number;
          reporter: string | null;
          target_user: string | null;
          link_id: string | null;
          reason: string;
          details: string | null;
          created_at: string;
          message_id: string | null;
          handled_at: string | null;
          handled_by: string | null;
          resolution: string | null;
          /** Migration 20261115200000_audit : person · filter (filtre automatique). */
          source: string;
          /** 0 normal · 1 haut · 2 urgent. */
          priority: number;
          category: string | null;
          /** Fait dans le monde d'exemple du compte de revue (ni alerte, ni statistique). */
          review: boolean;
          alerted_at: string | null;
          escalated_at: string | null;
          /** Migration 20261117120000_groupes : signalement dans un groupe (message, membre ou le groupe). */
          group_id: string | null;
          group_message_id: string | null;
          /** Migration 20261208100000_plans : signalement d'un plan ou d'un message de son chat. */
          plan_id: string | null;
          plan_message_id: string | null;
        },
        | 'id'
        | 'reporter'
        | 'target_user'
        | 'link_id'
        | 'details'
        | 'created_at'
        | 'message_id'
        | 'handled_at'
        | 'handled_by'
        | 'resolution'
        | 'source'
        | 'priority'
        | 'category'
        | 'review'
        | 'alerted_at'
        | 'escalated_at'
        | 'group_id'
        | 'group_message_id'
        | 'plan_id'
        | 'plan_message_id'
      >;
      // ── Vision (migration 20261115130000_vision) ──
      profile_places: Table<
        {
          user_id: string;
          last_lat: number;
          last_lng: number;
          located_at: string;
          last_away_at: string | null;
          home_lat: number;
          home_lng: number;
          home_cell: string;
          candidate_lat: number | null;
          candidate_lng: number | null;
          candidate_since: string | null;
          city_label: string | null;
          city_lat: number | null;
          city_lng: number | null;
          /** Migration 20261115200000_audit : gps (relevé arrondi) · manual (zone choisie sans localisation). */
          source: string;
          manual_label: string | null;
          manual_set_on: string | null;
        },
        | 'last_away_at'
        | 'candidate_lat'
        | 'candidate_lng'
        | 'candidate_since'
        | 'city_label'
        | 'city_lat'
        | 'city_lng'
        | 'source'
        | 'manual_label'
        | 'manual_set_on'
      >;
      vision_signals: Table<
        { id: number; user_id: string; axis: string; value: number; source: string; at: string },
        'id'
      >;
      vision_profiles: Table<
        { user_id: string; axes: Json; test_done: boolean; computed_at: string },
        'test_done' | 'computed_at'
      >;
      match_cache: Table<
        { user_id: string; day: string; center_key: string; entries: Json; computed_at: string },
        'computed_at'
      >;
      // ── Facturation et administration (migration 20261115160000_facturation_admin) ──
      subscriptions: Table<
        {
          store: string;
          original_transaction_id: string;
          user_id: string | null;
          product_id: string;
          /** `yearly`, `monthly` ou `weekly` (migration 20261117140000_hebdo_fidelisation). */
          plan: string;
          status: string;
          expires_at: string | null;
          grace_until: string | null;
          trial_ends_at: string | null;
          trial_used: boolean;
          auto_renew: boolean;
          revoked_at: string | null;
          latest_transaction_id: string;
          environment: string;
          started_at: string;
          updated_at: string;
          trial_reminder_for: string | null;
          created_at: string;
        },
        | 'user_id'
        | 'expires_at'
        | 'grace_until'
        | 'trial_ends_at'
        | 'trial_used'
        | 'auto_renew'
        | 'revoked_at'
        | 'environment'
        | 'trial_reminder_for'
        | 'created_at'
      >;
      store_notifications: Table<
        {
          store: string;
          notification_id: string;
          type: string;
          subtype: string | null;
          original_transaction_id: string | null;
          environment: string | null;
          signed_at: string;
          received_at: string;
          processed_at: string | null;
          outcome: string | null;
        },
        'subtype' | 'original_transaction_id' | 'environment' | 'received_at' | 'processed_at' | 'outcome'
      >;
      account_suspensions: Table<
        { user_id: string; since: string; until: string | null; reason: string; by_email: string },
        'since' | 'until'
      >;
      admin_audit_log: Table<
        {
          id: number;
          at: string;
          admin_email: string;
          action: string;
          target_user_id: string | null;
          target_name: string | null;
          report_id: number | null;
          reason: string;
          until: string | null;
        },
        'id' | 'at' | 'target_user_id' | 'target_name' | 'report_id' | 'until'
      >;
      user_activity_days: Table<{ day: string; user_id: string }>;
      admin_daily_stats: Table<{ day: string; metrics: Json; computed_at: string }, 'computed_at'>;
      // ── Intégration (20261115170000_integration) ──
      banned_identities: Table<{ hash: string; banned_at: string; until: string }, 'banned_at'>;
      encounter_proposals: Table<{ day: string; user_id: string; proposed: number; score_sum: number }>;
      live_activity_tokens: Table<
        {
          token: string;
          user_id: string;
          use: string;
          activity: string | null;
          activity_id: string | null;
          link_id: string | null;
          ends_at: string | null;
          created_at: string;
          last_seen_at: string;
          disabled_at: string | null;
        },
        'activity' | 'activity_id' | 'link_id' | 'ends_at' | 'created_at' | 'last_seen_at' | 'disabled_at'
      >;
      // ── plateforme (20261115150000) ──
      ai_usage_daily: Table<
        {
          day: string;
          feature: string;
          tier: string;
          calls: number;
          declined: number;
          errors: number;
          input_tokens: number;
          output_tokens: number;
          cache_write_tokens: number;
          cache_read_tokens: number;
          cost_micros: number;
        },
        | 'calls'
        | 'declined'
        | 'errors'
        | 'input_tokens'
        | 'output_tokens'
        | 'cache_write_tokens'
        | 'cache_read_tokens'
        | 'cost_micros'
      >;
      ai_user_calls: Table<{ user_id: string; day: string; feature: string; calls: number }, 'calls'>;
      chat_link_settings: Table<
        {
          link_id: string;
          user_id: string;
          consent: boolean | null;
          consent_at: string | null;
          muted: boolean;
          by_default: boolean;
          updated_at: string;
        },
        'consent' | 'consent_at' | 'muted' | 'by_default' | 'updated_at'
      >;
      chat_pet_state: Table<
        {
          link_id: string;
          day: string | null;
          interventions: number;
          messages_since_remark: number;
          icebreaker_done: boolean;
          last_user_at: string | null;
          last_nudge_for: string | null;
          last_guard_at: string | null;
          updated_at: string;
        },
        | 'day'
        | 'interventions'
        | 'messages_since_remark'
        | 'icebreaker_done'
        | 'last_user_at'
        | 'last_nudge_for'
        | 'last_guard_at'
        | 'updated_at'
      >;
      push_devices: Table<
        {
          token: string;
          user_id: string;
          platform: string;
          kind: string;
          created_at: string;
          last_seen_at: string;
          disabled_at: string | null;
          app_build: number | null;
        },
        'kind' | 'created_at' | 'last_seen_at' | 'disabled_at' | 'app_build'
      >;
      notification_settings: Table<
        {
          user_id: string;
          time_zone: string;
          morning_hour: number;
          disabled_kinds: string[];
          next_morning_at: string | null;
          updated_at: string;
          marketing_opt_in_at: string | null;
        },
        | 'time_zone'
        | 'morning_hour'
        | 'disabled_kinds'
        | 'next_morning_at'
        | 'updated_at'
        | 'marketing_opt_in_at'
      >;
      notification_log: Table<
        {
          id: number;
          user_id: string;
          kind: string;
          link_id: string | null;
          local_day: string;
          status: string;
          send_after: string | null;
          vars: Json | null;
          created_at: string;
        },
        'id' | 'link_id' | 'send_after' | 'vars' | 'created_at'
      >;
      push_receipts: Table<{ ticket_id: string; token: string; created_at: string }, 'created_at'>;
      /** Migration 20261117140000_hebdo_fidelisation : messages de fidélisation déjà partis (une ligne par personne et clé). */
      lifecycle_messages: Table<{ user_id: string; key: string; sent_at: string }, 'sent_at'>;
      /** Étoiles (20261214100000) : un gain par (personne, clé). */
      star_grants: Table<{ user_id: string; key: string; stars: number; created_at: string }, 'created_at'>;
      /** Croissance (20261118100000, docs/VIRALITE.md). */
      creators: Table<
        { code: string; name: string; active: boolean; created_at: string; updated_at: string },
        'active' | 'created_at' | 'updated_at'
      >;
      acquisitions: Table<
        {
          user_id: string;
          source: string;
          ref: string | null;
          referred_by: string | null;
          cohort_on: string;
          created_at: string;
        },
        'ref' | 'referred_by' | 'created_at'
      >;
      growth_events: Table<
        {
          id: number;
          user_id: string | null;
          kind: string;
          source: string;
          cohort_on: string;
          created_at: string;
        },
        'id' | 'user_id' | 'created_at'
      >;
      growth_counters: Table<
        { day: string; metric: string; source: string; ref: string; count: number },
        'source' | 'ref' | 'count'
      >;
      /** Quiz et quartiers (20261118120000, docs/VIRALITE.md). */
      quiz_results: Table<
        {
          code: string;
          species: string;
          trait: string;
          second_trait: string | null;
          gauges: Json;
          ref: string | null;
          locale: string;
          created_at: string;
        },
        'second_trait' | 'ref' | 'locale' | 'created_at'
      >;
      quartier_settings: Table<
        { id: boolean; threshold: number; updated_at: string },
        'id' | 'threshold' | 'updated_at'
      >;
      quartiers: Table<
        { zone: string; opened_at: string | null; opened_by: string | null; created_at: string },
        'opened_at' | 'opened_by' | 'created_at'
      >;
      quartier_signups: Table<
        {
          id: string;
          zone: string;
          email: string | null;
          locale: string;
          code: string;
          token: string | null;
          invited_by_user: string | null;
          invited_by_signup: string | null;
          consent_at: string;
          confirmed_at: string | null;
          unsubscribed_at: string | null;
          open_mail_sent_at: string | null;
          user_id: string | null;
          created_at: string;
        },
        | 'id'
        | 'email'
        | 'locale'
        | 'token'
        | 'invited_by_user'
        | 'invited_by_signup'
        | 'confirmed_at'
        | 'unsubscribed_at'
        | 'open_mail_sent_at'
        | 'user_id'
        | 'created_at'
      >;
      quartier_founders: Table<
        { zone: string; rank: number; user_id: string | null; signup_id: string | null; created_at: string },
        'user_id' | 'signup_id' | 'created_at'
      >;
      tick_runs: Table<
        { job: string; slot: string; started_at: string; finished_at: string | null; done: number | null },
        'started_at' | 'finished_at' | 'done'
      >;
      ritual_states: Table<
        {
          user_id: string;
          streak_current: number;
          streak_best: number;
          streak_last_done_on: string | null;
          joker_days: string[];
          last_seen_on: string | null;
          outing_on: string | null;
          outing_answer: string | null;
          outing_confirmed: boolean;
          habits_kept: number;
          danger_notified_on: string | null;
          needs_out_notified_on: string | null;
          review_week: string | null;
          updated_at: string;
          /** Migration 20261121100000_chemin : `weekly` (jokers par semaine) ou `chemin` (gels de Ton chemin). */
          streak_rules: 'weekly' | 'chemin';
        },
        | 'streak_rules'
        | 'streak_current'
        | 'streak_best'
        | 'streak_last_done_on'
        | 'joker_days'
        | 'last_seen_on'
        | 'outing_on'
        | 'outing_answer'
        | 'outing_confirmed'
        | 'habits_kept'
        | 'danger_notified_on'
        | 'needs_out_notified_on'
        | 'review_week'
        | 'updated_at'
      >;
      ritual_photos: Table<
        {
          id: string;
          user_id: string;
          source: string;
          day: string;
          path: string;
          caption: string;
          keep: boolean;
          created_at: string;
          deleted_at: string | null;
        },
        'caption' | 'keep' | 'created_at' | 'deleted_at'
      >;
      daily_challenges: Table<
        {
          user_id: string;
          day: string;
          challenge_id: string;
          kind: string;
          axis: string | null;
          status: string;
          answer: number | null;
          photo_id: string | null;
          seen_at: string | null;
          accepted_at: string | null;
          done_at: string | null;
          created_at: string;
        },
        'axis' | 'status' | 'answer' | 'photo_id' | 'seen_at' | 'accepted_at' | 'done_at' | 'created_at'
      >;
      habits: Table<
        {
          id: string;
          user_id: string;
          habit_id: string;
          rhythm: string;
          proof_hour: number;
          asked_on: string | null;
          created_at: string;
          archived_at: string | null;
        },
        'asked_on' | 'created_at' | 'archived_at'
      >;
      habit_checks: Table<
        {
          id: string;
          habit_ref: string;
          user_id: string;
          day: string;
          verdict: string;
          line: string;
          photo_id: string | null;
          created_at: string;
        },
        'photo_id' | 'created_at'
      >;
      weekly_reviews: Table<
        {
          id: string;
          user_id: string;
          week_start: string;
          facts: Json;
          did: string[];
          noticed: string;
          tip: string;
          link_lines: string[];
          body: string;
          coached: boolean;
          detailed: Json | null;
          vision: Json;
          read_at: string | null;
          created_at: string;
          axis_moves: Json;
        },
        'did' | 'link_lines' | 'coached' | 'detailed' | 'vision' | 'read_at' | 'created_at' | 'axis_moves'
      >;
      apple_tokens: Table<
        { user_id: string; refresh_token: string; client_id: string; created_at: string; updated_at: string },
        'created_at' | 'updated_at'
      >;
      // ── Habitudes partagées et groupes (migration 20261117120000_groupes) ──
      habit_jokers: Table<{ user_id: string; day: string; created_at: string }, 'created_at'>;
      groups: Table<
        {
          id: string;
          name: string;
          kind: 'habit' | 'free';
          habit_id: string | null;
          status: 'forming' | 'active' | 'asleep' | 'closed';
          created_by: string | null;
          lives: number;
          streak: number;
          best_streak: number;
          clean_days: number;
          started_on: string | null;
          evaluated_through: string | null;
          from_together: boolean;
          closed_at: string | null;
          closed_reason: string | null;
          created_at: string;
          updated_at: string;
          /** Code du lien d'invitation `minimoa.app/g/<code>` (20261118100000), null tant que personne ne l'a demandé. */
          invite_code: string | null;
        },
        | 'id'
        | 'invite_code'
        | 'habit_id'
        | 'status'
        | 'created_by'
        | 'lives'
        | 'streak'
        | 'best_streak'
        | 'clean_days'
        | 'started_on'
        | 'evaluated_through'
        | 'from_together'
        | 'closed_at'
        | 'closed_reason'
        | 'created_at'
        | 'updated_at'
      >;
      group_members: Table<
        {
          group_id: string;
          user_id: string;
          status: 'invited' | 'active' | 'declined' | 'left';
          invited_by: string | null;
          joined_at: string | null;
          left_at: string | null;
          last_read_at: string | null;
          notified_at: string | null;
          created_at: string;
        },
        'invited_by' | 'joined_at' | 'left_at' | 'last_read_at' | 'notified_at' | 'created_at'
      >;
      group_messages: Table<
        {
          id: string;
          group_id: string;
          author_kind: 'user' | 'pet' | 'system';
          author_id: string | null;
          kind: 'text' | 'event';
          body: string | null;
          event: string | null;
          event_vars: Json;
          created_at: string;
        },
        'id' | 'author_id' | 'body' | 'event' | 'event_vars' | 'created_at'
      >;
      group_days: Table<
        {
          group_id: string;
          day: string;
          outcome: 'kept' | 'missed' | 'skipped';
          members: Json;
          lives_after: number;
          streak_after: number;
          created_at: string;
        },
        'members' | 'created_at'
      >;
      together_proposals: Table<
        {
          id: string;
          user_id: string;
          habit_id: string;
          status: 'waiting' | 'matched' | 'withdrawn';
          group_id: string | null;
          created_at: string;
          updated_at: string;
        },
        'id' | 'status' | 'group_id' | 'created_at' | 'updated_at'
      >;
      /** Migration 20261121100000_chemin : Ton chemin (docs/CHEMIN.md). */
      chemin_units: Table<
        {
          id: string;
          position: number;
          icon: string;
          min_build: number;
          status: 'draft' | 'reviewed' | 'live';
          texts: Json;
          created_at: string;
          updated_at: string;
        },
        'position' | 'icon' | 'min_build' | 'status' | 'texts' | 'created_at' | 'updated_at'
      >;
      chemin_steps: Table<
        {
          id: string;
          unit_id: string;
          position: number;
          status: 'draft' | 'reviewed' | 'live';
          texts: Json;
          created_at: string;
          updated_at: string;
        },
        'position' | 'status' | 'texts' | 'created_at' | 'updated_at'
      >;
      chemin_questions: Table<
        {
          id: string;
          step_id: string | null;
          position: number;
          format: 'choice' | 'slider' | 'this_or_that' | 'ranking' | 'photo_choice';
          axis: 'foyer' | 'ancrage' | 'elan' | 'rythme' | 'cap';
          direction: number;
          min_build: number;
          legacy_test_id: string | null;
          status: 'draft' | 'reviewed' | 'live';
          texts: Json;
          options: Json;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        },
        | 'step_id'
        | 'position'
        | 'direction'
        | 'min_build'
        | 'legacy_test_id'
        | 'status'
        | 'texts'
        | 'options'
        | 'updated_by'
        | 'created_at'
        | 'updated_at'
      >;
      chemin_scenes: Table<
        {
          id: string;
          kind: 'transition' | 'end';
          animation: string;
          min_build: number;
          status: 'draft' | 'reviewed' | 'live';
          created_at: string;
        },
        'min_build' | 'status' | 'created_at'
      >;
      league_standings: Table<
        {
          user_id: string;
          tier: 'plume' | 'pompon' | 'houppette' | 'couronne' | 'etoile';
          week: string;
          result: 'up' | 'stay' | 'down' | null;
          result_rank: number | null;
          result_from: 'plume' | 'pompon' | 'houppette' | 'couronne' | 'etoile' | null;
          updated_at: string;
        },
        'tier' | 'result' | 'result_rank' | 'result_from' | 'updated_at'
      >;
      chemin_progress: Table<
        {
          user_id: string;
          completed_steps: string[];
          sessions_done: number;
          answers_count: number;
          bonus_on: string | null;
          bonus_reason: 'invite_signup' | 'wave_answered' | null;
          referrals_seen: number;
          last_build: number | null;
          last_platform: string | null;
          last_session_on: string | null;
          created_at: string;
          updated_at: string;
        },
        | 'completed_steps'
        | 'sessions_done'
        | 'answers_count'
        | 'bonus_on'
        | 'bonus_reason'
        | 'referrals_seen'
        | 'last_build'
        | 'last_platform'
        | 'last_session_on'
        | 'created_at'
        | 'updated_at'
      >;
      chemin_sessions: Table<
        {
          id: string;
          user_id: string;
          day: string;
          slot: number;
          kind: 'step' | 'review';
          step_id: string | null;
          questions: Json;
          status: 'open' | 'done';
          result: Json | null;
          created_at: string;
          completed_at: string | null;
        },
        'step_id' | 'status' | 'result' | 'created_at' | 'completed_at'
      >;
      chemin_answers: Table<
        {
          user_id: string;
          session_id: string;
          question_id: string;
          option_id: string | null;
          value: number | null;
          axis: 'foyer' | 'ancrage' | 'elan' | 'rythme' | 'cap';
          signal: number;
          day: string;
          answered_at: string;
        },
        'option_id' | 'value' | 'answered_at'
      >;
      // ── Plans (migration 20261208100000_plans, docs/adr/0001-plans.md §3) ──
      places: Table<
        {
          id: string;
          zone_id: string;
          /** Migration 20261212100000_france_places : toute commune (slug). */
          city: string;
          name: string;
          kind: 'bar' | 'bistrot' | 'cafe' | 'restaurant' | 'cafe_jeux' | 'cinema' | 'musee' | 'marche' | 'parc' | 'place' | 'balade';
          street: string | null;
          lat: number;
          lng: number;
          cell: string;
          timezone: string;
          source: 'osm' | 'team' | 'ambassador' | 'suggestion';
          source_ref: string | null;
          status: 'draft' | 'listed' | 'retired';
          reviewed_at: string | null;
          reviewed_by: string | null;
          created_at: string;
          proposed_by: string | null;
          note: string | null;
          /** Migration 20261212100000_france_places : code du département. */
          departement: string | null;
        },
        'id' | 'street' | 'timezone' | 'source_ref' | 'status' | 'reviewed_at' | 'reviewed_by' | 'created_at' | 'proposed_by' | 'note' | 'departement'
      >;
      /** Villes connues, ouvertes ou non (20261212100100_open_cities). */
      open_cities: Table<
        {
          id: string;
          name: string;
          departement: string;
          center_lat: number;
          center_lng: number;
          radius_km: number;
          open: boolean;
          opened_at: string | null;
          opened_by: string | null;
          created_at: string;
          updated_at: string;
        },
        'open' | 'opened_at' | 'opened_by' | 'created_at' | 'updated_at'
      >;
      plans: Table<
        {
          id: string;
          host_id: string | null;
          place_id: string;
          zone_id: string;
          cell: string;
          title: string;
          starts_at: string;
          local_day: string;
          timezone: string;
          capacity: number;
          women_only: boolean;
          min_table: number;
          status: 'open' | 'confirmed' | 'ended' | 'expired' | 'cancelled' | 'removed';
          end_reason: 'not_enough' | 'host_cancelled' | 'host_gone' | 'table_dropped' | 'moderation' | 'over' | null;
          seats_version: number;
          title_review: 'pending' | 'ok' | 'removed';
          title_risk: number;
          title_reviewed_at: string | null;
          title_reviewed_by: string | null;
          share_code: string | null;
          confirmed_at: string | null;
          ended_at: string | null;
          after_notified_at: string | null;
          chat_erased_at: string | null;
          took_place: boolean | null;
          review_world: string | null;
          created_at: string;
          hidden_at: string | null;
          title_alerted_at: string | null;
        },
        | 'id'
        | 'hidden_at'
        | 'title_alerted_at'
        | 'host_id'
        | 'timezone'
        | 'women_only'
        | 'status'
        | 'end_reason'
        | 'seats_version'
        | 'title_review'
        | 'title_risk'
        | 'title_reviewed_at'
        | 'title_reviewed_by'
        | 'share_code'
        | 'confirmed_at'
        | 'ended_at'
        | 'after_notified_at'
        | 'chat_erased_at'
        | 'took_place'
        | 'review_world'
        | 'created_at'
      >;
      plan_seats: Table<
        {
          id: string;
          plan_id: string;
          user_id: string;
          role: 'host' | 'guest';
          status: 'pending' | 'confirmed' | 'left' | 'removed';
          joined_at: string;
          confirmed_at: string | null;
          left_at: string | null;
          feeling: 'super' | 'sympa' | 'bof' | 'absent' | null;
          feeling_at: string | null;
          last_read_at: string | null;
        },
        'id' | 'status' | 'joined_at' | 'confirmed_at' | 'left_at' | 'feeling' | 'feeling_at' | 'last_read_at'
      >;
      plan_messages: Table<
        {
          id: string;
          plan_id: string;
          author_kind: 'user' | 'pet' | 'system';
          author_id: string | null;
          kind: 'text' | 'event';
          body: string | null;
          event: string | null;
          event_vars: Json;
          created_at: string;
        },
        'id' | 'author_id' | 'body' | 'event' | 'event_vars' | 'created_at'
      >;
      plan_hellos: Table<{ plan_id: string; from_user: string; to_user: string; created_at: string }, 'created_at'>;
      plan_showings: Table<
        { plan_id: string; user_id: string; featured: boolean; shown_at: string; pushed_at: string | null },
        'featured' | 'shown_at' | 'pushed_at'
      >;
      taste_answers: Table<{
        user_id: string;
        question_id: string;
        choice: string;
        source: 'onboarding' | 'daily';
        answered_on: string;
      }>;
      /** Séance du jour commune (20261209100000) : la séance gelée de chaque jour. */
      daily_seances: Table<{ day: string; step_id: string; question_ids: string[]; created_at: string }, 'created_at'>;
      /** Série sobre (20261210100200) : jours de séance faite, sans perte affichée. */
      /** « Ta personne du jour » figée (20261211101100) : effacée après 2 jours. */
      seance_people: Table<{ user_id: string; day: string; people: string[]; created_at: string }, 'people' | 'created_at'>;
      /** « Pas cette fois » (20261211101200) : personne écartée pour la journée ; effacée après 2 jours. */
      encounter_skips: Table<{ user_id: string; day: string; skipped_user: string; created_at: string }, 'created_at'>;
      seance_streaks: Table<{ user_id: string; current: number; last_day: string | null; updated_at: string }, 'current' | 'last_day' | 'updated_at'>;
      /** Signaux de soin (20261210100200) : un compte par personne et par jour, effacé après 35 jours. */
      care_days: Table<
        { user_id: string; day: string; feed: number; play: number; nap: number; cuddle: number; morning: number; daytime: number; evening: number; ahead: number },
        'feed' | 'play' | 'nap' | 'cuddle' | 'morning' | 'daytime' | 'evening' | 'ahead'
      >;
      /** Réponses aux séances communes (20261209100000) ; « je passe » : `skipped`, sans signal. */
      seance_answers: Table<
        {
          user_id: string;
          day: string;
          question_id: string;
          option_id: string | null;
          value: number | null;
          skipped: boolean;
          axis: string | null;
          signal: number | null;
          answered_at: string;
          city: string | null;
        },
        'option_id' | 'value' | 'skipped' | 'axis' | 'signal' | 'answered_at' | 'city'
      >;
    };
    Views: { [_ in never]: never };
    Functions: {
      /** Plans (20261208100000) : prendre une place, capacité et unicité seulement ; `taken`, `already`, `full`, `closed`, `missing`. */
      plan_seat_take: { Args: { p_plan: string; p_user: string; p_role: 'host' | 'guest' }; Returns: string };
      /** Plans (20261209100100) : confirmations écrites à `seats_version` égale ; faux si la tablée a bougé. */
      plan_seats_confirm: { Args: { p_plan: string; p_users: string[]; p_at: string; p_version: number }; Returns: boolean };
      /** Plans (20261209100100) : départ (`left`) ou retrait (`removed`) d'une place, la version monte. */
      plan_seat_set: { Args: { p_plan: string; p_user: string; p_status: 'left' | 'removed'; p_at: string }; Returns: boolean };
      /** Plans (20261210100000) : prendre une place sous verrou de la personne, si ses places actives n'ont pas bougé. */
      /** Signaux de soin (20261210100200) : ajoute un geste au compte du jour. */
      /** Lieux (20261211100800) : « Proposer un lieu » sous verrou par personne ; `created` ou `limit`. */
      place_propose_checked: { Args: { p_place: Json; p_since: string; p_max: number }; Returns: string };
      /** Lieux (20261212100100) : villes qui ont des lieux, département le plus fréquent, validés et à relire. */
      places_city_counts: { Args: { p_limit: number }; Returns: Json };
      /** Plans (20261211100900) : supprime par lots les plans sans qui pose ni aucune place ; rend leur nombre. */
      plans_purge_orphans: { Args: { p_limit: number }; Returns: number };
      /** Séance (20261211100200) : réponses du jour à une question, par option, dans une ville. */
      seance_answer_counts: { Args: { p_day: string; p_question: string; p_city: string }; Returns: Json };
      care_day_add: {
        Args: { p_user: string; p_day: string; p_feed: number; p_play: number; p_nap: number; p_cuddle: number; p_morning: number; p_daytime: number; p_evening: number; p_ahead: number };
        Returns: undefined;
      };
      plan_seat_take_checked: { Args: { p_plan: string; p_user: string; p_role: 'host' | 'guest'; p_expect_active: number }; Returns: string };
      /** Plans (20261210100000) : poser un plan (et la place de qui pose) sous verrou, si quotas lus inchangés. */
      plan_create_checked: { Args: { p_plan: Json; p_since: string; p_expect_posed: number; p_expect_active: number }; Returns: string };
      admin_daily_metrics: { Args: { p_day: string }; Returns: Json };
      /** Socle des chiffres du jour (20261115160000), appelé par `admin_daily_metrics` (20261115190000, + liens écrits à deux). */
      admin_daily_metrics_base: { Args: { p_day: string }; Returns: Json };
      ai_take_user_call: {
        Args: { p_user: string; p_day: string; p_feature: string; p_max: number };
        Returns: boolean;
      };
      ritual_add_habits_kept: { Args: { p_user: string; p_n: number }; Returns: number };
      encounter_proposals_record: {
        Args: { p_day: string; p_user: string; p_proposed: number; p_score_sum: number };
        Returns: undefined;
      };
      encounter_proposals_summary: { Args: { p_day: string }; Returns: Json };
      growth_bump: {
        Args: { p_day: string; p_metric: string; p_source: string; p_ref: string };
        Returns: undefined;
      };
      places_in_cells: {
        Args: { p_cells: string[]; p_limit: number; p_exclude: string };
        Returns: Database['public']['Tables']['profile_places']['Row'][];
      };
      ai_record_usage: {
        Args: {
          p_day: string;
          p_feature: string;
          p_tier: string;
          p_calls: number;
          p_declined: number;
          p_errors: number;
          p_input: number;
          p_output: number;
          p_cache_write: number;
          p_cache_read: number;
          p_cost_micros: number;
        };
        Returns: undefined;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

export type Db = import('@supabase/supabase-js').SupabaseClient<Database>;
