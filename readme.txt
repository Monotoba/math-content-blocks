=== Math Content Blocks ===
Contributors: rmorgan62, openai
Tags: math, latex, tex, mathml, asciimath, equations, gutenberg, block
Requires at least: 6.7
Tested up to: 7.0
Requires PHP: 7.4
Stable tag: 1.0.0
License: BSD-2-Clause
License URI: https://opensource.org/license/bsd-2-clause

Adds a Math Formula block that renders TeX/LaTeX, AsciiMath, and MathML using MathJax.

== Description ==

Math Content Blocks provides a standalone block for mathematical notation.

Supported input formats:

* TeX / LaTeX math notation
* AsciiMath
* Presentation MathML

The plugin renders formulas with MathJax 4 and uses CommonHTML output. It exposes a small frontend JavaScript API through `window.MCBMathBlocks`, so other plugins can render compatible math markup later. The companion Markdown importer can be refactored to turn Markdown math fences or delimiters into this block's markup or real `mcb/math` blocks.

Variable color rules are supported. Add one rule per line:

    x = #d32f2f
    y = #1976d2
    c = green
    \alpha = purple

TeX and AsciiMath variable coloring is a conservative source transform. MathML variable coloring targets matching `<mi>` elements.

== Installation ==

1. Upload the `math-content-blocks` folder to `/wp-content/plugins/` or install the ZIP through Plugins > Add New > Upload Plugin.
2. Activate the plugin.
3. Add a "Math Formula" block in the block editor.

== Examples ==

TeX:

    \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}

AsciiMath:

    sum_(i=1)^n i^3=((n(n+1))/2)^2

MathML:

    <math xmlns="http://www.w3.org/1998/Math/MathML" display="block">
      <mrow>
        <mi>E</mi><mo>=</mo><mi>m</mi><msup><mi>c</mi><mn>2</mn></msup>
      </mrow>
    </math>

== Security Notes ==

The block stores source text and renders it with MathJax. The plugin does not directly insert raw MathML into the page; the renderer sanitizes MathML before passing it to MathJax. Color values are filtered before being used in color transforms.

== Changelog ==

= 1.0.0 =
* Initial standalone Math Formula block.
* Supports TeX/LaTeX, AsciiMath, and MathML.
* Adds variable color rules.
* Adds shared `window.MCBMathBlocks` renderer API.
