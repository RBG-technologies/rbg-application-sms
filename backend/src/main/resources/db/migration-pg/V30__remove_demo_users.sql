-- Remove pre-seeded demo accounts in production PostgreSQL while leaving admin intact.
DELETE FROM users u
WHERE u.username IN ('john', 'priya', 'rahul', 'viewer01', 'student01')
  AND NOT EXISTS (SELECT 1 FROM descriptive_evaluations de WHERE de.evaluator_id = u.id)
  AND NOT EXISTS (SELECT 1 FROM certificates c WHERE c.issued_by = u.id);

UPDATE users
SET active = FALSE
WHERE username IN ('john', 'priya', 'rahul', 'viewer01', 'student01');

