NS ?= g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf
TMP := .build-gno

.PHONY: help test-odds test-realm gno-prepare web-install web-dev web-build web-typecheck smoke

help:
	@echo "make test-odds        run the pure package tests"
	@echo "make test-realm       run realm tests (needs odds resolvable, see README)"
	@echo "make web-install      pnpm install in ./web"
	@echo "make web-dev          start the frontend"
	@echo "make web-build        production build of the frontend"
	@echo "NS=g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf ./scripts/deploy.sh <key>   deploy to Onyx"

gno-prepare:
	./scripts/build-gno.sh $(NS) $(TMP)

test-odds: gno-prepare
	cd $(TMP)/p/odds && gno test . -v

test-realm: gno-prepare
	cd $(TMP)/r/clarity && gno test . -v

web-install:
	cd web && pnpm install

web-dev:
	cd web && pnpm dev

web-build:
	cd web && pnpm build

web-typecheck:
	cd web && pnpm typecheck

smoke:
	NS=$(NS) ./scripts/smoke.sh
