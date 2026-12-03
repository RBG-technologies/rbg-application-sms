-- V28: Lock down Supabase Data API exposure by enabling RLS and revoking anon/authenticated table access.
-- Spring Boot connects as the privileged database role (postgres), which continues to manage all tables securely.

DO $$
DECLARE
    tbl RECORD;
BEGIN
    FOR tbl IN
        SELECT tablename
        FROM pg_tables
        WHERE schemaname = 'public'
    LOOP
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl.tablename);
        EXECUTE format('REVOKE ALL ON TABLE public.%I FROM anon, authenticated;', tbl.tablename);
    END LOOP;
END $$;

