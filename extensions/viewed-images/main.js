export function activate(ui) {
  if (!ui.transcript?.registerToolGroupDecoration) {
    throw new Error("Update term-llm Web to a version with tool group decorations.");
  }
  ui.transcript.registerToolGroupDecoration(({ element, tools, expanded }) => {
    if (expanded) return;
    const images = tools
      .filter(
        (tool) =>
          tool.name === "view_image" &&
          tool.status === "done" &&
          tool.resultStatus !== "error",
      )
      .flatMap((tool) => tool.images);
    if (!images.length) return;

    const strip = document.createElement("div");
    strip.className = "viewed-images";
    strip.setAttribute("role", "group");
    strip.setAttribute("aria-label", "Viewed images");
    images.forEach((image, i) => {
      const button = image.createButton();
      button.setAttribute(
        "aria-label",
        `Open viewed image ${i + 1} of ${images.length}`,
      );
      strip.append(button);
    });
    const row = document.createElement("div");
    row.className = "viewed-images-row";
    row.append(strip);
    element.append(row);
    if (images.length === 1) return;

    function arrow(direction, label, glyph) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "viewed-images-arrow";
      button.setAttribute("aria-label", label);
      button.textContent = glyph;
      button.onclick = () =>
        strip.scrollBy({ left: direction * strip.clientWidth * 0.8 });
      row.append(button);
      return button;
    }
    const back = arrow(-1, "Previous viewed images", "‹");
    const next = arrow(1, "Next viewed images", "›");
    function update() {
      back.hidden = strip.scrollLeft <= 1;
      next.hidden =
        strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1;
    }
    const observer = new ResizeObserver(update);
    observer.observe(strip);
    strip.onscroll = update;
    update();
    return () => observer.disconnect();
  });
}
