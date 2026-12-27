// The list of buyers: point at one, and the best car for them drives into the picture beside it.
{
  const box = document.getElementById('who'), show = a => { if (!a) return; const i = a.dataset.i; for (const e of box.querySelectorAll('.on')) e.classList.remove('on'); for (const e of box.querySelectorAll(`[data-i="${i}"]`)) e.classList.add('on'); };
  for (const e of ['pointerover', 'focusin']) box.addEventListener(e, e => show(e.target.closest('li a')));
}
