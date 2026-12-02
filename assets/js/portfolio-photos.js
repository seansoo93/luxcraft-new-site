// The preview builder keeps the original directory and filename for each WebP size.
window.portfolioPhotos = {
  preview(src, width) {
    return src.replace('/images/portfolio/', '/images/portfolio-preview/') + '-' + width + '.webp';
  },
  srcset(src) {
    return [480, 960].map(width => this.preview(src, width) + ' ' + width + 'w').join(', ');
  },
  caption(project, room) {
    return room && room !== 'Others' ? project + ' · ' + room : project;
  }
};
