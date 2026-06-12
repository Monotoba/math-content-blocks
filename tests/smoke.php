<?php
require_once __DIR__ . '/../includes/class-math-source-transformer.php';

function assert_true($condition, $message) {
    if (!$condition) {
        fwrite(STDERR, "FAIL: {$message}\n");
        exit(1);
    }
}

$rules = Math_Content_Blocks_Source_Transformer::parse_variable_color_rules("a = #d32f2f\nb: blue\n// ignored\ninvalid line\n");
assert_true(count($rules) === 2, 'two variable color rules parsed');
assert_true($rules[0]['name'] === 'a' || $rules[1]['name'] === 'a', 'rule a exists');

$tex = Math_Content_Blocks_Source_Transformer::apply_tex_variable_colors('a^2 + b^2 = c^2', $rules);
assert_true(strpos($tex, '\\color{#d32f2f}') !== false, 'TeX color transform applied');

$am = Math_Content_Blocks_Source_Transformer::apply_asciimath_variable_colors('a^2 + b^2', $rules);
assert_true(strpos($am, 'color(#d32f2f)(a)') !== false, 'AsciiMath color transform applied');

$mathml = '<math><mrow><mi>a</mi><mo>+</mo><mi>b</mi></mrow></math>';
$colored = Math_Content_Blocks_Source_Transformer::apply_mathml_variable_colors($mathml, $rules);
assert_true(strpos($colored, 'mathcolor="#d32f2f"') !== false || strpos($colored, "mathcolor='#d32f2f'") !== false, 'MathML color transform applied');

assert_true(Math_Content_Blocks_Source_Transformer::normalize_input_format('latex') === 'tex', 'latex alias normalized');
assert_true(Math_Content_Blocks_Source_Transformer::normalize_input_format('mml') === 'mathml', 'mml alias normalized');

fwrite(STDOUT, "Parser smoke test passed.\n");
