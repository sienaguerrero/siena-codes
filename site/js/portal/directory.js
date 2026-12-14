const PAGE_SIZE = 5;
let channel = "all";
let matches = [];
let page = 0;

function renderSites() {
  const list = $("#sites");
  list.replaceChildren(
    ...SITES.map((site) => {
      const li = document.createElement("li");
      li.className = "site";
      li.dataset.channel = site.channel;
      li.dataset.text = `${site.sub} ${site.title} ${site.blurb} ${site.channel} ${site.tags} ${site.opened}`.toLowerCase();
      li.innerHTML = `
        <a class="${site.button}" href="${url(site)}" aria-hidden="true" tabindex="-1">${site.sub}<br><b>.siena.codes</b></a>
        <div class="site-body">
          <h3><a href="${url(site)}">${site.title}</a></h3>
          <p class="addr">${site.sub}.siena.codes</p>
          <p>${site.blurb}</p>
          <p class="meta"><span class="y2k-chip">${site.channel}</span> opened ${site.opened}</p>
        </div>
        <a class="y2k-btn visit" href="${url(site)}">Visit &raquo;</a>`;
      return li;
    })
  );
}

function renderChannels() {
  const ul = $("#channels");
  ul.querySelector(".count").textContent = ` (${SITES.length})`;
  const names = [...new Set(SITES.map((s) => s.channel))];
  for (const name of names) {
    const n = SITES.filter((s) => s.channel === name).length;
    const li = document.createElement("li");
    li.innerHTML = `<button type="button" data-channel="${name}">${name}<span class="count"> (${n})</span></button>`;
    ul.append(li);
  }
  ul.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    channel = btn.dataset.channel;
    ul.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b === btn));
    filter();
  });
}

function filter() {
  const words = $("#q").value.toLowerCase().split(/\s+/).filter(Boolean);
  matches = [...document.querySelectorAll(".site")].filter(
    (li) =>
      (channel === "all" || li.dataset.channel === channel) &&
      words.every((w) => li.dataset.text.includes(w))
  );
  const shown = matches.length;
  $("#sites").style.minHeight = "";
  showPage(0);
  $("#empty").hidden = shown > 0;
  const filtered = shown !== SITES.length;
  $("#result-note").textContent = filtered ? `${shown} of ${SITES.length} sites` : `${SITES.length} sites`;
}

function showPage(n) {
  page = n;
  const first = page * PAGE_SIZE;
  const onPage = matches.slice(first, first + PAGE_SIZE);
  document.querySelectorAll(".site").forEach((li) => (li.hidden = !onPage.includes(li)));
  $("#pager").hidden = matches.length <= PAGE_SIZE;
  $("#pager-note").textContent = `${first + 1} to ${first + onPage.length} of ${matches.length}`;
  $("#pager-back").setAttribute("aria-disabled", page === 0);
  $("#pager-next").setAttribute("aria-disabled", first + PAGE_SIZE >= matches.length);
}

function wirePager() {
  $("#pager").addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn || btn.getAttribute("aria-disabled") === "true") return;
    $("#sites").style.minHeight = `${$("#sites").offsetHeight}px`;
    showPage(page + (btn.id === "pager-next" ? 1 : -1));
    const directory = $("#directory");
    if (directory.getBoundingClientRect().top < 0) {
      directory.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    }
  });
  addEventListener("resize", () => ($("#sites").style.minHeight = ""));
}

function wireSearch() {
  $("#search").addEventListener("submit", (e) => {
    e.preventDefault();
    filter();
    $("#directory").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  });
  $("#q").addEventListener("input", filter);
  $("#clear").addEventListener("click", () => {
    $("#q").value = "";
    channel = "all";
    document.querySelectorAll("#channels button").forEach((b) => b.classList.toggle("on", b.dataset.channel === "all"));
    filter();
  });
}
