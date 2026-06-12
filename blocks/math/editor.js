(function(blocks, blockEditor, components, element, i18n) {
  'use strict';

  var registerBlockType = blocks.registerBlockType;
  var InspectorControls = blockEditor.InspectorControls;
  var useBlockProps = blockEditor.useBlockProps;
  var createElement = element.createElement;
  var Fragment = element.Fragment;
  var useEffect = element.useEffect;
  var useRef = element.useRef;
  var __ = i18n.__;

  var PanelBody = components.PanelBody;
  var SelectControl = components.SelectControl;
  var TextareaControl = components.TextareaControl;
  var TextControl = components.TextControl;
  var ToggleControl = components.ToggleControl;
  var Button = components.Button;
  var Notice = components.Notice;

  function buildPreviewData(attributes) {
    return {
      source: attributes.source || '',
      inputFormat: attributes.inputFormat || 'tex',
      displayMode: !!attributes.displayMode,
      enableVariableColors: !!attributes.enableVariableColors,
      variableColors: window.MCBMathBlocks ? window.MCBMathBlocks.parseColorRules(attributes.variableColors || '') : []
    };
  }

  function MathPreview(props) {
    var attributes = props.attributes;
    var wrapperRef = useRef(null);
    var data = buildPreviewData(attributes);

    useEffect(function() {
      if (!wrapperRef.current || !window.MCBMathBlocks) return;
      window.MCBMathBlocks.renderBlock(wrapperRef.current);
    }, [
      attributes.source,
      attributes.inputFormat,
      attributes.displayMode,
      attributes.enableVariableColors,
      attributes.variableColors
    ]);

    return createElement('figure', {
      ref: wrapperRef,
      className: 'mcb-math-block mcb-math-editor-preview',
      'data-mcb-math-block': '1'
    },
      createElement('script', {
        type: 'application/json',
        className: 'mcb-math-data',
        dangerouslySetInnerHTML: { __html: JSON.stringify(data) }
      }),
      createElement('div', { className: 'mcb-math-render', role: 'img', 'aria-label': __('Rendered mathematics preview', 'math-content-blocks') })
    );
  }

  function insertExample(setAttributes, format) {
    if (format === 'mathml') {
      setAttributes({
        inputFormat: 'mathml',
        source: '<math xmlns="http://www.w3.org/1998/Math/MathML" display="block">\n' +
          '  <mrow>\n' +
          '    <mi>E</mi><mo>=</mo><mi>m</mi><msup><mi>c</mi><mn>2</mn></msup>\n' +
          '  </mrow>\n' +
          '</math>',
        variableColors: 'E = #d32f2f\nm = #1976d2\nc = #388e3c',
        enableVariableColors: true
      });
      return;
    }

    if (format === 'asciimath') {
      setAttributes({
        inputFormat: 'asciimath',
        source: 'sum_(i=1)^n i^3=((n(n+1))/2)^2',
        variableColors: 'i = #d32f2f\nn = #1976d2',
        enableVariableColors: true
      });
      return;
    }

    setAttributes({
      inputFormat: 'tex',
      source: '\\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}',
      variableColors: 'a = #d32f2f\nb = #1976d2\nc = #388e3c',
      enableVariableColors: true
    });
  }

  registerBlockType('mcb/math', {
    edit: function(props) {
      var attributes = props.attributes;
      var setAttributes = props.setAttributes;
      var blockProps = useBlockProps({ className: 'mcb-math-editor' });

      return createElement(Fragment, {},
        createElement(InspectorControls, {},
          createElement(PanelBody, { title: __('Math Settings', 'math-content-blocks'), initialOpen: true },
            createElement(SelectControl, {
              label: __('Input format', 'math-content-blocks'),
              value: attributes.inputFormat,
              options: [
                { label: __('TeX / LaTeX', 'math-content-blocks'), value: 'tex' },
                { label: __('AsciiMath', 'math-content-blocks'), value: 'asciimath' },
                { label: __('MathML', 'math-content-blocks'), value: 'mathml' }
              ],
              onChange: function(value) { setAttributes({ inputFormat: value }); }
            }),
            createElement(ToggleControl, {
              label: __('Display as block equation', 'math-content-blocks'),
              checked: !!attributes.displayMode,
              onChange: function(value) { setAttributes({ displayMode: !!value }); }
            }),
            createElement(ToggleControl, {
              label: __('Show source on frontend', 'math-content-blocks'),
              checked: !!attributes.showSource,
              onChange: function(value) { setAttributes({ showSource: !!value }); }
            })
          ),
          createElement(PanelBody, { title: __('Variable Colors', 'math-content-blocks'), initialOpen: true },
            createElement(ToggleControl, {
              label: __('Enable variable color rules', 'math-content-blocks'),
              checked: !!attributes.enableVariableColors,
              onChange: function(value) { setAttributes({ enableVariableColors: !!value }); }
            }),
            createElement(TextareaControl, {
              label: __('Variable color rules', 'math-content-blocks'),
              help: __('One rule per line, for example: x = #d32f2f. For TeX Greek commands, use \\alpha = purple.', 'math-content-blocks'),
              value: attributes.variableColors || '',
              rows: 6,
              onChange: function(value) { setAttributes({ variableColors: value }); }
            })
          ),
          createElement(PanelBody, { title: __('Examples', 'math-content-blocks'), initialOpen: false },
            createElement(Button, { variant: 'secondary', onClick: function() { insertExample(setAttributes, 'tex'); } }, __('Insert TeX example', 'math-content-blocks')),
            createElement(Button, { variant: 'secondary', onClick: function() { insertExample(setAttributes, 'asciimath'); } }, __('Insert AsciiMath example', 'math-content-blocks')),
            createElement(Button, { variant: 'secondary', onClick: function() { insertExample(setAttributes, 'mathml'); } }, __('Insert MathML example', 'math-content-blocks'))
          )
        ),
        createElement('div', blockProps,
          createElement('div', { className: 'mcb-math-editor-grid' },
            createElement('div', { className: 'mcb-math-editor-source' },
              createElement(SelectControl, {
                label: __('Input format', 'math-content-blocks'),
                value: attributes.inputFormat,
                options: [
                  { label: __('TeX / LaTeX', 'math-content-blocks'), value: 'tex' },
                  { label: __('AsciiMath', 'math-content-blocks'), value: 'asciimath' },
                  { label: __('MathML', 'math-content-blocks'), value: 'mathml' }
                ],
                onChange: function(value) { setAttributes({ inputFormat: value }); }
              }),
              createElement(TextareaControl, {
                label: __('Math source', 'math-content-blocks'),
                value: attributes.source || '',
                rows: attributes.inputFormat === 'mathml' ? 12 : 8,
                onChange: function(value) { setAttributes({ source: value }); }
              }),
              createElement(TextControl, {
                label: __('Caption', 'math-content-blocks'),
                value: attributes.caption || '',
                onChange: function(value) { setAttributes({ caption: value }); }
              })
            ),
            createElement('div', { className: 'mcb-math-editor-output' },
              createElement('label', { className: 'mcb-math-editor-preview-label' }, __('Preview', 'math-content-blocks')),
              createElement(MathPreview, { attributes: attributes })
            )
          ),
          createElement(Notice, { status: 'info', isDismissible: false },
            __('This block renders with MathJax. TeX/LaTeX, AsciiMath, and MathML are supported. Variable coloring is a source transform, so use simple variable tokens for best results.', 'math-content-blocks')
          )
        )
      );
    },
    save: function() {
      return null;
    }
  });
})(window.wp.blocks, window.wp.blockEditor, window.wp.components, window.wp.element, window.wp.i18n);
