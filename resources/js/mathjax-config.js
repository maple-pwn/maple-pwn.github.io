window.MathJax = {
  loader: { load: ['ui/lazy'] },
  tex: {
    packages: {'[+]': ['ams']},   // 启用 AMS，支持 align 环境
    inlineMath: [['$', '$'], ['\\(', '\\)']],
    displayMath: [['$$', '$$'], ['\\[', '\\]']]
  },
  options: {
    lazyMargin: '800px',
    skipHtmlTags: ['script', 'noscript', 'style', 'textarea', 'pre']
  }
};

// Load the cancellation extension before lazy typesetting starts on pages that use it.
if (document.querySelector('article')?.textContent.includes('\\cancel{')) {
  window.MathJax.loader.load.push('[tex]/cancel');
  window.MathJax.tex.packages['[+]'].push('cancel');
}
