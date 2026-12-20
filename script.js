/* ==================================================
   01. DOM ELEMENTS & CONFIGURATION
================================================== */

const root = document.documentElement;

const reduced = matchMedia("(prefers-reduced-motion: reduce)");

const sections = [...document.querySelectorAll("[data-theme]")];

const links = [...document.querySelectorAll(".links a")];

/* Primary Colour Palette (RGB) */

const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
const nav = document.querySelector("nav"),
  bar = document.querySelector("#indicator"),
  arc = document.querySelector("#arc");
function updatePage() {
  const max = root.scrollHeight - innerHeight;
  arc.style.setProperty("--sweep", clamp(scrollY / Math.max(1, max)) + "turn");
  const link = links
    .filter(
      (a) =>
        document.querySelector(a.hash).getBoundingClientRect().top <
        innerHeight * 0.38,
    )
    .pop();
  const active =
    scrollY >= max - 3
      ? links.at(-1)
      : document.querySelector("#skills").getBoundingClientRect().top <
          innerHeight * 0.38
        ? null
        : link;
  links.forEach((a) => {
    a.classList.toggle("active", a === active);
    if (a === active) a.setAttribute("aria-current", "location");
    else a.removeAttribute("aria-current");
  });
  bar.style.opacity = active ? 1 : 0;
  if (active) {
    const rect = active.getBoundingClientRect();
    bar.style.width = rect.width + "px";
    bar.style.transform =
      "translateX(" + (rect.left - nav.getBoundingClientRect().left) + "px)";
  }
  document
    .querySelector(".parallax")
    .style.setProperty(
      "--parallax",
      reduced.matches ? "0px" : Math.min(44, scrollY * 0.07) + "px",
    );
}
addEventListener("scroll", updatePage, { passive: true });
addEventListener("resize", updatePage);
updatePage();
document.querySelector("#year").textContent = new Date().getFullYear();
if (!reduced.matches && "IntersectionObserver" in window) {
  root.classList.add("motion");
  const observer = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("visible");
          observer.unobserve(e.target);
        }
      }),
    { threshold: 0.03 },
  );
  document.querySelectorAll(".skill-grid div").forEach((el, i) => {
    el.classList.add("reveal");
    el.style.setProperty("--delay", (i % 5) * 65 + "ms");
  });
  document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
}
// Project carousel. Allow two full seconds of reading time after settling.
const track = document.querySelector("#project-track");
const cards = [...track.querySelectorAll(".card")];
const dots = document.querySelector(".dots");
const count = cards.length,
  hold = 2000,
  duration = 600;
let pos = 0,
  goal = 0,
  frame = 0,
  timer,
  dragging = null,
  hovered = false,
  inView = false;
const wrap = (n) => ((n % count) + count) % count;
const shortest = (n) => wrap(n + count / 2) - count / 2;
const spacing = () => cards[0].offsetWidth * 0.48;

function draw() {
  const current = wrap(Math.round(pos)),
    stride = spacing();
  cards.forEach((card, i) => {
    const d = shortest(i - pos),
      distance = Math.abs(d);
    card.style.visibility = distance >= 2 ? "hidden" : "visible";
    card.style.setProperty("--offset", clamp(d, -1, 1) * stride + "px");
    card.style.setProperty("--depth", 100 - Math.round(distance * 30));
    card.style.setProperty("--scale", 1 - 0.18 * Math.min(distance, 2));
    card.classList.toggle("is-active", i === current);
    card.inert = i !== current;
    card.setAttribute("aria-hidden", String(i !== current));
    dots.children[i].setAttribute("aria-current", String(i === current));
  });
}
function autoplay() {
  clearTimeout(timer);
  if (
    !inView ||
    hovered ||
    frame ||
    dragging ||
    document.hidden ||
    reduced.matches ||
    document.querySelector("#projects :focus-visible")
  )
    return;
  timer = setTimeout(() => move(goal + 1), hold);
}
function move(to) {
  clearTimeout(timer);
  cancelAnimationFrame(frame);
  goal = to;
  const start = performance.now(),
    from = pos;
  function tick(now) {
    const t = reduced.matches ? 1 : clamp((now - start) / duration);
    pos = from + (goal - from) * (1 - (1 - t) ** 3);
    draw();
    if (t < 1) frame = requestAnimationFrame(tick);
    else {
      frame = 0;
      autoplay();
    }
  }
  frame = requestAnimationFrame(tick);
}
cards.forEach((card, i) => {
  card.removeAttribute("tabindex");
  const dot = document.createElement("button");
  dot.type = "button";
  dot.setAttribute(
    "aria-label",
    "Show " + card.querySelector("h3").textContent.trim(),
  );
  dot.onclick = () => move(goal + shortest(i - goal));
  dots.append(dot);
});
track.addEventListener("keydown", (e) => {
  const keys = {
    ArrowLeft: goal - 1,
    ArrowRight: goal + 1,
    Home: goal + shortest(-goal),
    End: goal + shortest(count - 1 - goal),
  };
  if (Object.hasOwn(keys, e.key)) {
    e.preventDefault();
    move(keys[e.key]);
  }
});
track.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  clearTimeout(timer);
  cancelAnimationFrame(frame);
  frame = 0;
  dragging = { id: e.pointerId, x: e.clientX, origin: pos };
  track.setPointerCapture(e.pointerId);
  track.classList.add("dragging");
};
track.onpointermove = (e) => {
  if (dragging?.id !== e.pointerId) return;
  pos = dragging.origin + (dragging.x - e.clientX) / spacing();
  draw();
};
function release(e) {
  if (dragging?.id !== e.pointerId) return;
  const delta = pos - dragging.origin;
  const n =
    Math.abs(delta) > 0.18 && Math.abs(delta) < 0.5
      ? Math.round(dragging.origin) + Math.sign(delta)
      : Math.round(pos);
  dragging = null;
  track.classList.remove("dragging");
  move(n);
}
track.onpointerup =
  track.onpointercancel =
  track.onlostpointercapture =
    release;
track.onpointerenter = (e) => {
  if (e.pointerType === "mouse") {
    hovered = true;
    autoplay();
  }
};
track.onpointerleave = () => {
  hovered = false;
  autoplay();
};
const projects = document.querySelector("#projects");
projects.onfocusin = autoplay;
projects.onfocusout = () => requestAnimationFrame(autoplay);
document.addEventListener("visibilitychange", autoplay);
reduced.addEventListener("change", autoplay);
addEventListener("resize", draw);
draw();
new IntersectionObserver(([entry]) => {
  inView = entry.isIntersecting;
  autoplay();
}).observe(track);

// Certificate lightbox
const viewer = document.querySelector("#viewer");
document.querySelectorAll(".enlarge").forEach((button) => {
  button.onclick = () => {
    const preview = button.querySelector("img"),
      full = viewer.querySelector("img");
    full.src = preview.src;
    full.alt = preview.alt;
    viewer.showModal();
  };
});
viewer.onclick = (e) => {
  if (e.target === viewer) viewer.close();
};

// Show the checkmark only after the number is copied.
const copy = document.querySelector("#copy-phone");
const feedback = document.querySelector("#feedback");
let restore;
copy.onclick = async () => {
  const number = document
    .querySelector("#phone-number")
    .getAttribute("href")
    .slice(4);
  clearTimeout(restore);
  let success = false;
  try {
    await navigator.clipboard.writeText(number);
    success = true;
  } catch {
    const field = document.createElement("textarea");
    field.value = number;
    field.style = "position:fixed;left:-10000px;top:0";
    document.body.append(field);
    field.select();
    try {
      success = document.execCommand("copy");
    } catch {}
    field.remove();
    copy.focus({ preventScroll: true });
  }
  copy.classList.toggle("copied", success);
  feedback.textContent = success ? "Phone number copied" : "Copy failed";
  if (!success) window.prompt("Copy phone number", number);
  restore = setTimeout(() => {
    copy.classList.remove("copied");
    feedback.textContent = "";
  }, 2000);
};
