(function () {
  'use strict';
  var current = document.currentScript && document.currentScript.src;
  var root = current ? current.replace(/main\.js(?:\?.*)?$/, '') : '';

  // Dynamically inserted scripts with async = false download in parallel but
  // execute in insertion order, so dependencies keep the same order as the old
  // callback chain without paying one network round trip per file.
  var files = ['main-core.js', 'system-field.js'];
  if (document.querySelector('.flow-showcase, main.case-study-wrap')) files.push('flow-mechanism.js');
  files.push(
    'portfolio-resume.js',
    'portfolio-sources.js',
    'portfolio-sources-harnesslab.js',
    'portfolio-sources-visualization.js',
    'portfolio-attribution-helpers.js',
    'portfolio-projects.js',
    'portfolio-forkwise.js',
    'portfolio-thread.js',
    'portfolio-ai-enterprise-journey.js',
    'portfolio-papers-init.js',
    'echarts-sankey-safety.js',
    'advanced-exploration.js'
  );

  files.forEach(function (src) {
    var script = document.createElement('script');
    script.src = root + src;
    script.async = false;
    document.body.appendChild(script);
  });
})();
