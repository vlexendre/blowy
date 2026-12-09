-- Valide la contrainte élargie de 20261211100300_audit_plan_actions (verrou léger : les écritures continuent).

alter table public.admin_audit_log validate constraint admin_audit_log_action_check;
