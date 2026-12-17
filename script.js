const progress = document.querySelector('#progress');
const links = [...document.querySelectorAll('.links a')];
const sections = [...document.querySelectorAll('main section[id]')];
function updateScroll() {
  const max = document.documentElement.scrollHeight - innerHeight;
  progress.style.width = `${max > 0 ? Math.min(100, Math.max(0, scrollY / max * 100)) : 0}%`;
  let active = sections[0].id;
  for (const section of sections) if (section.getBoundingClientRect().top <= 160) active = section.id;
  if (max > 0 && scrollY >= max - 5) active = sections.at(-1).id;
  links.forEach(link => { const selected = link.hash === `#${active}`; link.classList.toggle('active', selected); if (selected) link.setAttribute('aria-current','location'); else link.removeAttribute('aria-current'); });
}
window.addEventListener('scroll', updateScroll, {passive:true});
window.addEventListener('resize', updateScroll);
updateScroll();
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.add('js');
  const observer = new IntersectionObserver(entries => entries.forEach(entry => { if(entry.isIntersecting){entry.target.classList.add('visible');observer.unobserve(entry.target);} }), {threshold:0.12});
  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
}
document.querySelector('#year').textContent = new Date().getFullYear();
