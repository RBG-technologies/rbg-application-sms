-- Convert JSON columns mapped as String in JPA entities to TEXT so PostgreSQL
-- accepts standard VARCHAR bindings from Hibernate without requiring stringtype=unspecified.

ALTER TABLE audit_logs
    ALTER COLUMN old_values TYPE TEXT USING old_values::text,
    ALTER COLUMN new_values TYPE TEXT USING new_values::text;

ALTER TABLE exam_answers
    ALTER COLUMN selected_options TYPE TEXT USING selected_options::text;

