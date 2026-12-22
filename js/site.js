const menu = document.getElementById('menu');
const burger = document.querySelector('.burger');
burger.addEventListener('click', () => { menu.showModal(); burger.setAttribute('aria-expanded', 'true'); });
menu.addEventListener('close', () => burger.setAttribute('aria-expanded', 'false'));
menu.querySelector('.menu__close').addEventListener('click', () => menu.close());

for (const rail of document.querySelectorAll('.rail')) {
  const track = rail.querySelector('.rail__track');
  const prev = rail.querySelector('.arrow--prev'), next = rail.querySelector('.arrow--next');
  const sync = () => {
    prev.disabled = track.scrollLeft < 4;
    next.disabled = track.scrollLeft > track.scrollWidth - track.clientWidth - 4;
  };
  rail.addEventListener('click', e => {
    const b = e.target.closest('.arrow');
    if (b) track.scrollBy({ left: b.dataset.dir * (track.children[1].offsetLeft - track.children[0].offsetLeft) });
  });
  track.addEventListener('scroll', sync, { passive: true });
  addEventListener('resize', sync);
  sync();
}

// shortcut: sign-up is not wired to Mailchimp here, the Shopify section brings the live form back
document.getElementById('signup').addEventListener('submit', e => {
  e.preventDefault();
  document.querySelector('.signup__msg').textContent = 'Sign-up is off in this preview. Nothing was sent.';
});
