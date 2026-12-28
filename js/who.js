// The list of buyers. Point at one, and a scene from their life slides in beside it, from the side you came from, with the car that comes first for them.
{
  const box = document.querySelector('.who'), view = box.querySelector('.view'), pics = [...view.querySelectorAll(':scope>img')], calm = matchMedia('(prefers-reduced-motion:reduce)').matches; let at = 0, top = 1;
  const show = async a => {
    const i = +a?.dataset.i, img = pics[i]; if (!a || i === at || !view.offsetWidth) return;
    const down = i > at; at = i;
    for (const e of box.querySelectorAll('.on')) e.classList.remove('on'); for (const e of box.querySelectorAll(`a[data-i="${i}"],p[data-i="${i}"]`)) e.classList.add('on');
    img.hidden = false; try { await img.decode(); } catch {} if (at !== i) return; // moved on before it arrived
    img.style.zIndex = ++top; if (!calm) img.animate({ transform: [`translateY(${down ? 100 : -100}%)`, 'none'] }, { duration: 420, easing: 'cubic-bezier(.3,.7,.1,1)' });
  };
  for (const e of ['pointerover', 'focusin']) box.addEventListener(e, e => show(e.target.closest('li a')));
  box.addEventListener('pointerenter', () => { for (const p of pics) p.loading = 'eager'; }, { once: true });
}
