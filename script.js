// --- Theme Management with Persistence ---
const THEME_STORAGE_KEY = "sm_portfolio_theme";
const themeButtons = document.querySelectorAll("[data-set-theme]");

function applyTheme(theme, save = true) {
  document.documentElement.dataset.theme = theme;
  for (const option of themeButtons) {
    option.setAttribute("aria-pressed", String(option.dataset.setTheme === theme));
  }
  if (save) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (_) {}
  }
}

// Initialize theme from storage or system preference
const savedTheme = (() => {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY);
  } catch (_) {
    return null;
  }
})();

if (savedTheme) {
  applyTheme(savedTheme, false);
} else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
  applyTheme("dark", false);
} else {
  applyTheme("light", false);
}

for (const button of themeButtons) {
  button.addEventListener("click", () => {
    applyTheme(button.dataset.setTheme);
  });
}

// Dynamic Footer Year
const yearElem = document.querySelector("#year");
if (yearElem) {
  yearElem.textContent = String(new Date().getFullYear());
}

// --- ScrollSpy Active Navigation Link ---
const sections = document.querySelectorAll("section[id], header[id]");
const navLinks = document.querySelectorAll(".main-nav .nav-link");

if ("IntersectionObserver" in window && sections.length > 0) {
  const observerOptions = {
    root: null,
    rootMargin: "-25% 0px -65% 0px",
    threshold: 0,
  };

  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute("id");
        navLinks.forEach((link) => {
          const href = link.getAttribute("href");
          if (href === `#${id}`) {
            link.classList.add("active");
          } else {
            link.classList.remove("active");
          }
        });
      }
    });
  }, observerOptions);

  sections.forEach((section) => sectionObserver.observe(section));
}

// --- Interactive 3D Parallax Tilt for Hero Note ---
const heroNote = document.querySelector("#hero-note");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (heroNote && !prefersReducedMotion && window.innerWidth > 860) {
  let isHovered = false;

  heroNote.addEventListener("mouseenter", () => {
    isHovered = true;
    heroNote.style.transition = "transform .1s ease-out, box-shadow .25s ease-out";
  });

  heroNote.addEventListener("mousemove", (event) => {
    if (!isHovered) return;
    const rect = heroNote.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    const rotateX = -(y / (rect.height / 2)) * 6;
    const rotateY = (x / (rect.width / 2)) * 6;
    heroNote.style.transform = `perspective(800px) rotate(${2 + rotateY * 0.2}deg) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
  });

  heroNote.addEventListener("mouseleave", () => {
    isHovered = false;
    heroNote.style.transition = "transform .35s ease-out, box-shadow .25s ease-out";
    heroNote.style.transform = "rotate(2deg)";
  });
}

// --- Floating Back to Top Button ---
const backToTopBtn = document.querySelector("#back-to-top");
if (backToTopBtn) {
  window.addEventListener("scroll", () => {
    if (window.scrollY > 380) {
      backToTopBtn.classList.add("visible");
    } else {
      backToTopBtn.classList.remove("visible");
    }
  }, { passive: true });

  backToTopBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

// --- 1-Click Copy Buttons for Contact Details ---
const copyButtons = document.querySelectorAll(".copy-btn[data-copy]");
copyButtons.forEach((button) => {
  button.addEventListener("click", async () => {
    const textToCopy = button.getAttribute("data-copy");
    if (!textToCopy) return;

    try {
      await navigator.clipboard.writeText(textToCopy);
      const textSpan = button.querySelector(".copy-text");
      const originalText = textSpan ? textSpan.textContent : "Copy";
      
      button.classList.add("copied");
      if (textSpan) textSpan.textContent = "Copied!";

      setTimeout(() => {
        button.classList.remove("copied");
        if (textSpan) textSpan.textContent = originalText;
      }, 1800);
    } catch (_) {
      // Fallback if clipboard API is blocked
      const input = document.createElement("input");
      input.value = textToCopy;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      button.classList.add("copied");
      setTimeout(() => button.classList.remove("copied"), 1800);
    }
  });
});

// --- Enhanced Contact Form with Live Feedback & Fallback ---
const contactForm = document.querySelector("#contact-form");
const formFeedback = document.querySelector("#form-feedback");

if (contactForm) {
  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const formData = new FormData(contactForm);
    const name = formData.get("name").toString().trim();
    const senderEmail = formData.get("email").toString().trim();
    const subject = formData.get("subject").toString().trim();
    const message = formData.get("message").toString().trim();
    const body = `Name: ${name}\nEmail: ${senderEmail}\n\n${message}`;
    const mailto = `mailto:mbudayasevias@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    if (formFeedback) {
      formFeedback.innerHTML = `
        <strong>Email client launched!</strong> If your app didn't open automatically:
        <br>
        <a href="${mailto}" target="_blank">Click here to send directly</a> or 
        <button type="button" class="inline-copy-btn" id="copy-form-msg">Copy message body</button>
      `;
      formFeedback.style.display = "block";

      const copyMsgBtn = formFeedback.querySelector("#copy-form-msg");
      if (copyMsgBtn) {
        copyMsgBtn.addEventListener("click", async () => {
          try {
            await navigator.clipboard.writeText(body);
            copyMsgBtn.textContent = "Copied!";
            setTimeout(() => { copyMsgBtn.textContent = "Copy message body"; }, 2000);
          } catch (_) {}
        });
      }
    }

    window.location.href = mailto;
  });
}

// --- Protected CV Dialog & Password Access ---
const cvDialog = document.querySelector("#cv-dialog");
const cvForm = document.querySelector("#cv-form");
const cvPassword = document.querySelector("#cv-password");
const cvMessage = document.querySelector("#cv-message");
const cvSubmit = cvForm ? cvForm.querySelector('button[type="submit"]') : null;
const cvTriggers = document.querySelectorAll("#open-cv, #hero-open-cv, #about-open-cv");
const closeCvBtn = document.querySelector("#close-cv");
const toggleCvPasswordBtn = document.querySelector("#toggle-cv-password");

if (cvDialog && cvForm) {
  cvTriggers.forEach((btn) => {
    btn.addEventListener("click", () => {
      cvMessage.textContent = "";
      cvMessage.removeAttribute("data-error");
      cvDialog.showModal();
      if (cvPassword) cvPassword.focus();
    });
  });

  if (closeCvBtn) {
    closeCvBtn.addEventListener("click", () => cvDialog.close());
  }

  // Close modal when clicking the dimmed backdrop
  cvDialog.addEventListener("click", (event) => {
    if (event.target === cvDialog) {
      cvDialog.close();
    }
  });

  // Password visibility toggle
  if (toggleCvPasswordBtn && cvPassword) {
    toggleCvPasswordBtn.addEventListener("click", () => {
      const isPassword = cvPassword.getAttribute("type") === "password";
      cvPassword.setAttribute("type", isPassword ? "text" : "password");
      toggleCvPasswordBtn.setAttribute("title", isPassword ? "Hide password" : "Show password");
      toggleCvPasswordBtn.setAttribute("aria-label", isPassword ? "Hide password" : "Show password");
      toggleCvPasswordBtn.innerHTML = isPassword ? `<span class="toggle-eye" aria-hidden="true">🔒</span>` : `<span class="toggle-eye" aria-hidden="true">👁</span>`;
    });
  }

  cvForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    cvMessage.textContent = "";
    cvMessage.removeAttribute("data-error");

    const documentTab = window.open("about:blank", "_blank");
    if (!documentTab) {
      cvMessage.textContent = "Allow pop-ups for this site to open the CV.";
      cvMessage.dataset.error = "true";
      return;
    }

    if (cvSubmit) cvSubmit.disabled = true;
    cvMessage.textContent = "Checking access…";

    try {
      const response = await fetch("/api/view-cv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: cvPassword.value }),
      });

      if (response.status === 401) {
        documentTab.close();
        cvMessage.textContent = "That password didn’t match. Please try again.";
        cvMessage.dataset.error = "true";
        cvPassword.select();
        return;
      }

      if (!response.ok) {
        documentTab.close();
        cvMessage.textContent = response.status === 503
          ? "CV access isn’t configured yet. Please try again later or request via email."
          : "The CV couldn’t be opened. Please try again later.";
        cvMessage.dataset.error = "true";
        return;
      }

      const cvUrl = URL.createObjectURL(await response.blob());
      documentTab.opener = null;
      documentTab.location.replace(cvUrl);
      cvDialog.close();
      cvForm.reset();
      window.setTimeout(() => URL.revokeObjectURL(cvUrl), 10 * 60 * 1000);
    } catch {
      documentTab.close();
      cvMessage.textContent = "Could not connect to CV service. (Running static locally? Use Vercel dev or email request).";
      cvMessage.dataset.error = "true";
    } finally {
      if (cvSubmit) cvSubmit.disabled = false;
    }
  });
}
