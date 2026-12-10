-- Valide la contrainte élargie du journal (20261212100100_open_cities).

set local lock_timeout = '5s';

alter table public.admin_audit_log validate constraint admin_audit_log_action_check;
