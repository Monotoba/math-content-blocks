<?php
/**
 * Small, dependency-free helpers for parsing variable color rules and preparing
 * math source. Kept separate so other plugins, such as a Markdown importer, can
 * delegate math handling to this plugin later.
 *
 * @package MathContentBlocks
 */

if ( ! class_exists( 'Math_Content_Blocks_Source_Transformer' ) ) {
	/**
	 * Math source transformations for Math Content Blocks.
	 */
	class Math_Content_Blocks_Source_Transformer {
		/**
		 * Normalize input format aliases.
		 *
		 * @param string $format Input format.
		 * @return string
		 */
		public static function normalize_input_format( $format ) {
			$format = strtolower( trim( (string) $format ) );
			if ( in_array( $format, array( 'latex', 'tex' ), true ) ) {
				return 'tex';
			}
			if ( in_array( $format, array( 'asciimath', 'ascii', 'am' ), true ) ) {
				return 'asciimath';
			}
			if ( in_array( $format, array( 'mathml', 'mml' ), true ) ) {
				return 'mathml';
			}
			return 'tex';
		}

		/**
		 * Parse lines in the form "x = #c00" or "alpha: rebeccapurple".
		 *
		 * @param string $rules_text Raw rules.
		 * @return array<int,array{name:string,color:string}>
		 */
		public static function parse_variable_color_rules( $rules_text ) {
			$rules = array();
			$lines = preg_split( '/\R/u', (string) $rules_text );

			foreach ( false === $lines ? array() : $lines as $line ) {
				$line = trim( $line );
				if ( '' === $line || '#' === substr( $line, 0, 1 ) || '//' === substr( $line, 0, 2 ) ) {
					continue;
				}

				$parts = preg_split( '/\s*(?:=|:)\s*/', $line, 2 );
				if ( ! is_array( $parts ) || 2 !== count( $parts ) ) {
					continue;
				}

				$name  = trim( $parts[0] );
				$color = self::sanitize_css_color( trim( $parts[1] ) );

				if ( '' === $color || ! preg_match( '/^\\?[A-Za-z][A-Za-z0-9_]*$|^[A-Za-z]$/', $name ) ) {
					continue;
				}

				$rules[] = array(
					'name'  => $name,
					'color' => $color,
				);
			}

			usort(
				$rules,
				static function ( $a, $b ) {
					return strlen( $b['name'] ) <=> strlen( $a['name'] );
				}
			);

			return $rules;
		}

		/**
		 * Strict CSS color filter for values that will be passed into MathJax color syntax.
		 *
		 * @param string $color Raw color.
		 * @return string Sanitized color or empty string.
		 */
		public static function sanitize_css_color( $color ) {
			$color = trim( (string) $color );
			if ( '' === $color || strlen( $color ) > 64 ) {
				return '';
			}

			$patterns = array(
				'/^#[0-9A-Fa-f]{3}([0-9A-Fa-f]{1})?([0-9A-Fa-f]{2})?([0-9A-Fa-f]{2})?$/',
				'/^[A-Za-z][A-Za-z0-9_-]{0,30}$/',
				'/^rgba?\(\s*(?:\d{1,3}\s*,\s*){2}\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/',
				'/^hsla?\(\s*\d{1,3}(?:deg)?\s*,\s*\d{1,3}%\s*,\s*\d{1,3}%(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/',
			);

			foreach ( $patterns as $pattern ) {
				if ( preg_match( $pattern, $color ) ) {
					return $color;
				}
			}

			return '';
		}

		/**
		 * Apply simple variable colors to TeX source.
		 *
		 * This is deliberately conservative. It avoids rewriting inside TeX commands
		 * and colors literal variable tokens only. For Greek commands, write rules as
		 * "\\alpha = purple".
		 *
		 * @param string $source TeX source.
		 * @param array<int,array{name:string,color:string}> $rules Rules.
		 * @return string
		 */
		public static function apply_tex_variable_colors( $source, $rules ) {
			$result = (string) $source;
			foreach ( $rules as $rule ) {
				$name  = preg_quote( $rule['name'], '/' );
				$color = $rule['color'];
				if ( '\\' === substr( $rule['name'], 0, 1 ) ) {
					$result = preg_replace( '/(?<!\\\\)' . $name . '(?![A-Za-z])/', '{\\color{' . $color . '} ' . $rule['name'] . '}', $result );
				} else {
					$result = preg_replace( '/(?<![A-Za-z0-9_\\\\])' . $name . '(?![A-Za-z0-9_])/', '{\\color{' . $color . '} ' . $rule['name'] . '}', $result );
				}
			}
			return (string) $result;
		}

		/**
		 * Apply variable colors to AsciiMath using AsciiMath's color(red)(x) form.
		 *
		 * @param string $source AsciiMath source.
		 * @param array<int,array{name:string,color:string}> $rules Rules.
		 * @return string
		 */
		public static function apply_asciimath_variable_colors( $source, $rules ) {
			$result = (string) $source;
			foreach ( $rules as $rule ) {
				$name = ltrim( $rule['name'], '\\' );
				if ( ! preg_match( '/^[A-Za-z][A-Za-z0-9_]*$/', $name ) ) {
					continue;
				}
				$result = preg_replace(
					'/(?<![A-Za-z0-9_])' . preg_quote( $name, '/' ) . '(?![A-Za-z0-9_])/',
					'color(' . $rule['color'] . ')(' . $name . ')',
					$result
				);
			}
			return (string) $result;
		}

		/**
		 * Apply variable colors to Presentation MathML <mi> elements.
		 *
		 * @param string $source MathML source.
		 * @param array<int,array{name:string,color:string}> $rules Rules.
		 * @return string
		 */
		public static function apply_mathml_variable_colors( $source, $rules ) {
			$rule_map = array();
			foreach ( $rules as $rule ) {
				$rule_map[ ltrim( $rule['name'], '\\' ) ] = $rule['color'];
			}

			if ( empty( $rule_map ) ) {
				return (string) $source;
			}

			if ( ! class_exists( 'DOMDocument' ) ) {
				return self::apply_mathml_variable_colors_regex_fallback( (string) $source, $rule_map );
			}

			$previous = libxml_use_internal_errors( true );
			$dom      = new DOMDocument( '1.0', 'UTF-8' );
			$loaded   = $dom->loadXML( trim( (string) $source ) );
			libxml_clear_errors();
			libxml_use_internal_errors( $previous );

			if ( ! $loaded ) {
				return (string) $source;
			}

			$items = $dom->getElementsByTagName( 'mi' );
			foreach ( $items as $item ) {
				$value = trim( $item->textContent );
				if ( isset( $rule_map[ $value ] ) ) {
					$item->setAttribute( 'mathcolor', $rule_map[ $value ] );
				}
			}

			return $dom->saveXML( $dom->documentElement );
		}

		/**
		 * Regex fallback for systems without the PHP DOM extension.
		 *
		 * @param string               $source   MathML source.
		 * @param array<string,string> $rule_map Variable-to-color map.
		 * @return string
		 */
		private static function apply_mathml_variable_colors_regex_fallback( $source, $rule_map ) {
			return (string) preg_replace_callback(
				'/<mi\b([^>]*)>([^<]+)<\/mi>/iu',
				static function ( $matches ) use ( $rule_map ) {
					$attrs = $matches[1];
					$value = trim( html_entity_decode( $matches[2], ENT_QUOTES | ENT_HTML5, 'UTF-8' ) );
					if ( ! isset( $rule_map[ $value ] ) ) {
						return $matches[0];
					}
					if ( preg_match( '/\bmathcolor\s*=/i', $attrs ) ) {
						$attrs = preg_replace( '/\s*mathcolor\s*=\s*(["\']).*?\1/i', '', $attrs );
					}
					return '<mi' . $attrs . ' mathcolor="' . htmlspecialchars( $rule_map[ $value ], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8' ) . '">' . $matches[2] . '</mi>';
				},
				$source
			);
		}

	}
}
