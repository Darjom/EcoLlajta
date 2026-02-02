document.addEventListener("DOMContentLoaded", () => {
  const revealEls = document.querySelectorAll(".ecollajta-reveal");

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) e.target.classList.add("ecollajta-reveal--visible");
      });
    },
    { threshold: 0.12 }
  );

  revealEls.forEach((el) => io.observe(el));
});