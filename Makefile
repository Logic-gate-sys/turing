SHELL := /bin/bash

APP_NAME := turing
BIN_DIR := build/bin
FRONTEND_DIR := frontend

.PHONY: help dev build bindings test typecheck clean

help: ## Show available targets
	@grep -E '^[a-zA-Z0-9_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  %-14s %s\n", $$1, $$2}'

dev: ## Run Wails v3 dev server and hot-reloading app
	wails3 dev

build: bindings typecheck ## Build production binary via Wails v3
	wails3 build

bindings: ## Regenerate Wails v3 TypeScript bindings from Go services
	wails3 generate bindings -ts

test: ## Run Go unit tests across all internal packages
	go test -v ./...

typecheck: ## Type-check and build the React + TypeScript frontend
	cd $(FRONTEND_DIR) && npx tsc --noEmit && npm run build

clean: ## Remove compiled Go/Wails binaries and frontend build output
	rm -rf $(BIN_DIR) $(FRONTEND_DIR)/dist
	go clean ./...