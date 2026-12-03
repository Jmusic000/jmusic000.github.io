'use strict';

const entranceViewer = document.getElementById('picture-viewer');
const viewerProjects = document.getElementById('viewer-projects');

viewerProjects.addEventListener('click', (event) => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  entranceViewer.addEventListener('close', () => {
    const heading = document.getElementById('projects-title');
    if (location.hash !== viewerProjects.hash) history.pushState(null, '', viewerProjects.hash);
    heading.scrollIntoView();
    heading.focus({ preventScroll: true });
  }, { once: true });
  entranceViewer.close();
});
