(function() {
  'use strict';

  var allowedFormats = ['tex', 'asciimath', 'mathml'];

  function normalizeFormat(format) {
    format = String(format || 'tex').toLowerCase();
    if (format === 'latex') return 'tex';
    if (format === 'ascii' || format === 'am') return 'asciimath';
    if (format === 'mml') return 'mathml';
    return allowedFormats.indexOf(format) === -1 ? 'tex' : format;
  }

  function parseColorRules(textOrRules) {
    if (Array.isArray(textOrRules)) {
      return textOrRules.filter(function(rule) {
        return rule && isValidVariableName(rule.name) && sanitizeColor(rule.color);
      }).map(function(rule) {
        return { name: String(rule.name), color: sanitizeColor(rule.color) };
      }).sort(sortLongestNameFirst);
    }

    return String(textOrRules || '').split(/\r?\n/).map(function(line) {
      return line.trim();
    }).filter(function(line) {
      return line && line.charAt(0) !== '#' && line.slice(0, 2) !== '//';
    }).map(function(line) {
      var parts = line.split(/\s*(?:=|:)\s*/);
      if (parts.length < 2) return null;
      var name = parts.shift().trim();
      var color = sanitizeColor(parts.join(':').trim());
      if (!isValidVariableName(name) || !color) return null;
      return { name: name, color: color };
    }).filter(Boolean).sort(sortLongestNameFirst);
  }

  function sortLongestNameFirst(a, b) {
    return String(b.name).length - String(a.name).length;
  }

  function isValidVariableName(name) {
    return /^\\?[A-Za-z][A-Za-z0-9_]*$|^[A-Za-z]$/.test(String(name || ''));
  }

  function sanitizeColor(color) {
    color = String(color || '').trim();
    if (!color || color.length > 64) return '';
    var patterns = [
      /^#[0-9A-Fa-f]{3}([0-9A-Fa-f]{1})?([0-9A-Fa-f]{2})?([0-9A-Fa-f]{2})?$/,
      /^[A-Za-z][A-Za-z0-9_-]{0,30}$/,
      /^rgba?\(\s*(?:\d{1,3}\s*,\s*){2}\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/,
      /^hsla?\(\s*\d{1,3}(?:deg)?\s*,\s*\d{1,3}%\s*,\s*\d{1,3}%(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/
    ];
    return patterns.some(function(pattern) { return pattern.test(color); }) ? color : '';
  }

  function escapeRegExp(text) {
    return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function applyTexVariableColors(source, rules) {
    var output = String(source || '');
    parseColorRules(rules).forEach(function(rule) {
      var escaped = escapeRegExp(rule.name);
      var replacement = '{\\color{' + rule.color + '} ' + rule.name + '}';
      if (rule.name.charAt(0) === '\\') {
        output = output.replace(new RegExp('(?<!\\\\)' + escaped + '(?![A-Za-z])', 'g'), replacement);
      } else {
        output = output.replace(new RegExp('(?<![A-Za-z0-9_\\\\])' + escaped + '(?![A-Za-z0-9_])', 'g'), replacement);
      }
    });
    return output;
  }

  function applyAsciiMathVariableColors(source, rules) {
    var output = String(source || '');
    parseColorRules(rules).forEach(function(rule) {
      var name = String(rule.name).replace(/^\\/, '');
      if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(name)) return;
      var replacement = 'color(' + rule.color + ')(' + name + ')';
      output = output.replace(new RegExp('(?<![A-Za-z0-9_])' + escapeRegExp(name) + '(?![A-Za-z0-9_])', 'g'), replacement);
    });
    return output;
  }

  var allowedMathMlTags = {
    math: true, mi: true, mn: true, mo: true, mtext: true, mspace: true, ms: true,
    mrow: true, mfrac: true, msqrt: true, mroot: true, mstyle: true, merror: true,
    mpadded: true, mphantom: true, mfenced: true, menclose: true, msub: true,
    msup: true, msubsup: true, munder: true, mover: true, munderover: true,
    mmultiscripts: true, mtable: true, mtr: true, mtd: true, maligngroup: true,
    malignmark: true, semantics: true, annotation: true, 'annotation-xml': true
  };

  var allowedMathMlAttributes = {
    display: true, mathvariant: true, mathcolor: true, mathbackground: true,
    accent: true, accentunder: true, stretchy: true, fence: true, separator: true,
    separators: true, largeop: true, movablelimits: true, form: true, lspace: true,
    rspace: true, width: true, height: true, depth: true, rowalign: true,
    columnalign: true, columnspacing: true, rowspacing: true, frame: true,
    linethickness: true, notation: true, encoding: true
  };

  function applyMathMlVariableColors(source, rules, displayMode) {
    var text = String(source || '').trim();
    if (!text) return text;
    var parsedRules = parseColorRules(rules);

    try {
      var parser = new DOMParser();
      var doc = parser.parseFromString(text, 'application/xml');
      if (doc.getElementsByTagName('parsererror').length) {
        return text;
      }

      sanitizeMathMlNode(doc.documentElement);
      if (doc.documentElement && doc.documentElement.localName === 'math') {
        doc.documentElement.setAttribute('display', displayMode ? 'block' : 'inline');
      }

      if (parsedRules.length) {
        var ruleMap = {};
        parsedRules.forEach(function(rule) {
          ruleMap[String(rule.name).replace(/^\\/, '')] = rule.color;
        });
        Array.prototype.forEach.call(doc.getElementsByTagName('mi'), function(node) {
          var value = (node.textContent || '').trim();
          if (ruleMap[value]) {
            node.setAttribute('mathcolor', ruleMap[value]);
          }
        });
      }

      return new XMLSerializer().serializeToString(doc.documentElement);
    } catch (error) {
      return text;
    }
  }

  function sanitizeMathMlNode(node) {
    if (!node || node.nodeType !== 1) return;
    var localName = node.localName;
    if (!allowedMathMlTags[localName]) {
      var text = node.ownerDocument.createTextNode(node.textContent || '');
      if (node.parentNode) node.parentNode.replaceChild(text, node);
      return;
    }

    Array.prototype.slice.call(node.attributes || []).forEach(function(attr) {
      if (!allowedMathMlAttributes[attr.name]) {
        node.removeAttribute(attr.name);
      }
    });

    Array.prototype.slice.call(node.childNodes || []).forEach(sanitizeMathMlNode);
  }

  function transformSource(source, format, displayMode, enableVariableColors, rules) {
    format = normalizeFormat(format);
    if (!enableVariableColors) {
      if (format === 'mathml') return applyMathMlVariableColors(source, [], displayMode);
      return String(source || '');
    }
    if (format === 'tex') return applyTexVariableColors(source, rules);
    if (format === 'asciimath') return applyAsciiMathVariableColors(source, rules);
    return applyMathMlVariableColors(source, rules, displayMode);
  }

  function getBlockData(block) {
    var dataNode = block.querySelector('.mcb-math-data');
    if (!dataNode) return null;
    try {
      return JSON.parse(dataNode.textContent || '{}');
    } catch (error) {
      return null;
    }
  }

  function setRenderStatus(block, status) {
    block.setAttribute('data-mcb-math-status', status);
  }

  function ensureMathJax() {
    if (!window.MathJax) {
      return Promise.reject(new Error('MathJax is not loaded.'));
    }
    if (window.MathJax.startup && window.MathJax.startup.promise) {
      return window.MathJax.startup.promise;
    }
    return Promise.resolve(window.MathJax);
  }

  function clearElement(element) {
    while (element.firstChild) {
      element.removeChild(element.firstChild);
    }
  }

  function renderBlock(block) {
    var data = getBlockData(block);
    var target = block.querySelector('.mcb-math-render');
    if (!data || !target) return Promise.resolve(false);

    var format = normalizeFormat(data.inputFormat);
    var displayMode = !!data.displayMode;
    var source = transformSource(
      data.source || '',
      format,
      displayMode,
      !!data.enableVariableColors,
      data.variableColors || []
    );

    clearElement(target);
    target.textContent = 'Rendering math…';
    setRenderStatus(block, 'rendering');

    return ensureMathJax().then(function() {
      clearElement(target);
      var options = { display: displayMode };
      var converter;

      if (format === 'tex') {
        converter = window.MathJax.tex2chtmlPromise;
      } else if (format === 'asciimath') {
        converter = window.MathJax.asciimath2chtmlPromise;
      } else {
        converter = window.MathJax.mathml2chtmlPromise;
      }

      if (typeof converter !== 'function') {
        throw new Error('MathJax converter unavailable for ' + format + '.');
      }

      return converter.call(window.MathJax, source, options);
    }).then(function(node) {
      clearElement(target);
      target.appendChild(node);
      if (window.MathJax.startup && window.MathJax.startup.document) {
        window.MathJax.startup.document.clear();
        window.MathJax.startup.document.updateDocument();
      }
      setRenderStatus(block, 'rendered');
      return true;
    }).catch(function(error) {
      clearElement(target);
      var message = document.createElement('pre');
      message.className = 'mcb-math-error';
      message.textContent = 'Math render error: ' + (error && error.message ? error.message : String(error));
      target.appendChild(message);
      setRenderStatus(block, 'error');
      return false;
    });
  }

  function renderAll(root) {
    var scope = root || document;
    return Promise.all(Array.prototype.map.call(
      scope.querySelectorAll('[data-mcb-math-block="1"]'),
      renderBlock
    ));
  }

  window.MCBMathBlocks = {
    renderAll: renderAll,
    renderBlock: renderBlock,
    parseColorRules: parseColorRules,
    sanitizeColor: sanitizeColor,
    transformSource: transformSource,
    applyTexVariableColors: applyTexVariableColors,
    applyAsciiMathVariableColors: applyAsciiMathVariableColors,
    applyMathMlVariableColors: applyMathMlVariableColors,
    ensureMathJax: ensureMathJax
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() { renderAll(document); });
  } else {
    renderAll(document);
  }
})();
