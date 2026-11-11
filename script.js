const themeButtons = document.querySelectorAll("[data-set-theme]");

for (const button of themeButtons) {
  button.addEventListener("click", () => {
    const theme = button.dataset.setTheme;
    document.documentElement.dataset.theme = theme;

    for (const option of themeButtons) {
      option.setAttribute("aria-pressed", String(option === button));
    }
  });
}

document.querySelector("#year").textContent = String(new Date().getFullYear());

const contactForm = document.querySelector("#contact-form");

contactForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const formData = new FormData(contactForm);
  const name = formData.get("name").toString().trim();
  const senderEmail = formData.get("email").toString().trim();
  const subject = formData.get("subject").toString().trim();
  const message = formData.get("message").toString().trim();
  const body = `Name: ${name}\nEmail: ${senderEmail}\n\n${message}`;
  const mailto = `mailto:mbudayasevias@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  window.location.href = mailto;
});
