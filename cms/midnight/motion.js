// The shared preference also covers videos introduced after translation or filtering.
document.addEventListener("odc:motion", () => {
  if (window.odcMotion.matches) document.querySelectorAll("main video").forEach(movie => movie.pause());
});
