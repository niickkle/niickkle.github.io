env           ?= $(shell basename `pwd`)
composefile = compose.yaml

.PHONY: help
.DEFAULT_GOAL := help

help:
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-30s\033[0m %s\n", $$1, $$2}'


# Docker Commands

start: ## start previously stopped containers
	docker compose -f $(composefile) up -d --no-recreate

up: ## pull and fresh containers
	docker compose -f $(composefiledev) up -d --force-recreate

stop: ## stop containers
	docker compose -f $(composefile) stop

clean: ## Delete container and data volumes
	docker compose -f $(composefiledev) down --rmi all -v || true

logs: ## View logs of running containers
	docker compose -f $(composefiledev) logs -f
