// A copy-link icon after each section heading of the Chamfer page (see
// _includes/chamfer/heading-links.liquid). A click copies the page URL with the
// heading's #id and puts that #id in the address bar, without scrolling. If the
// clipboard is not available, the link simply goes to the section, as any
// #link would.
(() => {
  const SVG_NS = "http://www.w3.org/2000/svg";

  // A chain-link icon (Feather, MIT).
  const LINK = ["M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71", "M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"];

  function icon(paths) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    paths.forEach((d) => {
      const path = document.createElementNS(SVG_NS, "path");
      path.setAttribute("d", d);
      svg.appendChild(path);
    });
    return svg;
  }

  async function copy(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    // Older browsers, or a page not served over https.
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    if (!ok) throw new Error("copy failed");
  }

  function addLink(heading) {
    const id = heading.id;
    const link = document.createElement("a");
    link.className = "ch-heading-link";
    link.href = `#${id}`;
    link.setAttribute("aria-label", `Copy link to section: ${heading.textContent.trim()}`);
    link.title = "Copy link to this section";
    link.appendChild(icon(LINK));

    link.addEventListener("click", async (event) => {
      // Stop the jump now: after the await below it would be too late.
      event.preventDefault();
      try {
        await copy(`${location.origin}${location.pathname}${location.search}#${id}`);
      } catch {
        location.hash = id; // no clipboard: go to the section instead
        return;
      }
      history.replaceState(null, "", `#${id}`);
    });

    heading.appendChild(link);
  }

  document.querySelectorAll("d-article h2[id], d-article h3[id]").forEach(addLink);
})();
