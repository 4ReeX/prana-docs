const pages = [
  ...(window.PRANA_MAIN_PAGES || []),
  ...(window.PRANA_SCENARIO_PAGES || []),
];

const pageNav = document.querySelector("#pageNav");
const sectionNav = document.querySelector("#sectionNav");
const pageTitle = document.querySelector("#pageTitle");
const pageLead = document.querySelector("#pageLead");
const pageMeta = document.querySelector("#pageMeta");
const blocksRoot = document.querySelector("#blocks");
const copyPage = document.querySelector("#copyPage");
const search = document.querySelector("#search");
const toast = document.querySelector("#toast");

let currentPage = pages[0];

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function slug(value) {
  return value
    .toLowerCase()
    .replaceAll(" ", "-")
    .replace(/[^\wа-яё-]/gi, "");
}

function itemText(item) {
  return typeof item === "string" ? item : item.text;
}

function itemHtml(item) {
  if (typeof item === "string") return escapeHtml(item);
  return `<a href="${escapeHtml(item.href)}" data-page-link="${escapeHtml(
    item.href.replace("#", "")
  )}">${escapeHtml(item.text)}</a>`;
}

function blockText(block) {
  const parts = [block.title];
  if (block.script) parts.push(block.script.join("\n\n"));
  if (block.items) parts.push(block.items.map((item) => `- ${itemText(item)}`).join("\n"));
  return parts.filter(Boolean).join("\n\n");
}

function pageText(page) {
  const meta = Object.entries(page.meta || {})
    .map(([key, value]) => `${key}: ${value}`)
    .join("\n");
  const blocks = page.blocks.map(blockText).join("\n\n---\n\n");
  return [page.title, page.lead, meta, blocks].filter(Boolean).join("\n\n");
}

function showToast() {
  toast.classList.add("visible");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("visible"), 1300);
}

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
  } else {
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.top = "-9999px";
    document.body.appendChild(field);
    field.select();
    document.execCommand("copy");
    field.remove();
  }
  showToast();
}

function filteredPages() {
  const query = search.value.trim().toLowerCase();
  if (!query) return pages;
  return pages.filter((page) => pageText(page).toLowerCase().includes(query));
}

function renderNav(list = pages) {
  pageNav.innerHTML = list
    .map(
      (page) => `
        <button class="nav-button ${page.id === currentPage.id ? "active" : ""}" type="button" data-page="${page.id}">
          ${escapeHtml(page.title)}
        </button>
      `
    )
    .join("");
}

function renderPage(page) {
  currentPage = page;
  document.title = `PRANA: ${page.title}`;
  pageTitle.textContent = page.title;
  pageLead.textContent = page.lead;

  pageMeta.innerHTML = Object.entries(page.meta || {})
    .map(
      ([label, value]) => `
        <article class="meta-card">
          <div class="meta-label">${escapeHtml(label)}</div>
          <p>${escapeHtml(value)}</p>
        </article>
      `
    )
    .join("");

  sectionNav.innerHTML = page.blocks
    .map((block) => `<a href="#${slug(block.title)}">${escapeHtml(block.title)}</a>`)
    .join("");

  blocksRoot.innerHTML = page.blocks
    .map((block, index) => {
      const id = slug(block.title);
      const body = [
        ...(block.script || []).map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`),
        block.items
          ? `<ul>${block.items.map((item) => `<li>${itemHtml(item)}</li>`).join("")}</ul>`
          : "",
      ].join("");

      return `
        <article id="${id}" class="copy-block" data-index="${index}">
          <div class="block-head">
            <div class="block-title">
              <span class="block-type">${escapeHtml(block.type)}</span>
              <h2>${escapeHtml(block.title)}</h2>
            </div>
            <button class="copy" type="button" data-copy="${index}">Копировать</button>
          </div>
          <div class="block-body ${block.script ? "script" : ""}">
            ${body}
          </div>
        </article>
      `;
    })
    .join("");

  renderNav(filteredPages());
}

pageNav.addEventListener("click", (event) => {
  const button = event.target.closest("[data-page]");
  if (!button) return;
  const page = pages.find((item) => item.id === button.dataset.page);
  if (!page) return;
  history.replaceState(null, "", `#${page.id}`);
  renderPage(page);
  window.scrollTo({ top: 0, behavior: "smooth" });
});

document.addEventListener("click", (event) => {
  const link = event.target.closest("[data-page-link]");
  if (!link) return;
  const page = pages.find((item) => item.id === link.dataset.pageLink);
  if (!page) return;
  event.preventDefault();
  history.replaceState(null, "", `#${page.id}`);
  renderPage(page);
  window.scrollTo({ top: 0, behavior: "smooth" });
});

blocksRoot.addEventListener("click", (event) => {
  const button = event.target.closest("[data-copy]");
  if (!button) return;
  const block = currentPage.blocks[Number(button.dataset.copy)];
  copyText(blockText(block));
});

copyPage.addEventListener("click", () => copyText(pageText(currentPage)));

search.addEventListener("input", () => {
  const list = filteredPages();
  renderNav(list);
  if (!list.length) {
    pageNav.innerHTML = '<p class="empty">Ничего не найдено</p>';
  }
});

const initial = pages.find((page) => page.id === location.hash.slice(1)) || pages[0];
renderPage(initial);
