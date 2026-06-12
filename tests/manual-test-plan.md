# Manual Test Plan

Use a staging WordPress site.

1. Install and activate Math Content Blocks.
2. Create a post and insert a Math Formula block.
3. Verify TeX renders:
   `\frac{-b \pm \sqrt{b^2 - 4ac}}{2a}`
4. Enable variable colors and set:
   `a = #d32f2f`, `b = #1976d2`, `c = #388e3c`.
5. Switch to AsciiMath and test:
   `sum_(i=1)^n i^3=((n(n+1))/2)^2`.
6. Switch to MathML and test:

```xml
<math xmlns="http://www.w3.org/1998/Math/MathML" display="block">
  <mrow>
    <mi>E</mi><mo>=</mo><mi>m</mi><msup><mi>c</mi><mn>2</mn></msup>
  </mrow>
</math>
```

7. Publish or preview the post.
8. Confirm the frontend renders all formats.
9. Disable JavaScript temporarily and confirm source fallback remains visible inside `<noscript>`.
10. Confirm invalid MathML shows an error rather than executing arbitrary markup.
