/* The three Markdown tables are the only source of chart data. */
(() => {
  "use strict";
  const colors = ["var(--fo-red)", "var(--fo-sea)", "var(--fo-blue)"];
  const make = (tag, cls, value) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (value !== undefined) el.textContent = value;
    return el;
  };

  function getData(table) {
    const cells = row => Array.from(row.cells, c => c.textContent.trim());
    const names = cells(table.tHead.rows[0]).slice(1);
    const rows = Array.from(table.tBodies[0].rows, row => {
      const [label, ...cellsText] = cells(row);
      const values = cellsText.map(v => Number(v.replace(/[,\s%]/g, "").replace("−", "-")));
      if (values.length !== names.length || values.some(v => !Number.isFinite(v))) {
        throw new Error("数据表中有缺失或无效的数值");
      }
      return { label, values };
    });
    if (rows.length < 2) throw new Error("至少需要两行数据");
    return { names, rows };
  }

  function legend(names) {
    const root = make("div", "fo-key");
    names.forEach((name, i) => {
      const label = make("span", "fo-series", name);
      label.style.setProperty("--fo-color", colors[i]);
      root.append(label);
    });
    return root;
  }

  function investmentChart({ rows }) {
    const names = ["2025 年 1—9 月", "2026 年 1—9 月"];
    const ratios = rows.map(({label, values}) => {
      const [cash25, spend25, cash26, spend26] = values;
      if (values.length !== 4 || !(cash25 > 0 && cash26 > 0) || spend25 < 0 || spend26 < 0)
        throw new Error("请核对经营现金流与购建支出");
      return {label, values: [100 * spend25 / cash25, 100 * spend26 / cash26]};
    });
    const box = make("div", "fo-bars");
    const key = legend(names);
    key.append(make("span", "fo-reference", "100%"));
    box.append(key);
    const ceiling = 20 * Math.ceil(Math.max(110, ...ratios.flatMap(r => r.values)) / 20);
    box.style.setProperty("--fo-equal", (10000 / ceiling) + "%");
    for (const {label, values} of ratios) {
      const pair = make("div", "fo-pair");
      pair.setAttribute("role", "group");
      pair.setAttribute("aria-label", label);
      const company = make("span", "fo-year", label);
      company.setAttribute("aria-hidden", "true");
      pair.append(company);
      values.forEach((v, i) => {
        const track = make("div", "fo-track");
        track.setAttribute("aria-hidden", "true");
        const bar = make("span", "fo-bar");
        bar.style.width = (100 * v / ceiling) + "%";
        bar.style.background = colors[i];
        track.append(bar);
        const value = make("span", "fo-amount", v.toFixed(1) + "%");
        value.prepend(make("span","fo-sr",names[i] + " "));
        value.style.color = colors[i];
        pair.append(track, value);
      });
      box.append(pair);
    }
    return box;
  }

  function lineChart({ names, rows }, credit) {
    const signed = v => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v);
    const printValue = v => credit ? signed(v) : v.toFixed(2) + "%";
    const name = credit ? "12 月市场利率变化" : "居民实际消费与收入同比增速";
    const box = make("div", "fo-lines");
    const key = legend(names);
    const focus = make("div", "fo-plot");
    const readout = make("div", "fo-readout");
    const byDate = make("span", "fo-date");
    readout.append(byDate);
    const values = names.map((n, i) => {
      const cell = make("span", "fo-reading");
      cell.style.color = colors[i];
      cell.append(make("span", "fo-mini", n.replace("10 年期美债收益率", "美债收益率")));
      const figure = make("b");
      cell.append(figure);
      readout.append(cell);
      return figure;
    });
    const dateText = row => credit ? "12 月 " + Number(row.label.split("/")[1]) + " 日" : row.label;
    let at = credit ? rows.findIndex(d => d.label === "12/15") : rows.length - 1;
    if (at < 0) at = rows.length - 1;
    focus.tabIndex = 0;
    focus.setAttribute("role", "slider");
    focus.setAttribute("aria-label", name + "，用左右方向键逐期查看");
    focus.setAttribute("aria-valuemin", 1);
    focus.setAttribute("aria-valuemax", rows.length);
    const canvas = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    canvas.setAttribute("aria-hidden", "true");
    canvas.setAttribute("focusable", "false");
    focus.append(canvas);
    box.append(key, focus, readout);
    let x, y, guide, markers, left, right, lastWidth = 0;

    function select(index) {
      at = Math.max(0, Math.min(index, rows.length - 1));
      const row = rows[at];
      byDate.textContent = dateText(row);
      const text = [dateText(row)];
      row.values.forEach((v, i) => {
        const s = printValue(v);
        values[i].textContent = s;
        text.push(names[i] + " " + s + (credit ? " 个基点" : ""));
        markers[i].setAttribute("cx", x(at));
        markers[i].setAttribute("cy", y(v));
      });
      guide.setAttribute("x1", x(at));
      guide.setAttribute("x2", x(at));
      focus.setAttribute("aria-valuenow", at + 1);
      focus.setAttribute("aria-valuetext", text.join("，"));
    }

    function draw() {
      const w = Math.floor(focus.getBoundingClientRect().width);
      if (!w || lastWidth === w) return;
      lastWidth = w;
      const h = w < 460 ? 212 : 242;
      const small = w < 520;
      left = credit ? 36 : 33;
      right = w - (small ? 21 : 25);
      const top = 12, bottom = h - 29;
      const points = rows.flatMap(row => row.values);
      const step = credit ? 10 : 0.5;
      const low = Math.floor(Math.min(...points, 0) / step) * step;
      const high = Math.max(step, Math.ceil(Math.max(...points) / step) * step);
      x = i => left + i * (right - left) / (rows.length - 1);
      y = n => bottom - (n - low) * (bottom - top) / (high - low);
      canvas.setAttribute("viewBox", "0 0 " + w + " " + h);
      canvas.setAttribute("width", "100%");
      canvas.setAttribute("height", h);
      canvas.replaceChildren();
      const svg = (tag, attrs, label) => {
        const node = document.createElementNS(canvas.namespaceURI, tag);
        for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
        if (label !== undefined) node.textContent = label;
        canvas.append(node);
        return node;
      };
      for (let i = low; i <= high; i += step) {
        svg("line", { x1: left, x2: right, y1: y(i), y2: y(i), stroke: i === 0 ? "var(--fo-dim)" : "var(--fo-line)", "stroke-width": i === 0 ? 1.1 : 0.8 });
        svg("text", { x: left - 8, y: y(i) + 4, "text-anchor": "end" }, credit ? signed(i) : i.toFixed(1));
      }
      rows.forEach(({ label }, i) => {
        // Keep the middle of the first graph (15 December) visible on phones.
        if (small && i > 0 && i < rows.length - 1 && (credit ? i % 2 === 0 : i % 2 !== 0)) return;
        if (w < 360 && credit && [1, rows.length - 2].includes(i)) return;
        const tick = credit ? (small ? label.slice(-2) + "日" : label) : label.replace(" ", "");
        svg("text", { x: x(i), y: h - 6, "text-anchor": "middle" }, tick);
      });
      guide = svg("line", { y1: top, y2: bottom, stroke: "var(--fo-dim)", "stroke-dasharray": "3 4" });
      names.forEach((_, i) => {
        const dots = rows.map(({ values }, j) => x(j) + "," + y(values[i]));
        svg("polyline", { points: dots.join(" "), fill: "none", stroke: colors[i], "stroke-width": i === 2 ? 2 : 2.6, "stroke-dasharray": i === 2 ? "5 4" : "none", "stroke-linejoin": "round", "stroke-linecap": "round" });
        rows.forEach(({ values }, j) => svg("circle", { cx: x(j), cy: y(values[i]), r: 2.6, fill: colors[i], stroke: "var(--fo-bg)", "stroke-width": 0.9 }));
      });
      markers = names.map((_, i) => svg("circle", { r: 4.9, stroke: colors[i], "stroke-width": 2.5, fill: "var(--fo-bg)" }));
      select(at);
    }

    function move(event) {
      if (!lastWidth) return;
      const pos = event.clientX - focus.getBoundingClientRect().left;
      select(Math.round((pos - left) * (rows.length - 1) / (right - left)));
    }
    focus.addEventListener("pointerdown", move);
    focus.addEventListener("pointermove", move);
    focus.addEventListener("keydown", event => {
      const keys = { ArrowRight: at + 1, ArrowUp: at + 1, ArrowLeft: at - 1, ArrowDown: at - 1, Home: 0, End: rows.length - 1 };
      if (Object.hasOwn(keys, event.key)) {
        event.preventDefault();
        select(keys[event.key]);
      }
    });
    return { box, draw };
  }

  const redraw = [];
  function enhance(fig) {
    const kind = fig.dataset.chart;
    if (!["credit", "investment", "households"].includes(kind) || fig.querySelector(".fo-toggle")) return;
    const table = fig.querySelector("table");
    const heading = fig.querySelector("p:first-child");
    const title = heading.textContent.trim();
    fig.setAttribute("role", "figure");
    fig.setAttribute("aria-label", title);
    const data = getData(table);
    const display = kind === "investment" ? { box: investmentChart(data) } : lineChart(data, kind === "credit");
    const tableRoot = table.closest(".md-typeset__scrollwrap") || table;
    const wrapper = make("div", "fo-data");
    wrapper.id = "data-" + kind;
    const actions = make("div", "fo-tools");
    const toggle = make("button", "fo-toggle", "查看数据表");
    toggle.type = "button";
    toggle.setAttribute("aria-controls", wrapper.id);
    toggle.setAttribute("aria-expanded", "false");
    toggle.addEventListener("click", () => {
      wrapper.hidden = !wrapper.hidden;
      toggle.setAttribute("aria-expanded", String(!wrapper.hidden));
      toggle.textContent = wrapper.hidden ? "查看数据表" : "收起数据表";
    });
    actions.append(toggle);
    if (kind !== "investment") {
      actions.append(make("span", "fo-help", "点按折线或用方向键查看"));
    }
    table.setAttribute("aria-label", title);
    tableRoot.before(display.box, actions, wrapper);
    wrapper.append(tableRoot);
    if (display.draw) {
      display.draw();
      redraw.push(display.draw);
      if ("ResizeObserver" in window) new ResizeObserver(display.draw).observe(display.box);
    }
    // Hide only after successfully adding a working visual and table toggle.
    wrapper.hidden = true;
  }
  document.querySelectorAll(".fo-figure[data-chart]").forEach(fig => {
    try {
      enhance(fig);
    } catch (err) {
      console.warn("保留原始数据表", err);
    }
  });
  const resize = () => redraw.forEach(draw => draw());
  window.addEventListener("resize", resize);
  window.addEventListener("beforeprint", resize);
  window.addEventListener("afterprint", resize);
})();

