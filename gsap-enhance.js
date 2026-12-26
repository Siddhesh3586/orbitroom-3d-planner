/* OrbitRoom GSAP layer — furniture-drop personality: blocks settle with a
   soft elastic thud, rail swatches fan in. No-op without GSAP or with
   reduced motion; never hides content (from() tweens only). */
(function () {
  if (!window.gsap) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var gsap = window.gsap;
  if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);

  gsap.from(".topbar", { y: -34, opacity: 0, duration: 0.55, ease: "power3.out" });
  gsap.from(".intro h1, .intro .lede, .intro .kicker", {
    y: 26, opacity: 0, duration: 0.7, stagger: 0.09, ease: "back.out(1.6)"
  });
  gsap.from(".ledger", { y: 30, rotation: 1.4, opacity: 0, duration: 0.8, delay: 0.15, ease: "elastic.out(1,0.65)" });
  gsap.from(".rail-block", {
    x: -34, opacity: 0, duration: 0.6, stagger: 0.1, delay: 0.2, ease: "back.out(1.4)"
  });
  gsap.from(".palette button", {
    y: 16, scale: 0.85, opacity: 0, duration: 0.45, stagger: 0.035, delay: 0.45, ease: "back.out(2.2)"
  });
  gsap.from(".stage-card", { y: 44, opacity: 0, duration: 0.85, delay: 0.25, ease: "elastic.out(1,0.7)" });
  gsap.from(".plan-card", {
    y: 44, opacity: 0, duration: 0.8, ease: "power3.out",
    scrollTrigger: window.ScrollTrigger ? { trigger: ".plan-card", start: "top 92%" } : undefined
  });
  gsap.from(".verdict-main, .saved", {
    y: 36, opacity: 0, duration: 0.7, stagger: 0.12, ease: "back.out(1.5)",
    scrollTrigger: window.ScrollTrigger ? { trigger: ".verdict", start: "top 90%" } : undefined
  });
  // count-up the ledger numbers once
  document.querySelectorAll(".ledger dd span").forEach(function (el) {
    var target = parseFloat(el.textContent) || 0;
    if (!target) return;
    var obj = { v: 0 };
    gsap.to(obj, {
      v: target, duration: 1.1, delay: 0.35, ease: "power2.out",
      onUpdate: function () { el.textContent = Math.round(obj.v); },
      onComplete: function () { el.textContent = target; }
    });
  });
})();
