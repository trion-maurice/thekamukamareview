const articles = [
  {
    title: "Constitutionalism, Character, and the Fragility of Public Trust",
    category: "Law & Public Affairs",
    excerpt: "A meditation on law, leadership, and the moral imagination required to sustain democratic societies.",
    date: "January 18, 2026",
    read: "12 min read",
    keywords: "constitutional law democracy governance leadership public trust Africa",
    content: `
      <p>This is the full content for the 'Constitutionalism' article. In a real implementation, this would be a complete essay with proper formatting.</p>
      <p>The design intentionally combines the atmosphere of an academic journal with the accessibility of a high-end editorial magazine. The purpose is to allow complex ideas to breathe without visual noise.</p>
      <div class="pullquote">“A serious platform must do more than publish words; it must cultivate trust in the mind behind them.”</div>
      <p>Articles may include footnotes, references, legal authorities, biblical citations, academic sources, and downloadable PDF versions where appropriate. The result is a platform capable of housing scholarship, commentary, and reflection in one coherent intellectual identity.</p>
      <div class="notes">
        <h3>References & Notes</h3>
        <p>[1] Example footnote or legal citation. <br> [2] Example biblical, academic, or policy reference.</p>
      </div>
    `
  },
  {
    title: "The Discipline of Hidden Faithfulness",
    category: "Faith",
    excerpt: "On character, obedience, ambition, and the spiritual formation of leaders.",
    date: "January 12, 2026",
    read: "9 min read",
    keywords: "faith Christianity discipleship leadership character Bible",
    content: `
      <p>This is the full article content for 'The Discipline of Hidden Faithfulness'.</p>
      <p>It explores themes of character, obedience, and the quiet, unseen work that underpins public life and leadership. True formation happens not in the spotlight, but in the disciplined, daily choices made when no one is watching.</p>
    `
  },
  {
    title: "Why Success Without Formation Becomes Dangerous",
    category: "Philosophy",
    excerpt: "A reflection on achievement, desire, responsibility, and the inner life.",
    date: "January 8, 2026",
    read: "8 min read",
    keywords: "success morality character ambition human behaviour philosophy",
    content: `<p>Full content for the 'Success Without Formation' article goes here.</p>`
  },
  {
    title: "Notes from a Quiet Morning",
    category: "Journal",
    excerpt: "Personal observations on silence, books, prayer, and intellectual patience.",
    date: "January 4, 2026",
    read: "5 min read",
    keywords: "journal personal reflection travel notes books prayer",
    content: `<p>Full content for the 'Notes from a Quiet Morning' article goes here.</p>`
  },
  {
    title: "Artificial Intelligence and the Future of Legal Responsibility",
    category: "Public Affairs",
    excerpt: "How emerging technologies challenge law, ethics, accountability, and public policy.",
    date: "December 28, 2025",
    read: "11 min read",
    keywords: "AI artificial intelligence technology law ethics policy",
    content: `<p>Full content for the 'Artificial Intelligence' article goes here.</p>`
  },
  {
    title: "The Moral Architecture of Criminal Justice",
    category: "Law",
    excerpt: "Punishment, mercy, deterrence, rehabilitation, and the limits of state power.",
    date: "December 19, 2025",
    read: "14 min read",
    keywords: "criminal law justice punishment jurisprudence legal philosophy",
    content: `<p>Full content for 'The Moral Architecture of Criminal Justice' article goes here.</p>`
  },
  {
    title: "On the Virtue of Reading Old Books",
    category: "Philosophy",
    excerpt:
      "Exploring how classic literature and ancient philosophy shape modern thought and character.",
    date: "February 05, 2026",
    read: "8 min read",
    keywords: "books reading philosophy history literature classics",
    content: `<p>Full content for 'On the Virtue of Reading Old Books' article goes here.</p>`
  }
];

// Function to render articles into a grid
function renderArticles(targetElementId, filterCategory = null, showDate = true) {
  const targetGrid = document.getElementById(targetElementId);
  if (!targetGrid) return;

  targetGrid.innerHTML = ''; // Clear existing content

  const articlesToRender = filterCategory
    ? articles.filter(article => article.category.split(' & ').map(c => c.toLowerCase()).includes(filterCategory.toLowerCase()))
    : articles;

  articlesToRender.forEach((article) => {
    const originalIndex = articles.indexOf(article); // Get original index for openArticle
    const card = document.createElement("article");
    card.className = "article-card reveal";
    card.onclick = () => openArticle(originalIndex);

    const metaContent = showDate
      ? `<span>${article.date}</span><span>·</span><span>${article.read}</span>`
      : `<span>${article.read}</span>`;

    card.innerHTML = `
      <span class="tag">${article.category}</span>
      <div>
        <h3>${article.title}</h3>
        <p>${article.excerpt}</p>
      </div>
      <div class="meta">${metaContent}</div>
    `;
    targetGrid.appendChild(card);
    observer.observe(card); // CRITICAL: Observe the new card for the reveal animation
  });
}

// Mobile menu
const menuBtn = document.getElementById("menuBtn");
const navMenu = document.getElementById("navMenu");

if (menuBtn && navMenu) {
  menuBtn.addEventListener("click", () => {
    navMenu.classList.toggle("active");
  });
}

// Dark mode
const darkBtn = document.getElementById("darkBtn");

if (darkBtn) {
  darkBtn.addEventListener("click", () => {
    document.body.classList.toggle("dark");
    localStorage.setItem("theme", document.body.classList.contains("dark") ? "dark" : "light");
  });
}

if (localStorage.getItem("theme") === "dark") {
  document.body.classList.add("dark");
}

// Scroll progress
const topProgress = document.getElementById("topProgress");

window.addEventListener("scroll", () => {
  if (topProgress) {
    const scrolled = window.scrollY;
    const height = document.documentElement.scrollHeight - window.innerHeight;
    const percentage = (scrolled / height) * 100;
    topProgress.style.width = percentage + "%";
  }
});

// Reveal animation
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
    }
  });
}, { threshold: 0.12 });

// Search
const searchBtn = document.getElementById("searchBtn");
const searchOverlay = document.getElementById("searchOverlay");
const closeSearch = document.getElementById("closeSearch");
const searchInput = document.getElementById("searchInput");
const searchResults = document.getElementById("searchResults");

if (searchBtn && searchOverlay && searchInput) {
  searchBtn.addEventListener("click", () => {
    searchOverlay.classList.add("active");
    searchInput.focus();
    renderSearchResults("");
  });
}

if (closeSearch && searchOverlay) {
  closeSearch.addEventListener("click", () => {
    searchOverlay.classList.remove("active");
  });
}

if (searchOverlay) {
  searchOverlay.addEventListener("click", (e) => {
    if (e.target === searchOverlay) {
      searchOverlay.classList.remove("active");
    }
  });
}

if (searchInput) {
  searchInput.addEventListener("input", (e) => {
    renderSearchResults(e.target.value);
  });
}

function renderSearchResults(query) {
  const q = query.toLowerCase();

  const results = articles.filter(article =>
    article.title.toLowerCase().includes(q) ||
    article.category.toLowerCase().includes(q) ||
    article.excerpt.toLowerCase().includes(q) ||
    article.keywords.toLowerCase().includes(q)
  );

  if (searchResults) {
    searchResults.innerHTML = results.length
      ? results.map((article) => {
          const index = articles.indexOf(article);
          return `
            <div class="result-item" onclick="openArticle(${index}); closeSearchOverlay();">
              <h4>${article.title}</h4>
              <small>${article.category} · ${article.read}</small>
            </div>
          `;
        }).join("")
      : `<p style="color: var(--muted); padding: 16px;">No results found.</p>`;
  }
}

function closeSearchOverlay() {
  if (searchOverlay) {
    searchOverlay.classList.remove("active");
  }
}

// Article modal
const articleModal = document.getElementById("articleModal");
const modalTitle = document.getElementById("modalTitle");
const modalCategory = document.getElementById("modalCategory");
const modalMeta = document.getElementById("modalMeta");
const articleProgress = document.getElementById("articleProgress");
const modalContent = document.getElementById("modalContent");

function openArticle(index) {
  const article = articles[index];

  if (modalTitle && modalCategory && modalMeta && articleModal && articleProgress && modalContent) {
    modalTitle.textContent = article.title;
    modalCategory.textContent = article.category;
    modalMeta.textContent = `${article.date} · ${article.read}`;
    modalContent.innerHTML = article.content || "<p>Article content coming soon.</p>";

    articleModal.classList.add("active");
    document.body.style.overflow = "hidden";
    articleModal.scrollTop = 0;
    articleProgress.style.width = "0%";
  }
}

function closeArticle() {
  if (articleModal) {
    articleModal.classList.remove("active");
    document.body.style.overflow = "";
  }
}

if (articleModal) {
  articleModal.addEventListener("scroll", () => {
    if (articleProgress) {
      const scrolled = articleModal.scrollTop;
      const height = articleModal.scrollHeight - articleModal.clientHeight;
      const percentage = (scrolled / height) * 100;
      articleProgress.style.width = percentage + "%";
    }
  });
}

function shareArticle() {
  if (modalTitle) {
    const title = modalTitle.textContent;

    if (navigator.share) {
      navigator.share({
        title,
        text: "Read this article from The Kamukama Review.",
        url: window.location.href
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert("Article link copied to clipboard.");
    }
  }
}

// Newsletter
const newsletterForm = document.getElementById("newsletterForm");

if (newsletterForm) {
  newsletterForm.addEventListener("submit", (e) => {
    e.preventDefault();
    alert("Thank you for subscribing to The Kamukama Review.");
    newsletterForm.reset();
  });
}

// Keyboard shortcuts
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeSearchOverlay();
    closeArticle();
  }

  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (searchOverlay && searchInput) {
      searchOverlay.classList.add("active");
      searchInput.focus();
    }
  }
});

// Page-specific content rendering on DOMContentLoaded
document.addEventListener("DOMContentLoaded", () => {
  // Observe all initially revealed elements
  document.querySelectorAll(".reveal").forEach(el => observer.observe(el));

  const path = window.location.pathname;
  let pageName = path.substring(path.lastIndexOf("/") + 1);
  if (pageName === "" || pageName === "index.html") {
    pageName = "index.html";
  }

  // A map to associate page names with their rendering logic
  const pageRenderers = {
    "index.html": () => {
      renderArticles("articlesGrid");
      const recommendedGrid = document.getElementById("recommendedReadingGrid");
      if (recommendedGrid) {
        const recommendedIndices = [1, 2, 3]; // Curated list
        recommendedIndices.forEach(index => {
          const article = articles[index];
          const card = document.createElement("article");
          card.className = "article-card reveal";
          card.onclick = () => openArticle(index);
          card.innerHTML = `
            <span class="tag">${article.category}</span>
            <div><h3>${article.title}</h3><p>${article.excerpt}</p></div>
            <div class="meta"><span>${article.read}</span></div>`;
          recommendedGrid.appendChild(card);
          observer.observe(card); // Observe the newly created recommended card
        });
      }
    },
    "articles.html": () => {
      renderArticles("latestArticlesGrid");
      const recommendedArticlesGrid = document.getElementById("recommendedArticlesGrid");
      if (recommendedArticlesGrid) {
        // Render a curated list of recommended articles
        const recommendedIndices = [1, 2, 3]; // Example: indices of recommended articles
        const recommended = recommendedIndices.map(i => articles[i]);
        recommended.forEach((article) => {
          const originalIndex = articles.indexOf(article);
          const card = document.createElement("article");
          card.className = "article-card reveal";
          card.onclick = () => openArticle(originalIndex);
          card.innerHTML = `
          <span class="tag">${article.category}</span>
          <div>
            <h3>${article.title}</h3>
            <p>${article.excerpt}</p>
          </div>
          <div class="meta"><span>${article.read}</span></div>
        `;
          recommendedArticlesGrid.appendChild(card);
          observer.observe(card); // Observe the newly created recommended card
        });
      }
    },
    "law.html": () => renderArticles("categoryArticlesGrid", "Law"),
    "public-affairs.html": () => renderArticles("categoryArticlesGrid", "Public Affairs"),
    "faith.html": () => renderArticles("categoryArticlesGrid", "Faith"),
    "philosophy.html": () => renderArticles("categoryArticlesGrid", "Philosophy"),
    "journal.html": () => renderArticles("categoryArticlesGrid", "Journal"),
  };

  // Execute the renderer for the current page, if it exists
  if (pageRenderers[pageName]) {
    pageRenderers[pageName]();
  }

});