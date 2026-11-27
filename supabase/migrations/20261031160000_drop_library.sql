-- The Library tab is gone: Goodreads dropped the RSS feed its shelves synced
-- from, and the TBR list went with the tab. A data backup was taken locally
-- before this ran (supabase/backups/, not committed).
drop table if exists public.gr_items;
drop table if exists public.gr_credentials;
drop table if exists public.tbr;
