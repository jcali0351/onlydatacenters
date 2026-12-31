/* Keep the raw links usable without scripting. Settle a direct role link after the feed loads. */
(() => {
  'use strict';
  const board = document.querySelector('.careers-board');
  if (!board) return;
  const jobs = board.querySelector('#cb-jobs');
  const heading = board.querySelector('#career-roles');
  if (jobs && !jobs.firstElementChild && heading && location.hash === '#career-roles') {
    const settle = new MutationObserver(() => {
      settle.disconnect();
      if (location.hash === '#career-roles' && document.activeElement === document.body) {
        heading.scrollIntoView({behavior:'instant'});
      }
    });
    settle.observe(jobs, {childList:true});
    for (const event of ['pointerdown','keydown','wheel']) {
      window.addEventListener(event, () => settle.disconnect(), {once:true, passive:true});
    }
  }

  const dialog = board.querySelector('#cb-preview-dialog');
  const movie = dialog?.querySelector('video');
  if (!dialog?.showModal || !movie?.canPlayType('video/mp4')) return;
  const message = dialog.querySelector('[role=status]');
  const title = dialog.querySelector('#cb-preview-title');
  let opener;
  function pauseBackground() {
    for (const video of board.querySelectorAll('video')) {
      if (video !== movie && !video.paused) video.pause();
    }
  }
  board.addEventListener('play', () => {
    if (dialog.open) pauseBackground();
  }, true);
  for (const button of board.querySelectorAll('button[data-preview]')) {
    button.addEventListener('click', () => {
      if (dialog.open) return;
      opener = button;
      title.textContent = button.textContent.trim().replace(/^Play film about /, '');
      dialog.showModal();
      pauseBackground();
      movie.poster = button.dataset.poster;
      movie.src = button.dataset.preview;
      movie.muted = true;
      // Native controls remain available when the browser requires a second tap.
      movie.play().catch(() => {});
    });
    button.hidden = false;
  }
  board.querySelector('.cb-screenings').hidden = false;
  movie.addEventListener('error', () => {
    if (dialog.open && movie.hasAttribute('src')) message.hidden = false;
  });
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    movie.pause();
    movie.removeAttribute('src');
    movie.removeAttribute('poster');
    movie.load();
    message.hidden = true;
    opener?.focus({preventScroll:true});
  });
})();
