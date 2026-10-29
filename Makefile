# SentinelOps Root Makefile (Spec §18.4)
# Windows engineers may use equivalent PowerShell scripts in scripts/

.PHONY: all setup test lint typecheck format up down logs clean verify

all: test

setup:
	node -v
	pnpm -v
	pnpm install
	@if [ ! -f .env ]; then cp .env.example .env; echo "Created .env from .env.example"; fi

test:
	node --test tests/*.test.mjs

lint:
	node --test tests/governance-verification.test.mjs

typecheck:
	node scripts/check-types.mjs

format:
	node scripts/check-format.mjs

up:
	docker compose up -d

down:
	docker compose down

logs:
	docker compose logs -f

clean:
	rm -rf dist build .next coverage .turbo

verify:
	node scripts/check-gitignore.mjs
	node scripts/check-docs.mjs
	node --test tests/*.test.mjs

