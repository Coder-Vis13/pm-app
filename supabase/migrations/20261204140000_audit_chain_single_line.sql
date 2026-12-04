-- Each Audit Chain link must have a parent no other link already has. Sealing
-- reads the chain tip and then inserts, so two simultaneous seals can read the
-- same tip and fork the chain, which verification then reports as broken.
-- With this index the second insert fails and the backend retries it on the
-- new tip (auditService.taskHistoryEntry).
create unique index cryptographic_audit_log_prev_hash_key
  on public.cryptographic_audit_log (prev_hash);
