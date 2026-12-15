// Use div fences so Material doesn't load another copy of Mermaid from a CDN.
(() => {
  const diagrams = Array.from(document.querySelectorAll("article div.mermaid"),
    element => ({ element, source: element.textContent }));
  if (!window.mermaid || !diagrams.length) return;

  function enableSizing(element, index) {
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "diagram-size";
    element.id ||= `mermaid-${index}`;
    toggle.setAttribute("aria-controls", element.id);
    element.before(toggle);

    function update() {
      const svg = element.querySelector("svg");
      const width = svg.viewBox.baseVal.width;
      const fit = element.classList.contains("fit-width");
      toggle.hidden = !width || width <= element.clientWidth;
      toggle.textContent = fit ? "原始大小" : "查看全图";
      element.tabIndex = toggle.hidden || fit ? -1 : 0;
      // A tall flowchart often starts in the middle. Show its first node.
      if (!toggle.hidden && !fit && svg.viewBox.baseVal.height > width) {
        const first = svg.querySelector("g.node")?.getBoundingClientRect();
        if (first) {
          const left = element.getBoundingClientRect().left;
          element.scrollLeft += first.left - left + (first.width - element.clientWidth) / 2;
        }
      }
    }

    toggle.addEventListener("click", () => {
      element.classList.toggle("fit-width");
      update();
    });
    new ResizeObserver(update).observe(element);
  }

  let revision = 0;
  async function render() {
    const current = ++revision;
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "strict",
      suppressErrorRendering: true,
      theme: document.body.dataset.mdColorScheme === "slate" ? "dark" : "default",
    });
    for (const [index, { element, source }] of diagrams.entries()) {
      try {
        const { svg } = await mermaid.render(`diagram-${current}-${index}`, source);
        if (current !== revision) return;
        element.innerHTML = svg;
        const drawing = element.querySelector("svg");
        const width = drawing.viewBox.baseVal.width;
        if (width > 0) drawing.style.width = `${width}px`;
        if (!element.dataset.processed) enableSizing(element, index);
        element.dataset.processed = "true";
      } catch (error) {
        // Keep the source readable if a new diagram has a syntax error.
        console.warn("Mermaid diagram could not be rendered", error);
      }
    }
  }

  new MutationObserver(render).observe(document.body, {
    attributes: true,
    attributeFilter: ["data-md-color-scheme"],
  });
  render();
})();
