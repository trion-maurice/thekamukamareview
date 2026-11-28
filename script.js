const PROJECT_ID = "kubw9i37";
const DATASET = "production";
const API_URL = `https://${PROJECT_ID}.api.sanity.io/v2021-10-21/data/query/${DATASET}`;
const CONTENT_QUERY = `{
  "articles": *[_type == "article"] | order(date desc){
    _id, "slug": slug.current, title, category, excerpt, date, readTime, keywords,
    "content": coalesce(richContent, content)
  },
  "categories": *[_type == "category"] | order(order asc){
    _id, title, "slug": slug.current, description, order
  },
  "hero": *[_type == "hero"][0]{ kicker, title, mission },
  "quote": *[_type == "quote"][0]{
    "quoteText": coalesce(richText, quoteText),
    author
  },
  "about": *[_type == "about"][0]{
    heading, teaser, bio, "imageUrl": image.asset->url
  },
  "settings": *[_type == "settings"][0]{
    featuredArticle->{ _id, "slug": slug.current, title, category, excerpt, date, readTime, keywords, "content": coalesce(richContent, content) },
    recommendedArticles[]->{ _id, "slug": slug.current, title, category, excerpt, date, readTime, keywords, "content": coalesce(richContent, content) },
    tagline, email, twitter, linkedin, copyrightText
  }
}`;

const categoryPages = {
  "law.html": "law",
  "public-affairs.html": "public-affairs",
  "faith.html": "faith",
  "philosophy.html": "philosophy",
  "journal.html": "journal",
};

const categoryRoutes = {
  law: "law.html",
  "public-affairs": "public-affairs.html",
  faith: "faith.html",
  philosophy: "philosophy.html",
  journal: "journal.html",
};

let articles = [];
let currentArticle = null;
let contentLoaded = false;
let contentLoadError = false;
const READING_LIST_STORAGE_KEY = "kamukama-reading-list";
let readingListNeedsRecoveryNotice = false;

const articleModal = document.getElementById("articleModal");
const modalTitle = document.getElementById("modalTitle");
const modalCategory = document.getElementById("modalCategory");
const modalMeta = document.getElementById("modalMeta");
const articleProgress = document.getElementById("articleProgress");
const modalContent = document.getElementById("modalContent");
const searchOverlay = document.getElementById("searchOverlay");
const searchInput = document.getElementById("searchInput");
const searchResults = document.getElementById("searchResults");
const articleTools = articleModal && articleModal.querySelector(".article-tools");
const downloadPdfButton = articleTools && articleTools.querySelector("button:first-child");
const saveToReadingListButton = articleTools && articleTools.querySelector("button:last-of-type");
let articleActionStatus = null;

if (articleTools) {
  articleActionStatus = document.createElement("span");
  articleActionStatus.className = "article-action-status";
  articleActionStatus.setAttribute("role", "status");
  articleTools.appendChild(articleActionStatus);
}

function showContentSkeletons() {
  document.querySelectorAll(
    "#articlesGrid, #latestArticlesGrid, #categoryArticlesGrid, #recommendedReadingGrid, #readingListGrid",
  ).forEach((grid) => {
    const count = grid.id === "recommendedReadingGrid" ? 1 : 3;
    grid.innerHTML = Array.from({ length: count }, () => `
      <article class="article-card skeleton-card" aria-hidden="true">
        <span class="skeleton skeleton-line"></span>
        <div>
          <h3 class="skeleton skeleton-line"></h3>
          <p class="skeleton skeleton-lines"></p>
        </div>
        <div class="skeleton skeleton-line"></div>
      </article>
    `).join("");
  });

  const categoryGrid = document.getElementById("categoryGrid");
  if (categoryGrid) {
    categoryGrid.innerHTML = Array.from({ length: 5 }, () => `
      <div class="category-card skeleton-card" aria-hidden="true">
        <h3 class="skeleton skeleton-line"></h3>
        <p class="skeleton skeleton-line"></p>
      </div>
    `).join("");
  }

  document.querySelectorAll(
    ".footer-links .social-twitter[href='#'], .footer-links .social-linkedin[href='#'], .footer-links .social-email[href='mailto:contact@example.com']",
  ).forEach((link) => { link.hidden = true; });
}

function setLoadingComplete(element) {
  if (element) element.setAttribute("aria-busy", "false");
}

function setEmptyState(container, message = "No published content yet.") {
  if (!container) return;
  container.replaceChildren();
  const status = document.createElement("p");
  status.className = "content-status";
  status.textContent = message;
  container.appendChild(status);
  setLoadingComplete(container);
}

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

function categoriesFor(article) {
  return String(article.category || "General")
    .split("&")
    .map((category) => category.trim())
    .filter(Boolean);
}

function makeArticleCard(article, showDate = true) {
  const card = document.createElement("article");
  card.className = "article-card reveal";
  card.tabIndex = 0;
  card.setAttribute("role", "button");
  card.addEventListener("click", () => openArticle(article));
  card.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openArticle(article);
    }
  });

  const tag = document.createElement("span");
  tag.className = "tag";
  tag.textContent = article.category || "";

  const copy = document.createElement("div");
  const title = document.createElement("h3");
  title.textContent = article.title || "Untitled";
  const excerpt = document.createElement("p");
  excerpt.textContent = article.excerpt || "";
  copy.append(title, excerpt);

  const meta = document.createElement("div");
  meta.className = "meta";
  meta.textContent = [
    showDate ? formatDate(article.date) : "",
    article.readTime || "",
  ].filter(Boolean).join(" · ");

  card.append(tag, copy, meta);
  return card;
}

function renderArticles(gridId, category) {
  const grid = document.getElementById(gridId);
  if (!grid) return;

  const visibleArticles = category
    ? articles.filter((article) => categoriesFor(article)
      .some((value) => value.toLowerCase() === category.toLowerCase()))
    : articles;

  grid.replaceChildren();
  if (!visibleArticles.length) {
    setEmptyState(grid);
    return;
  }
  visibleArticles.forEach((article) => grid.appendChild(makeArticleCard(article)));
  setLoadingComplete(grid);
  grid.querySelectorAll(".reveal").forEach((card) => observer.observe(card));
}

function renderCategories(categoryDocuments) {
  const grid = document.getElementById("categoryGrid");
  if (!grid) return;

  const counts = new Map();
  articles.forEach((article) => {
    categoriesFor(article).forEach((category) => {
      const key = category.toLowerCase();
      counts.set(key, (counts.get(key) || 0) + 1);
    });
  });

  grid.replaceChildren();
  if (!Array.isArray(categoryDocuments) || !categoryDocuments.length) {
    setEmptyState(grid);
    return;
  }

  categoryDocuments.forEach((category) => {
    const route = categoryRoutes[String(category.slug || "").toLowerCase()];
    if (!route) return;
    const link = document.createElement("a");
    link.className = "category-card";
    link.href = route;
    const title = document.createElement("h3");
    title.textContent = category.title || "";
    const description = document.createElement("p");
    description.textContent = category.description || "";
    const total = document.createElement("small");
    const count = counts.get(String(category.title || "").toLowerCase()) || 0;
    total.textContent = `${count} ${count === 1 ? "article" : "articles"}`;
    link.append(title, description, total);
    grid.appendChild(link);
  });
  if (!grid.childElementCount) {
    setEmptyState(grid);
    return;
  }
  setLoadingComplete(grid);
}

function safePortableTextHref(href) {
  const value = typeof href === "string" ? href.trim() : "";
  return /^(https?:\/\/|mailto:|tel:)/i.test(value) ? value : "";
}

function renderPortableText(container, blocks) {
  container.replaceChildren();
  if (typeof blocks === "string") {
    blocks = blocks
      .split(/\n\s*\n/)
      .map((text) => text.trim())
      .filter(Boolean)
      .map((text) => ({
        _type: "block",
        children: [{ _type: "span", text, marks: [] }],
      }));
  }
  if (!Array.isArray(blocks)) return;

  const blockTags = {
    normal: "p",
    h1: "h1",
    h2: "h2",
    h3: "h3",
    h4: "h4",
    blockquote: "blockquote",
  };
  let listStack = [];

  const renderInline = (element, block) => {
    const markDefs = new Map((block.markDefs || []).map((definition) => [definition._key, definition]));
    (block.children || []).forEach((child) => {
      if (child._type !== "span") return;
      let node = document.createTextNode(child.text || "");
      (child.marks || []).forEach((mark) => {
        const definition = markDefs.get(mark);
        let wrapper;
        if (definition && definition._type === "link") {
          const href = safePortableTextHref(definition.href);
          if (href) {
            wrapper = document.createElement("a");
            wrapper.href = href;
            if (/^https?:\/\//i.test(href)) {
              wrapper.target = "_blank";
              wrapper.rel = "noopener noreferrer";
            }
          }
        } else {
          const tag = {
            strong: "strong",
            em: "em",
            underline: "u",
            "strike-through": "s",
            code: "code",
          }[mark];
          if (tag) wrapper = document.createElement(tag);
        }
        if (wrapper) {
          wrapper.appendChild(node);
          node = wrapper;
        }
      });
      element.appendChild(node);
    });
  };

  blocks.forEach((block) => {
    if (!block || block._type !== "block") return;
    if (block.listItem === "bullet" || block.listItem === "number") {
      const listType = block.listItem === "number" ? "ol" : "ul";
      const level = Math.max(1, Math.min(Number(block.level) || 1, listStack.length + 1));
      while (listStack.length > level) listStack.pop();
      if (listStack.length === level && listStack[level - 1].type !== listType) {
        listStack.pop();
      }
      while (listStack.length < level) {
        const parent = listStack.length
          ? listStack[listStack.length - 1].lastItem
          : container;
        if (!parent) break;
        const list = document.createElement(listType);
        parent.appendChild(list);
        listStack.push({ type: listType, element: list, lastItem: null });
      }
      const currentList = listStack[listStack.length - 1];
      if (!currentList) return;
      const item = document.createElement("li");
      renderInline(item, block);
      currentList.element.appendChild(item);
      currentList.lastItem = item;
      return;
    }

    listStack = [];
    const tag = blockTags[block.style] || "p";
    const element = document.createElement(tag);
    renderInline(element, block);
    container.appendChild(element);
  });
}

function renderArticleBody(article) {
  if (!modalContent) return;
  renderPortableText(modalContent, article.content || []);
}

function getArticleUrl(article) {
  const key = article.slug || article._id;
  if (!key) throw new Error("Article has no slug or ID for a shareable URL.");
  const url = new URL(window.location.href);
  url.searchParams.set("article", key);
  return url.toString();
}

function showArticleActionMessage(message) {
  if (articleActionStatus) articleActionStatus.textContent = message;
}

function readReadingList() {
  const stored = window.localStorage.getItem(READING_LIST_STORAGE_KEY);
  if (stored === null) return [];
  if (stored.trim() === "undefined") {
    window.localStorage.removeItem(READING_LIST_STORAGE_KEY);
    readingListNeedsRecoveryNotice = true;
    console.warn("Discarded an invalid reading list value; save articles again to rebuild the list.");
    return [];
  }
  const readingList = JSON.parse(stored);
  if (!Array.isArray(readingList) || !readingList.every((item) => item && typeof item.id === "string")) {
    throw new TypeError("Saved reading list data has an invalid shape.");
  }
  return readingList;
}

function updateReadingListButton() {
  if (!saveToReadingListButton || !currentArticle) return;
  try {
    const key = currentArticle._id || currentArticle.slug;
    if (!key) throw new Error("Article has no ID for the reading list.");
    const isSaved = readReadingList().some((saved) => saved && saved.id === key);
    saveToReadingListButton.textContent = isSaved
      ? "Remove from Reading List"
      : "Save to Reading List";
    saveToReadingListButton.setAttribute("aria-pressed", String(isSaved));
  } catch (error) {
    console.error("Unable to read the reading list:", error);
    showArticleActionMessage("Your reading list could not be loaded on this device.");
  }
}

function toggleSavedArticle() {
  if (!currentArticle) return;
  const key = currentArticle._id || currentArticle.slug;
  if (!key) {
    showArticleActionMessage("This article could not be saved because it has no ID.");
    return;
  }

  try {
    const readingList = readReadingList();
    const savedIndex = readingList.findIndex((saved) => saved && saved.id === key);
    if (savedIndex >= 0) {
      readingList.splice(savedIndex, 1);
      showArticleActionMessage("Removed from your reading list.");
    } else {
      readingList.push({
        id: key,
        slug: currentArticle.slug || "",
        title: currentArticle.title || "Untitled",
        category: currentArticle.category || "",
        excerpt: currentArticle.excerpt || "",
        date: currentArticle.date || "",
        readTime: currentArticle.readTime || "",
        url: getArticleUrl(currentArticle),
      });
      showArticleActionMessage("Saved to your reading list on this device.");
    }
    window.localStorage.setItem(READING_LIST_STORAGE_KEY, JSON.stringify(readingList));
    readingListNeedsRecoveryNotice = false;
    updateReadingListButton();
  } catch (error) {
    console.error("Unable to update the reading list:", error);
    showArticleActionMessage("Could not update your reading list. Check this browser's storage settings.");
  }
}

function downloadArticlePdf() {
  if (!currentArticle) return;
  showArticleActionMessage('Choose "Save as PDF" in your browser print dialog.');
  window.print();
}

function openArticle(article) {
  if (!article || !articleModal || !modalTitle || !modalCategory || !modalMeta) return;
  currentArticle = article;
  window.history.replaceState(window.history.state, "", getArticleUrl(article));
  if (articleActionStatus) articleActionStatus.textContent = "";
  updateReadingListButton();
  modalTitle.textContent = article.title || "Untitled";
  modalCategory.textContent = article.category || "";
  modalMeta.textContent = [formatDate(article.date), article.readTime].filter(Boolean).join(" · ");
  renderArticleBody(article);
  articleModal.classList.add("active");
  document.body.style.overflow = "hidden";
  articleModal.scrollTop = 0;
  if (articleProgress) articleProgress.style.width = "0%";
}

function closeArticle() {
  if (!articleModal) return;
  articleModal.classList.remove("active");
  document.body.style.overflow = "";
  currentArticle = null;
  const url = new URL(window.location.href);
  if (url.searchParams.has("article")) {
    url.searchParams.delete("article");
    window.history.replaceState(window.history.state, "", url.toString());
  }
  if (articleActionStatus) articleActionStatus.textContent = "";
}

function renderSearchResults(query) {
  if (!searchResults) return;
  searchResults.replaceChildren();

  if (contentLoadError) {
    searchResults.textContent = "Unable to load articles right now.";
    return;
  }
  if (!contentLoaded) {
    searchResults.textContent = "Loading articles…";
    return;
  }

  const term = query.trim().toLowerCase();
  const results = articles.filter((article) =>
    [article.title, article.category, article.excerpt, article.keywords]
      .some((value) => String(value || "").toLowerCase().includes(term))
  );
  if (!results.length) {
    searchResults.textContent = term ? "No results found." : "No published articles yet.";
    return;
  }

  results.forEach((article) => {
    const result = document.createElement("button");
    result.className = "result-item";
    result.type = "button";
    const title = document.createElement("h4");
    title.textContent = article.title || "Untitled";
    const meta = document.createElement("small");
    meta.textContent = [article.category, article.readTime].filter(Boolean).join(" · ");
    result.append(title, meta);
    result.addEventListener("click", () => {
      openArticle(article);
      closeSearchOverlay();
    });
    searchResults.appendChild(result);
  });
}

function closeSearchOverlay() {
  if (searchOverlay) searchOverlay.classList.remove("active");
}

function renderHero(hero) {
  const section = document.querySelector(".hero");
  const copy = document.querySelector(".hero-copy");
  if (!section || !copy) return;

  const fields = [
    [copy.querySelector(".kicker"), hero && hero.kicker],
    [copy.querySelector("h1"), hero && hero.title],
    [copy.querySelector(".mission"), hero && hero.mission],
  ];
  const hasContent = fields.some(([, value]) => Boolean(value));
  if (!hasContent) {
    fields.forEach(([element]) => {
      if (element) {
        element.classList.remove("skeleton", "skeleton-line", "skeleton-lines");
        element.textContent = "";
      }
    });
    copy.hidden = true;
    copy.setAttribute("aria-busy", "false");
    const grid = section.querySelector(".hero-grid");
    if (grid) grid.classList.add("featured-only");
    return;
  }

  fields.forEach(([element, value]) => {
    if (!element) return;
    element.classList.remove("skeleton", "skeleton-line", "skeleton-lines");
    element.textContent = value || "";
    element.hidden = !value;
  });
  copy.hidden = false;
  copy.setAttribute("aria-busy", "false");
}

function renderFeaturedArticle(article) {
  const card = document.querySelector(".featured-card");
  if (!card) return;
  if (!article) {
    card.hidden = true;
    const section = card.closest(".hero");
    if (section && section.querySelector(".hero-copy").hidden) section.hidden = true;
    return;
  }

  const tag = card.querySelector(".tag");
  const title = card.querySelector("h2");
  const excerpt = card.querySelector(".featured-content p");
  const meta = card.querySelector(".meta");
  [tag, title, excerpt].forEach((element) => {
    if (element) element.classList.remove("skeleton", "skeleton-line", "skeleton-lines");
  });
  if (tag) tag.textContent = article.category || "";
  if (title) title.textContent = article.title || "Untitled";
  if (excerpt) {
    excerpt.textContent = article.excerpt || "";
    excerpt.hidden = !article.excerpt;
  }
  if (meta) meta.textContent = [formatDate(article.date), article.readTime].filter(Boolean).join(" · ");

  card.hidden = false;
  card.setAttribute("aria-busy", "false");
  card.tabIndex = 0;
  card.addEventListener("click", () => openArticle(article));
  card.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openArticle(article);
    }
  });
}

function renderQuote(quote) {
  const band = document.querySelector(".quote-band");
  if (!band) return;
  const section = band.closest("section");
  const blockquote = band.querySelector("blockquote");
  const cite = band.querySelector("cite");
  const hasQuoteText = Array.isArray(quote && quote.quoteText)
    ? quote.quoteText.some((block) =>
        Array.isArray(block.children) && block.children.some((child) => Boolean(child.text)),
      )
    : Boolean(quote && quote.quoteText);
  if (!quote || (!hasQuoteText && !quote.author)) {
    if (section) section.hidden = true;
    return;
  }
  if (blockquote) {
    blockquote.classList.remove("skeleton", "skeleton-lines");
    renderPortableText(blockquote, quote.quoteText || []);
    blockquote.setAttribute("aria-busy", "false");
  }
  if (cite) {
    cite.classList.remove("skeleton", "skeleton-line");
    cite.textContent = quote.author || "";
    cite.hidden = !quote.author;
  }
}

function renderAbout(about) {
  const section = document.getElementById("about");
  if (!section) return;
  const panel = section.querySelector(".panel");
  const heading = panel && panel.querySelector("h2");
  const copy = panel && panel.querySelector("[data-about-copy]");
  const portrait = section.querySelector(".portrait");

  if (!about || (!about.heading && !about.teaser && !(about.bio && about.bio.length))) {
    section.hidden = true;
    return;
  }

  if (heading) {
    heading.classList.remove("skeleton", "skeleton-line");
    heading.textContent = about.heading || "";
    heading.hidden = !about.heading;
  }
  if (copy) {
    const isAboutPage = window.location.pathname.toLowerCase().endsWith("/about.html");
    if (isAboutPage) {
      renderPortableText(copy, about.bio || []);
    } else if (about.teaser) {
      renderPortableText(copy, about.teaser);
    } else {
      renderPortableText(copy, (about.bio || []).slice(0, 1));
    }
  }
  if (portrait) {
    portrait.classList.remove("skeleton", "skeleton-line", "skeleton-lines");
    portrait.setAttribute("aria-busy", "false");
    if (about.imageUrl) {
      portrait.style.backgroundImage =
        `linear-gradient(rgba(0, 0, 0, 0.12), rgba(0, 0, 0, 0.12)), url("${about.imageUrl}")`;
    } else {
      portrait.hidden = true;
    }
  }
  if (panel) {
    panel.setAttribute("aria-busy", "false");
    panel.querySelectorAll(".skeleton").forEach((element) => {
      element.classList.remove("skeleton", "skeleton-line", "skeleton-lines");
    });
  }
}

function renderRecommended(recommended) {
  document.querySelectorAll("#recommendedReadingGrid").forEach((grid) => {
    grid.replaceChildren();
    if (!Array.isArray(recommended) || !recommended.length) {
      setEmptyState(grid);
      return;
    }
    recommended.forEach((article) => grid.appendChild(makeArticleCard(article, false)));
    setLoadingComplete(grid);
    grid.querySelectorAll(".reveal").forEach((card) => observer.observe(card));
  });
}

function renderReadingList() {
  const grid = document.getElementById("readingListGrid");
  if (!grid) return;

  let savedArticles;
  try {
    savedArticles = readReadingList();
  } catch (error) {
    console.error("Unable to load the reading list:", error);
    setEmptyState(grid, "Your reading list could not be loaded from this browser.");
    return;
  }

  grid.replaceChildren();
  if (!savedArticles.length) {
    const message = readingListNeedsRecoveryNotice
      ? "Your saved list contained invalid data and was cleared. Please save the articles again."
      : "Your reading list is empty. Save an article to see it here.";
    readingListNeedsRecoveryNotice = false;
    setEmptyState(grid, message);
    return;
  }

  savedArticles.forEach((saved) => {
    const article = articles.find(
      (item) => item._id === saved.id || (saved.slug && item.slug === saved.slug),
    );
    const entry = document.createElement("div");
    entry.className = "reading-list-item";

    if (article) {
      const card = makeArticleCard(article);
      entry.appendChild(card);
      observer.observe(card);
    } else {
      const unavailable = document.createElement("article");
      unavailable.className = "article-card reading-list-unavailable";
      const title = document.createElement("h3");
      title.textContent = saved.title || "Unavailable article";
      const message = document.createElement("p");
      message.textContent = "This article is no longer published.";
      unavailable.append(title, message);
      entry.appendChild(unavailable);
    }

    const removeButton = document.createElement("button");
    removeButton.className = "btn reading-list-remove";
    removeButton.type = "button";
    removeButton.textContent = "Remove from Reading List";
    removeButton.addEventListener("click", () => removeSavedArticle(saved.id));
    entry.appendChild(removeButton);
    grid.appendChild(entry);
  });
  setLoadingComplete(grid);
}

function removeSavedArticle(articleId) {
  try {
    const savedArticles = readReadingList().filter((saved) => saved.id !== articleId);
    window.localStorage.setItem(READING_LIST_STORAGE_KEY, JSON.stringify(savedArticles));
    renderReadingList();
  } catch (error) {
    console.error("Unable to remove the article from the reading list:", error);
    setEmptyState(
      document.getElementById("readingListGrid"),
      "Could not update your reading list. Check this browser's storage settings.",
    );
  }
}

function renderFooter(settings = {}) {
  const socialLinks = [
    [".social-email", settings.email ? `mailto:${settings.email}` : ""],
    [".social-twitter", settings.twitter || ""],
    [".social-linkedin", settings.linkedin || ""],
  ];
  socialLinks.forEach(([selector, href]) => {
    document.querySelectorAll(selector).forEach((link) => {
      link.hidden = !href;
      if (href) link.href = href;
    });
  });
  document.querySelectorAll(".footer-email-text").forEach((element) => {
    element.textContent = settings.email || "";
  });
  document.querySelectorAll(".footer-copyright").forEach((element) => {
    element.textContent = settings.copyrightText || "";
    element.hidden = !settings.copyrightText;
  });
  document.querySelectorAll("footer .tagline, .footer-tagline").forEach((element) => {
    element.textContent = settings.tagline || "";
    element.hidden = !settings.tagline;
  });
}

function renderPageArticles(categoryDocuments) {
  const fileName = window.location.pathname.split("/").pop() || "index.html";
  const categorySlug = categoryPages[fileName];
  if (categorySlug) {
    const category = (categoryDocuments || []).find((item) => item.slug === categorySlug);
    const heading = document.querySelector("[data-category-heading]");
    if (heading) {
      heading.classList.remove("skeleton", "skeleton-line");
      heading.textContent = category ? `${category.title} Articles` : "Category unavailable";
    }
    if (category) renderArticles("categoryArticlesGrid", category.title);
    else setEmptyState(document.getElementById("categoryArticlesGrid"), "This category is not configured in Sanity.");
  } else if (fileName === "articles.html") {
    renderArticles("latestArticlesGrid");
  } else if (fileName === "index.html") {
    renderArticles("articlesGrid");
  }
}

function showLoadError() {
  const message = "Content could not be loaded. Please try again later.";
  document.querySelectorAll(
    "#articlesGrid, #latestArticlesGrid, #categoryArticlesGrid, #recommendedReadingGrid, #categoryGrid, #readingListGrid",
  ).forEach((grid) => setEmptyState(grid, message));
  document.querySelectorAll(".hero-copy, .featured-card, .quote-band, #about").forEach((element) => {
    element.hidden = true;
  });
  document.querySelectorAll("[data-category-heading]").forEach((heading) => {
    heading.classList.remove("skeleton", "skeleton-line");
    heading.textContent = "Content unavailable";
  });
}

async function loadSanityContent() {
  try {
    const response = await fetch(`${API_URL}?query=${encodeURIComponent(CONTENT_QUERY)}`);
    if (!response.ok) throw new Error(`Sanity request failed with status ${response.status}`);
    const payload = await response.json();
    if (!payload || !payload.result) throw new Error("Sanity returned no content result.");

    const result = payload.result;
    articles = Array.isArray(result.articles) ? result.articles : [];
    contentLoaded = true;

    renderHero(result.hero);
    renderFeaturedArticle(result.settings && result.settings.featuredArticle);
    renderQuote(result.quote);
    renderAbout(result.about);
    renderRecommended(result.settings && result.settings.recommendedArticles);
    renderCategories(result.categories);
    renderPageArticles(result.categories);
    renderReadingList();
    renderFooter(result.settings || {});
    const requestedArticleKey = new URLSearchParams(window.location.search).get("article");
    if (requestedArticleKey) {
      const requestedArticle = articles.find(
        (article) => article.slug === requestedArticleKey || article._id === requestedArticleKey,
      );
      if (requestedArticle) openArticle(requestedArticle);
    }
    if (searchOverlay && searchOverlay.classList.contains("active")) {
      renderSearchResults(searchInput ? searchInput.value : "");
    }
  } catch (error) {
    console.error("Unable to load site content from Sanity:", error);
    contentLoadError = true;
    contentLoaded = true;
    showLoadError();
    if (searchOverlay && searchOverlay.classList.contains("active")) {
      renderSearchResults(searchInput ? searchInput.value : "");
    }
  }
}

const menuBtn = document.getElementById("menuBtn");
const navMenu = document.getElementById("navMenu");
if (navMenu && !navMenu.querySelector('a[href="reading-list.html"]')) {
  const readingListItem = document.createElement("li");
  const readingListLink = document.createElement("a");
  readingListLink.href = "reading-list.html";
  readingListLink.textContent = "Reading List";
  if (window.location.pathname.toLowerCase().endsWith("/reading-list.html")) {
    readingListLink.setAttribute("aria-current", "page");
  }
  readingListItem.appendChild(readingListLink);
  navMenu.appendChild(readingListItem);
}
if (menuBtn && navMenu) {
  menuBtn.addEventListener("click", () => navMenu.classList.toggle("active"));
}

const darkBtn = document.getElementById("darkBtn");
if (darkBtn) {
  darkBtn.addEventListener("click", () => {
    document.body.classList.toggle("dark");
    localStorage.setItem("theme", document.body.classList.contains("dark") ? "dark" : "light");
  });
}
if (localStorage.getItem("theme") === "dark") document.body.classList.add("dark");

const topProgress = document.getElementById("topProgress");
window.addEventListener("scroll", () => {
  if (!topProgress) return;
  const height = document.documentElement.scrollHeight - window.innerHeight;
  const percentage = height > 0 ? (window.scrollY / height) * 100 : 0;
  topProgress.style.width = `${percentage}%`;
});

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) entry.target.classList.add("visible");
  });
}, { threshold: 0.12 });

const searchBtn = document.getElementById("searchBtn");
const closeSearch = document.getElementById("closeSearch");
if (searchBtn && searchOverlay && searchInput) {
  searchBtn.addEventListener("click", () => {
    searchOverlay.classList.add("active");
    searchInput.focus();
    renderSearchResults(searchInput.value);
  });
}
if (closeSearch) closeSearch.addEventListener("click", closeSearchOverlay);
if (searchOverlay) {
  searchOverlay.addEventListener("click", (event) => {
    if (event.target === searchOverlay) closeSearchOverlay();
  });
}
if (searchInput) {
  searchInput.addEventListener("input", () => renderSearchResults(searchInput.value));
}

if (articleModal) {
  articleModal.addEventListener("scroll", () => {
    if (!articleProgress) return;
    const height = articleModal.scrollHeight - articleModal.clientHeight;
    const percentage = height > 0 ? (articleModal.scrollTop / height) * 100 : 0;
    articleProgress.style.width = `${percentage}%`;
  });
}

async function shareArticle() {
  if (!currentArticle || !modalTitle) return;
  const title = currentArticle.title || modalTitle.textContent;
  let url;
  try {
    url = getArticleUrl(currentArticle);
  } catch (error) {
    console.error("Unable to create an article link:", error);
    showArticleActionMessage("This article could not be shared.");
    return;
  }
  const shareData = {
    title,
    text: `Read "${title}" from The Kamukama Review.`,
    url,
  };
  if (navigator.share) {
    try {
      await navigator.share(shareData);
      showArticleActionMessage("Article shared.");
      return;
    } catch (error) {
      if (error.name === "AbortError") return;
      console.error("Unable to share article:", error);
    }
  }

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(url);
      showArticleActionMessage("Article link copied to clipboard.");
    } else {
      window.prompt("Copy this article link:", url);
      showArticleActionMessage("Copy the article link from the prompt to share it.");
    }
  } catch (error) {
    console.error("Unable to copy article link:", error);
    showArticleActionMessage("Unable to share the article from this browser.");
  }
}

if (downloadPdfButton) {
  downloadPdfButton.addEventListener("click", downloadArticlePdf);
}
if (saveToReadingListButton) {
  saveToReadingListButton.addEventListener("click", toggleSavedArticle);
}

const newsletterForm = document.getElementById("newsletterForm");
if (newsletterForm) {
  newsletterForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const emailInput = newsletterForm.querySelector('input[type="email"]');
    if (!emailInput || !emailInput.value) return;
    const message = encodeURIComponent(
      `Hello, I would like to subscribe to The Kamukama Review newsletter with my email: ${emailInput.value}`,
    );
    window.open(`https://wa.me/256777880569?text=${message}`, "_blank", "noopener,noreferrer");
    newsletterForm.reset();
  });
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeSearchOverlay();
    closeArticle();
  }
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    if (searchOverlay && searchInput) {
      searchOverlay.classList.add("active");
      searchInput.focus();
      renderSearchResults(searchInput.value);
    }
  }
});

showContentSkeletons();
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));
  loadSanityContent();
});
