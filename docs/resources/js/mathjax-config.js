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
