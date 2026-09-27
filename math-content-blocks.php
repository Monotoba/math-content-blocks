<?php
/**
 * Plugin Name: Math Content Blocks
 * Description: Adds a WordPress block for rendering TeX/LaTeX, AsciiMath, and MathML with optional variable color rules.
 * Version: 1.0.0
 * Requires at least: 6.7
 * Requires PHP: 7.4
 * Author: Randall Morgan and OpenAI
 * License: BSD-2-Clause
 * License URI: https://opensource.org/license/bsd-2-clause
 * Text Domain: math-content-blocks
 *
 * @package MathContentBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'MCB_MATH_VERSION', '1.0.0' );
define( 'MCB_MATH_PLUGIN_FILE', __FILE__ );
define( 'MCB_MATH_PLUGIN_DIR', plugin_dir_path( __FILE__ ) );
define( 'MCB_MATH_PLUGIN_URL', plugin_dir_url( __FILE__ ) );

require_once MCB_MATH_PLUGIN_DIR . 'includes/class-math-source-transformer.php';

/**
 * Register scripts, styles, and the math block.
 */
function mcb_math_register_assets_and_block() {
	$renderer_path = MCB_MATH_PLUGIN_DIR . 'assets/math-renderer.js';
	$style_path    = MCB_MATH_PLUGIN_DIR . 'blocks/math/style.css';
	$editor_css    = MCB_MATH_PLUGIN_DIR . 'blocks/math/editor.css';

	wp_register_style(
		'mcb-math-style',
		MCB_MATH_PLUGIN_URL . 'blocks/math/style.css',
		array(),
		file_exists( $style_path ) ? (string) filemtime( $style_path ) : MCB_MATH_VERSION
	);

	wp_register_style(
		'mcb-math-editor-style',
		MCB_MATH_PLUGIN_URL . 'blocks/math/editor.css',
		array( 'mcb-math-style' ),
		file_exists( $editor_css ) ? (string) filemtime( $editor_css ) : MCB_MATH_VERSION
	);

	wp_register_script(
		'mcb-mathjax',
		'https://cdn.jsdelivr.net/npm/mathjax@4/startup.js',
		array(),
		'4',
		true
	);

	wp_add_inline_script(
		'mcb-mathjax',
		mcb_math_get_mathjax_config_script(),
		'before'
	);

	wp_register_script(
		'mcb-math-renderer',
		MCB_MATH_PLUGIN_URL . 'assets/math-renderer.js',
		array( 'mcb-mathjax' ),
		file_exists( $renderer_path ) ? (string) filemtime( $renderer_path ) : MCB_MATH_VERSION,
		true
	);

	register_block_type(
		MCB_MATH_PLUGIN_DIR . 'blocks/math',
		array(
			'render_callback' => 'mcb_math_render_block',
		)
	);
}
add_action( 'init', 'mcb_math_register_assets_and_block' );

/**
 * Return the MathJax configuration script that must run before startup.js.
 *
 * MathJax v4 requires AsciiMath to be loaded explicitly because it is not part
 * of the combined TeX/MathML components.
 *
 * @return string
 */
function mcb_math_get_mathjax_config_script() {
	return <<<'JS'
window.MathJax = window.MathJax || {};
window.MathJax.loader = window.MathJax.loader || {};
window.MathJax.loader.load = window.MathJax.loader.load || [];
[
  'input/tex',
  'input/mml',
  'input/asciimath',
  'output/chtml',
  'ui/menu',
  '[tex]/color'
].forEach(function(component) {
  if (window.MathJax.loader.load.indexOf(component) === -1) {
    window.MathJax.loader.load.push(component);
  }
});
window.MathJax.tex = window.MathJax.tex || {};
window.MathJax.tex.packages = window.MathJax.tex.packages || {'[+]': []};
window.MathJax.tex.packages['[+]'] = window.MathJax.tex.packages['[+]'] || [];
if (window.MathJax.tex.packages['[+]'].indexOf('color') === -1) {
  window.MathJax.tex.packages['[+]'].push('color');
}
window.MathJax.options = window.MathJax.options || {};
window.MathJax.options.skipHtmlTags = window.MathJax.options.skipHtmlTags || [
  'script', 'noscript', 'style', 'textarea', 'pre', 'code'
];
window.MathJax.startup = window.MathJax.startup || {};
window.MathJax.startup.typeset = false;
JS;
}

/**
 * Render callback for the dynamic Math block.
 *
 * @param array<string,mixed> $attributes Block attributes.
 * @param string             $content    Saved content, unused for dynamic block.
 * @return string
 */
function mcb_math_render_block( $attributes, $content ) {
	unset( $content );

	wp_enqueue_style( 'mcb-math-style' );
	wp_enqueue_script( 'mcb-math-renderer' );

	$defaults = array(
		'source'               => '\\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}',
		'inputFormat'          => 'tex',
		'displayMode'          => true,
		'enableVariableColors' => false,
		'variableColors'       => '',
		'caption'              => '',
		'showSource'           => false,
	);

	$attributes = wp_parse_args( is_array( $attributes ) ? $attributes : array(), $defaults );
	$source     = is_string( $attributes['source'] ) ? $attributes['source'] : '';
	$format     = Math_Content_Blocks_Source_Transformer::normalize_input_format( (string) $attributes['inputFormat'] );
	$display    = ! empty( $attributes['displayMode'] );
	$colors_on  = ! empty( $attributes['enableVariableColors'] );
	$rules_text = is_string( $attributes['variableColors'] ) ? $attributes['variableColors'] : '';
	$rules      = Math_Content_Blocks_Source_Transformer::parse_variable_color_rules( $rules_text );
	$caption    = is_string( $attributes['caption'] ) ? sanitize_text_field( $attributes['caption'] ) : '';
	$show_src   = ! empty( $attributes['showSource'] );

	$data = array(
		'source'               => $source,
		'inputFormat'          => $format,
		'displayMode'          => $display,
		'enableVariableColors' => $colors_on,
		'variableColors'       => $rules,
	);

	$classes = array(
		'mcb-math-block',
		'mcb-math-format-' . $format,
		$display ? 'mcb-math-display-block' : 'mcb-math-display-inline',
	);

	ob_start();
	?>
	<figure class="<?php echo esc_attr( implode( ' ', $classes ) ); ?>" data-mcb-math-block="1">
		<script type="application/json" class="mcb-math-data"><?php echo wp_json_encode( $data, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?></script>
		<div class="mcb-math-render" role="img" aria-label="<?php echo esc_attr__( 'Rendered mathematics', 'math-content-blocks' ); ?>"></div>
		<noscript><pre class="mcb-math-noscript-source"><code><?php echo esc_html( $source ); ?></code></pre></noscript>
		<?php if ( $show_src ) : ?>
			<pre class="mcb-math-visible-source"><code><?php echo esc_html( $source ); ?></code></pre>
		<?php endif; ?>
		<?php if ( '' !== $caption ) : ?>
			<figcaption class="mcb-math-caption"><?php echo esc_html( $caption ); ?></figcaption>
		<?php endif; ?>
	</figure>
	<?php
	return trim( ob_get_clean() );
}
