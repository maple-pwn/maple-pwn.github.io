import { getDocument, GlobalWorkerOptions } from "../pdfjs/build/pdf.mjs";

GlobalWorkerOptions.workerSrc = new URL("../pdfjs/build/pdf.worker.mjs", import.meta.url).href;

const pages = document.getElementById("pdfPagesContainer");
const indicator = document.getElementById("pageIndicator");
const zoomIn = document.getElementById("btnZoomIn");
const zoomOut = document.getElementById("btnZoomOut");
const download = document.getElementById("btnDownload");
const initialZoom = 120;

function showError(message) {
  document.getElementById("pdfSpinner").hidden = true;
  document.getElementById("pdfStateText").textContent = message;
}

async function display(pdf) {
  const first = await pdf.getPage(1);
  const size = first.getViewport({ scale: initialZoom / 100 });
  pages.style.setProperty("--page-width", size.width + "px");
  pages.style.setProperty("--page-ratio", size.width + " / " + size.height);
  const active = new Map();
  let zoom = initialZoom;

  // A slot keeps its place when its canvas is discarded. Mixed-size pages
  // inherit the first page's dimensions until their actual size is known.
  for (let number = 1; number <= pdf.numPages; number++) {
    const slot = document.createElement("div");
    slot.className = "pdf-page-slot";
    slot.dataset.pageNum = number;
    pages.appendChild(slot);
  }
  document.getElementById("pdfState").style.display = "none";
  pages.style.display = "block";

  function release(slot) {
    const job = active.get(slot);
    if (!job) return;
    active.delete(slot);
    job.task?.cancel();
    job.page?.cleanup();
    slot.replaceChildren();
  }

  async function draw(slot) {
    if (active.has(slot)) return;
    const job = {};
    active.set(slot, job);
    try {
      const page = await pdf.getPage(Number(slot.dataset.pageNum));
      if (active.get(slot) !== job) return;
      job.page = page;
      const actual = page.getViewport({ scale: initialZoom / 100 });
      if (actual.width !== size.width || actual.height !== size.height) {
        slot.style.setProperty("--page-width", actual.width + "px");
        slot.style.setProperty("--page-ratio", actual.width + " / " + actual.height);
      }
      const { width, height } = slot.getBoundingClientRect();
      // Cap the bitmap size on high-DPI phones and at maximum zoom.
      const density = Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 2, Math.sqrt(8000000 / (width * height)));
      const viewport = page.getViewport({ scale: (initialZoom / 100) * width * density / actual.width });
      const canvas = document.createElement("canvas");
      canvas.className = "pdf-page-canvas";
      canvas.dataset.pageNum = slot.dataset.pageNum;
      canvas.setAttribute("aria-label", "第 " + slot.dataset.pageNum + " 页");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      job.task = page.render({ canvasContext: canvas.getContext("2d"), viewport });
      await job.task.promise;
      if (active.get(slot) === job) slot.replaceChildren(canvas);
    } catch (error) {
      if (active.get(slot) !== job) return;
      slot.textContent = "这一页加载失败，可以下载 PDF 阅读。";
      console.error(error);
    }
  }

  function currentPage() {
    let nearest;
    let min = Infinity;
    for (const slot of active.keys()) {
      const rect = slot.getBoundingClientRect();
      const distance = Math.abs(rect.top + rect.height / 2 - window.innerHeight / 2);
      if (distance < min) {
        nearest = slot;
        min = distance;
      }
    }
    return nearest;
  }

  function updateIndicator() {
    const number = currentPage()?.dataset.pageNum || 1;
    const label = number + " / " + pdf.numPages + " 页";
    if (indicator.textContent !== label) indicator.textContent = label;
  }

  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) draw(target);
      else release(target);
    }
    updateIndicator();
  }, { rootMargin: "800px 0px" });
  for (const slot of pages.children) observer.observe(slot);
  window.addEventListener("scroll", updateIndicator, { passive: true });

  function refresh() {
    for (const slot of Array.from(active.keys())) {
      release(slot);
      draw(slot);
    }
  }

  function updateToolbar() {
    document.getElementById("zoomLabel").textContent = zoom + "%";
    zoomOut.disabled = zoom <= 40;
    zoomIn.disabled = zoom >= 300;
  }

  function changeZoom(delta) {
    const next = Math.max(40, Math.min(300, zoom + delta));
    if (next === zoom) return;
    const slot = currentPage();
    const rect = slot?.getBoundingClientRect();
    const center = window.innerHeight / 2;
    zoom = next;
    pages.style.setProperty("--page-zoom", zoom / initialZoom);
    updateToolbar();
    if (rect) {
      // Keep the same part of the current page under the viewport center.
      const resized = slot.getBoundingClientRect();
      const offset = resized.top + (center - rect.top) * resized.height / rect.height;
      window.scrollBy({ top: offset - center, behavior: "instant" });
    }
    refresh();
  }

  let lastWidth = pages.clientWidth;
  new ResizeObserver(() => {
    if (lastWidth !== pages.clientWidth) {
      lastWidth = pages.clientWidth;
      refresh();
    }
  }).observe(pages);
  zoomIn.addEventListener("click", () => changeZoom(20));
  zoomOut.addEventListener("click", () => changeZoom(-20));
  pages.addEventListener("wheel", event => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    changeZoom(event.deltaY < 0 ? 20 : -20);
  }, { passive: false });
  updateToolbar();
  updateIndicator();
}

async function openDocument() {
  const file = new URLSearchParams(location.search).get("file")
    || document.getElementById("pdfViewer").dataset.pdfFile;
  if (!file) {
    showError("请在地址中指定 PDF 文件，例如 ?file=/resources/pdfs/study/crypto-review.pdf");
    return;
  }

  let url;
  try {
    url = new URL(file, location.href);
  } catch {
    showError("无效的 PDF 文件路径");
    return;
  }
  if (url.origin !== location.origin || !["https:", "http:"].includes(url.protocol)) {
    showError("无效的 PDF 文件路径");
    return;
  }
  download.style.display = "inline-flex";
  download.addEventListener("click", () => {
    const link = document.createElement("a");
    link.href = url.href;
    link.download = url.pathname.split("/").pop();
    link.click();
  });
  const pdf = await getDocument(url.href).promise;
  if (!pdf.numPages) return showError("PDF 文件为空，没有可显示的页面");
  await display(pdf);
}

openDocument().catch(error => {
  console.error(error);
  showError("PDF 加载失败，可以尝试下载原文件。");
});
