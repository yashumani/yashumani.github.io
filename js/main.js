(function () {
  'use strict';
  var current = document.currentScript && document.currentScript.src;
  var root = current ? current.replace(/main\.js(?:\?.*)?$/, '') : '';
  function load(src, done) {
    var script = document.createElement('script');
    script.src = root + src;
    script.async = false;
    if (done) script.addEventListener('load', done, { once: true });
    document.body.appendChild(script);
  }
  load('main-core.js', function () {
    load('system-field.js');
    if (document.querySelector('.flow-showcase, main.case-study-wrap')) load('flow-mechanism.js');
    load('portfolio-resume.js', function () {
      load('portfolio-sources.js', function () {
        load('portfolio-sources-harnesslab.js', function () {
          load('portfolio-sources-visualization.js', function () {
            load('portfolio-attribution-helpers.js', function () {
              load('portfolio-projects.js', function () {
                load('portfolio-forkwise.js', function () {
                  load('portfolio-thread.js', function () {
                  load('portfolio-ai-enterprise-journey.js', function () {
                    load('portfolio-papers-init.js', function () {
                      load('echarts-sankey-safety.js', function () {
                        load('advanced-exploration.js');
                      });
                    });
                  });
                  });
                });
              });
            });
          });
        });
      });
    });
  });
})();
