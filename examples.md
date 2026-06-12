# Math Content Blocks Examples

## TeX / LaTeX

Source:

```tex
\frac{-b \pm \sqrt{b^2 - 4ac}}{2a}
```

Variable colors:

```text
a = #d32f2f
b = #1976d2
c = #388e3c
```

## AsciiMath

Source:

```text
sum_(i=1)^n i^3=((n(n+1))/2)^2
```

Variable colors:

```text
i = #d32f2f
n = #1976d2
```

## MathML

Source:

```xml
<math xmlns="http://www.w3.org/1998/Math/MathML" display="block">
  <mrow>
    <mi>E</mi><mo>=</mo><mi>m</mi><msup><mi>c</mi><mn>2</mn></msup>
  </mrow>
</math>
```

Variable colors:

```text
E = #d32f2f
m = #1976d2
c = #388e3c
```

## Shared Renderer Contract

Other plugins can emit the same frontend shape:

```html
<figure class="mcb-math-block" data-mcb-math-block="1">
  <script type="application/json" class="mcb-math-data">
    {"source":"x^2 + y^2 = z^2","inputFormat":"tex","displayMode":true,"enableVariableColors":true,"variableColors":[{"name":"x","color":"#d32f2f"}]}
  </script>
  <div class="mcb-math-render" role="img" aria-label="Rendered mathematics"></div>
</figure>
```

Then call:

```js
window.MCBMathBlocks.renderAll(document);
```
