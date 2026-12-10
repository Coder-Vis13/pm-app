-- Copy link must hand back the same link that was emailed, so the token is also
-- kept encrypted (AES-256-GCM, key held only by the backend). token_hash stays
-- the lookup key; the sealed copy is never exposed by the API except as the link.
alter table public.workspace_invitation add column if not exists token_sealed text;
