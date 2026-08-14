const PROJECT_ID = "kubw9i37";
const DATASET = "production";

const QUERY = encodeURIComponent(`*[_type == "article"] | order(date desc){
  _id,
  title,
  category,
  excerpt,
  date,
  readTime,
  keywords,
  content
}`);

const URL = `https://${PROJECT_ID}.api.sanity.io/v2021-10-21/data/query/${DATASET}?query=${QUERY}`;

let articles = [];

async function fetchArticlesFromSanity() {
  try {
    const response = await fetch(URL);
    const data = await response.json();
    
    if (data.result && data.result.length > 0) {
      articles = data.result.map(item => ({
        _id: item._id,
        title: item.title || "",
        category: item.category || "General",
        excerpt: item.excerpt || "",
        date: item.date ? new Date(item.date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "",
        read: item.readTime || "5 min read",
        keywords: item.keywords || "",
        content: item.content || ""
      }));

      // Force render on the current page
      renderCurrentPage();
    }
  } catch (error) {
    console.error("Sanity fetch error:", error);
  }
}

function renderCurrentPage() {
  const path = window.location.pathname;
  let pageName = path.substring(path.lastIndexOf("/") + 1) || "index.html";
  
  if (pageName === "articles.html") {
    renderArticles("latestArticlesGrid");
  } else if (pageName === "index.html" || pageName === "") {
    renderArticles("articlesGrid");
  } else if (pageName === "law.html") {
    renderArticles("categoryArticlesGrid", "Law");
  } else if (pageName === "faith.html") {
    renderArticles("categoryArticlesGrid", "Faith");
  } else if (pageName === "philosophy.html") {
    renderArticles("categoryArticlesGrid", "Philosophy");
  } else if (pageName === "public-affairs.html") {
    renderArticles("categoryArticlesGrid", "Public Affairs");
  } else if (pageName === "journal.html") {
    renderArticles("categoryArticlesGrid", "Journal");
  }
}

document.addEventListener("DOMContentLoaded", fetchArticlesFromSanity);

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
    observer.observe(card); // Observe the new card for the reveal animation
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

// Modal handler for recommended or featured items directly from Sanity
function openRecommendedModal(art) {
  if (modalTitle && modalCategory && modalMeta && articleModal && articleProgress && modalContent) {
    const formattedDate = art.date ? new Date(art.date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "";
    
    modalTitle.textContent = art.title || "Untitled";
    modalCategory.textContent = art.category || "General";
    modalMeta.textContent = `${formattedDate ? formattedDate + ' · ' : ''}${art.readTime || art.read || '5 min read'}`;
    modalContent.innerHTML = art.content || "<p>Article content coming soon.</p>";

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
    const emailInput = newsletterForm.querySelector('input[type="email"]');
    if (emailInput && emailInput.value) {
      const email = emailInput.value;
      const whatsappNumber = "256777880569";
      const message = encodeURIComponent(
        `Hello, I would like to subscribe to The Kamukama Review newsletter with my email: ${email}`
      );
      const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${message}`;

      window.open(whatsappUrl, "_blank");

      newsletterForm.reset();
    }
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
    "index.html": () => renderArticles("articlesGrid"),
    "articles.html": () => renderArticles("latestArticlesGrid"),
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

// Fetch Hero, Quote, and About content from Sanity
async function fetchPageContent() {
  try {
    // 1. Fetch Hero Section
    const heroData = await fetch(`https://${PROJECT_ID}.api.sanity.io/v2021-10-21/data/query/${DATASET}?query=*[_type == "hero"][0]`).then(r => r.json());
    if (heroData.result) {
      const kickerEl = document.querySelector('.hero .kicker');
      const titleEl = document.querySelector('.hero h1');
      const missionEl = document.querySelector('.hero .mission');
      
      if (kickerEl) kickerEl.textContent = heroData.result.kicker;
      if (titleEl) titleEl.textContent = heroData.result.title;
      if (missionEl) missionEl.textContent = heroData.result.mission;
    }

    // 2. Fetch Quote Section
    const quoteData = await fetch(`https://${PROJECT_ID}.api.sanity.io/v2021-10-21/data/query/${DATASET}?query=*[_type == "quote"][0]`).then(r => r.json());
    if (quoteData.result) {
      const quoteEl = document.querySelector('.quote-band blockquote');
      const citeEl = document.querySelector('.quote-band cite');
      
      if (quoteEl) quoteEl.textContent = `“${quoteData.result.quoteText}”`;
      if (citeEl) citeEl.textContent = `— ${quoteData.result.author}`;
    }

    // 3. Fetch About Section
    const aboutQuery = encodeURIComponent(`*[_type == "about"][0]{ heading, teaser, bio, "imageUrl": image.asset->url }`);
    const aboutData = await fetch(`https://${PROJECT_ID}.api.sanity.io/v2021-10-21/data/query/${DATASET}?query=${aboutQuery}`).then(r => r.json());
    if (aboutData.result) {
      const aboutPanel = document.querySelector('#about .panel');
      if (aboutPanel) {
        const headingEl = aboutPanel.querySelector('h2');
        if (headingEl && aboutData.result.heading) {
          headingEl.textContent = aboutData.result.heading;
        }

        const firstP = aboutPanel.querySelector('p');
        
        if (aboutData.result.teaser && firstP) {
          firstP.textContent = aboutData.result.teaser;
        } else if (aboutData.result.bio && aboutData.result.bio.length > 0 && firstP) {
          const firstBlock = aboutData.result.bio[0];
          const text = firstBlock.children ? firstBlock.children.map(c => c.text).join('') : '';
          firstP.textContent = text;
        }
      }

      if (aboutData.result.imageUrl) {
        const portraitEl = document.querySelector('.portrait');
        if (portraitEl) {
          portraitEl.style.backgroundImage = `linear-gradient(rgba(0, 0, 0, 0.12), rgba(0, 0, 0, 0.12)), url('${aboutData.result.imageUrl}')`;
        }
      }
    }
  } catch (error) {
    console.error("Error fetching page content from Sanity:", error);
  }
}

document.addEventListener("DOMContentLoaded", fetchPageContent);

// Fetch Curated Content, Recommended Reading, and Footer Info from Sanity Settings
async function fetchCuratedAndFooterContent() {
  try {
    const settingsQuery = encodeURIComponent(`*[_type == "settings"][0]{
      featuredArticle->{ _id, title, category, excerpt, date, readTime, keywords, content },
      recommendedArticles[]->{ _id, title, category, excerpt, date, readTime, keywords, content },
      tagline,
      email,
      twitter,
      linkedin,
      copyrightText
    }`);

    const settingsRes = await fetch(`https://${PROJECT_ID}.api.sanity.io/v2021-10-21/data/query/${DATASET}?query=${settingsQuery}`);
    const settingsData = await settingsRes.json();

    if (settingsData.result) {
      const { featuredArticle, recommendedArticles, tagline, email, twitter, linkedin, copyrightText } = settingsData.result;

      // 1. Render Featured Hero Essay
      if (featuredArticle) {
        const featuredCard = document.querySelector('.featured-card');
        if (featuredCard) {
          const tagEl = featuredCard.querySelector('.tag');
          const titleEl = featuredCard.querySelector('h2');
          const excerptEl = featuredCard.querySelector('p');
          const metaSpans = featuredCard.querySelectorAll('.meta span');

          if (tagEl) tagEl.textContent = 'Featured Essay';
          if (titleEl) titleEl.textContent = featuredArticle.title;
          if (excerptEl) excerptEl.textContent = featuredArticle.excerpt;
          
          if (metaSpans.length >= 3) {
            metaSpans[0].textContent = featuredArticle.category || 'Law & Public Affairs';
            metaSpans[2].textContent = featuredArticle.readTime || '10 min read';
          }

          featuredCard.onclick = () => openRecommendedModal(featuredArticle);
        }
      }

      // 2. Render Curated Recommended Articles (Targets both #recommendedReadingGrid and #recommendedArticlesGrid)
      if (recommendedArticles && recommendedArticles.length > 0) {
        const recGrid = document.querySelector('#recommendedReadingGrid, #recommendedArticlesGrid');
        if (recGrid) {
          recGrid.innerHTML = ''; // Clear previous content

          recommendedArticles.forEach((art) => {
            const card = document.createElement("article");
            card.className = "article-card reveal visible";
            card.onclick = () => openRecommendedModal(art);

            card.innerHTML = `
              <span class="tag">${art.category || 'General'}</span>
              <div>
                <h3>${art.title}</h3>
                <p>${art.excerpt || ''}</p>
              </div>
              <div class="meta">
                <span>${art.readTime || '5 min read'}</span>
              </div>
            `;
            recGrid.appendChild(card);
            observer.observe(card);
          });
        }
      }

      // 3. Render Footer & Contact Details
      if (tagline) {
        const taglineEl = document.querySelector('footer .tagline, .footer-tagline');
        if (taglineEl) taglineEl.textContent = tagline;
      }
      if (email) {
        const emailLink = document.querySelector('a.social-email, a[href^="mailto:"]');
        if (emailLink) emailLink.href = `mailto:${email}`;
      }
      if (twitter) {
        const twitterLink = document.querySelector('a.social-twitter');
        if (twitterLink) twitterLink.href = twitter;
      }
      if (linkedin) {
        const linkedinLink = document.querySelector('a.social-linkedin');
        if (linkedinLink) linkedinLink.href = linkedin;
      }
      if (copyrightText) {
        const copyEl = document.querySelector('.footer-copyright');
        if (copyEl) copyEl.textContent = copyrightText;
      }
    }
  } catch (error) {
    console.error("Error fetching curated content or settings from Sanity:", error);
  }
}

document.addEventListener("DOMContentLoaded", fetchCuratedAndFooterContent);