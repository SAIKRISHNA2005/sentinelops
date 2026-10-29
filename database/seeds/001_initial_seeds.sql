-- SentinelOps Initial Seed Fixtures
-- Traceability: Spec §8.1, §24.3, Feature 2
-- Authors: Sai Krishnaa (Backend & Platform Lead)

-- 1. Seed Core User Profiles (Viewer, Responder, Admin)
-- Mapped to Supabase Auth user IDs; roles assigned strictly via database seed, never client-controlled.
INSERT INTO profiles (id, email, display_name, role, created_at, updated_at)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'viewer@sentinelops.test', 'Viewer User', 'viewer', NOW(), NOW()),
  ('00000000-0000-0000-0000-000000000002', 'responder@sentinelops.test', 'Incident Responder', 'responder', NOW(), NOW()),
  ('00000000-0000-0000-0000-000000000003', 'admin@sentinelops.test', 'System Administrator', 'admin', NOW(), NOW())
ON CONFLICT (id) DO UPDATE
SET role = EXCLUDED.role,
    display_name = EXCLUDED.display_name,
    email = EXCLUDED.email,
    updated_at = NOW();

-- 2. Seed Synthetic Demo Services (Feature 2)
INSERT INTO services (id, name, tier, repository_url, created_at, updated_at)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'checkout', 'tier-1', 'https://github.com/sentinelops/demo-checkout', NOW(), NOW()),
  ('22222222-2222-2222-2222-222222222222', 'inventory', 'tier-1', 'https://github.com/sentinelops/demo-inventory', NOW(), NOW()),
  ('33333333-3333-3333-3333-333333333333', 'notifications', 'tier-2', 'https://github.com/sentinelops/demo-notifications', NOW(), NOW())
ON CONFLICT (name) DO UPDATE
SET tier = EXCLUDED.tier,
    repository_url = EXCLUDED.repository_url,
    updated_at = NOW();

-- 3. Seed Service Dependencies (no self-links)
INSERT INTO service_dependencies (source_service_id, target_service_id, dependency_type, created_at)
VALUES
  ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'sync_http', NOW()),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333333', 'async_queue', NOW())
ON CONFLICT (source_service_id, target_service_id) DO NOTHING;

