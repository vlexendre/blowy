-- Valide la contrainte élargie de 20261211100700_audit_place_actions.

alter table public.admin_audit_log validate constraint admin_audit_log_action_check;
