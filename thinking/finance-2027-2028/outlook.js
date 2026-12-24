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

  function tradeChart({names, rows}) {
    if (names.length !== 2) throw new Error("请检查两类商品的增长贡献");
    const box = make("div", "fo-bars");
    box.append(legend(names));
    const numbers = rows.flatMap(row => row.values);
    if (numbers.some(n => n < 0)) throw new Error("本图只比较正贡献");
    const max = Math.max(1, Math.ceil(Math.max(...numbers)));
    for (const {label, values} of rows) {
      const group = make("div", "fo-pair");
      group.setAttribute("role", "group");
      group.setAttribute("aria-label", label);
      const year = make("span", "fo-year", label);
      year.setAttribute("aria-hidden", "true");
      group.append(year);
      values.forEach((v, i) => {
        const track = make("div", "fo-track");
        track.setAttribute("aria-hidden", "true");
        const bar = make("span", "fo-bar");
        bar.style.width = (100 * v / max) + "%";
        bar.style.background = colors[i];
        track.append(bar);
        const amount = make("span", "fo-amount", v.toFixed(1));
        amount.prepend(make("span", "fo-sr", names[i] + " "));
        amount.append(make("span","fo-sr"," 个百分点"));
        amount.style.color = colors[i];
        group.append(track, amount);
      });
      box.append(group);
    }
    return box;
  }

  const amount = value => value.toLocaleString("en-US");
  function simpleBars({names, rows}, kind) {
    const capital = kind === "capex";
    if (names.length !== (capital ? 2 : 1)) throw new Error("请核对表格列数");
    const box = make("div", capital ? "fo-stack fo-capital" : "fo-stack");
    const max = Math.max(...rows.map(row => row.values[0]));
    if (capital) box.append(legend(["上年开支", "当年新增"]));
    for (const {label, values} of rows) {
      const [total, growth] = values;
      if (!(total > 0) || (capital && (growth < 0 || growth > total))) {
        throw new Error("请检查总额和增量");
      }
      const row = make("div", "fo-line");
      row.append(make("span", "fo-label", label));
      const description = make("span", "fo-total", amount(total));
      if (capital) {
        description.append(make("span", "fo-gain", "＋" + amount(growth)));
        description.setAttribute("aria-label", "合计 " + total + "，新增 " + growth);
      }
      row.append(description);
      const track = make("div", "fo-track");
      track.setAttribute("aria-hidden", "true");
      const bar = make("span", "fo-bar");
      bar.style.width = 100 * total / max + "%";
      if (capital) {
        const add = make("span", "fo-delta");
        add.style.width = 100 * growth / total + "%";
        bar.append(add);
      }
      track.append(bar);
      row.append(track);
      box.append(row);
    }
    return box;
  }

  const kinds = ["links", "capex", "trade"];
  function enhance(fig) {
    const kind = fig.dataset.chart;
    if (!kinds.includes(kind) || fig.querySelector(".fo-toggle")) return;
    const table = fig.querySelector("table");
    const title = fig.querySelector("p:first-child").textContent.trim();
    const data = getData(table);
    const display = kind === "trade" ? tradeChart(data) : simpleBars(data, kind);
    const tableRoot = table.closest(".md-typeset__scrollwrap") || table;
    const wrapper = make("div", "fo-data");
    wrapper.id = "data-" + kind;
    const toggle = make("button", "fo-toggle", "查看数据表");
    toggle.type = "button";
    toggle.setAttribute("aria-controls", wrapper.id);
    toggle.setAttribute("aria-expanded", "false");
    toggle.addEventListener("click", () => {
      wrapper.hidden = !wrapper.hidden;
      toggle.setAttribute("aria-expanded", String(!wrapper.hidden));
      toggle.textContent = wrapper.hidden ? "查看数据表" : "收起数据表";
    });
    fig.setAttribute("role", "figure");
    fig.setAttribute("aria-label", title);
    table.setAttribute("aria-label", title);
    tableRoot.before(display, toggle, wrapper);
    wrapper.append(tableRoot);
    wrapper.hidden = true;
  }
  document.querySelectorAll(".fo-figure[data-chart]").forEach(fig => {
    try {
      enhance(fig);
    } catch (err) {
      console.warn("保留原始数据表", err);
    }
  });
})();
