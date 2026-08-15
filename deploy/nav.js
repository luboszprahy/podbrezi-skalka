/* Rozbalovaci menu v hlavicce. Sdileno indexem i strankou zamku. */

document.addEventListener('DOMContentLoaded', () => {
  const prepinac = document.querySelector('.nav-prepinac');
  const odkazy = document.getElementById('nav-odkazy');
  if (!prepinac || !odkazy) return;

  prepinac.addEventListener('click', () => {
    const otevreno = odkazy.classList.toggle('otevreno');
    prepinac.setAttribute('aria-expanded', String(otevreno));
  });
  odkazy.addEventListener('click', (e) => {
    if (e.target.tagName === 'A') {
      odkazy.classList.remove('otevreno');
      prepinac.setAttribute('aria-expanded', 'false');
    }
  });
});
