PLUGIN = dist/com.term-llm.hub.sdPlugin
PKG ?= ./...
SCENE ?= typical

.PHONY: plugin preview test check

plugin:
	mkdir -p $(PLUGIN)/icons
	CGO_ENABLED=0 go build -trimpath -o $(PLUGIN)/streamdeck .
	cp manifest.json $(PLUGIN)/manifest.json
	$(PLUGIN)/streamdeck -icon $(PLUGIN)/icons/hub.png

preview:
	mkdir -p dist
	go run . -preview dist/board.png -scene $(SCENE) $(FLAGS)

check: test
	go vet ./...
	go build -o /dev/null .

test:
	@set -eu; root=$$(mktemp -d); trap 'rm -rf "$$root"' EXIT; \
	mkdir -p "$$root/tmp"; \
	GOMODCACHE="$$(go env GOMODCACHE)" GOCACHE="$$(go env GOCACHE)" \
	HOME="$$root" XDG_CONFIG_HOME="$$root/config" XDG_CACHE_HOME="$$root/cache" \
	XDG_DATA_HOME="$$root/data" TMPDIR="$$root/tmp" go test $(ARGS) $(PKG)

.PHONY: smoke
smoke: plugin
	$(MAKE) test ARGS='-count=1 -run TestPackagedPlugin -bundle=$(PLUGIN)'
