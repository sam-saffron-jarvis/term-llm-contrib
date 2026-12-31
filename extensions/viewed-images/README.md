# Viewed images

Preview successful top-level `view_image` calls in collapsed tool cards. Scroll or use the arrows for multiple images. Select a preview to open the native viewer. Expand the card to see the original tool details instead. Script children stay in their script.

Requires [term-llm Web with tool group decorations](https://github.com/term-llm/term-llm/pull/1625). Inspired by [@jjaffeux’s proposal](https://github.com/term-llm/term-llm/pull/1622).

```sh
term-llm extensions install term-llm/term-llm-contrib/extensions/viewed-images
```

Enable **Viewed images** in **Settings → Extensions** and reload. Images the agent inspects may now be visible without expanding a tool call, including while screen sharing. The extension adds no storage and sends no data to an external service. It does not add images to assistant replies.

Run `node --test test/*.mjs` in this directory. To check in a browser, open a chat containing several image inspections, expand and collapse the group and confirm the viewer lists each image once after reload.

Disable and reload to restore the default presentation. `term-llm extensions remove viewed-images` removes the default `~/.config/term-llm/extensions/viewed-images/` installation.
