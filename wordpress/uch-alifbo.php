<?php
/**
 * Plugin Name:       Uch Alifbo: Uzbek Alphabet Switcher
 * Description:       Visitors read your Uzbek site in the 1995 Latin, the new 2026 Latin (Ş Ç Ö Ğ) or the Cyrillic alphabet. Your posts are not changed.
 * Version:           0.1.0
 * Requires at least: 6.5
 * Requires PHP:      7.4
 * Author:            Dostonbek Xabibov
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       uch-alifbo
 * Domain Path:       /languages
 */

defined( 'ABSPATH' ) || exit;

const UCH_ALIFBO_VERSION = '0.1.0';
const UCH_ALIFBO_OPTION  = 'uch_alifbo';

function uch_alifbo_settings() {
	return wp_parse_args(
		get_option( UCH_ALIFBO_OPTION, array() ),
		array(
			'keep'     => get_bloginfo( 'name' ),
			'initial'  => '',
			'position' => 'left',
		)
	);
}

function uch_alifbo_initial_choices() {
	return array(
		''          => __( 'The alphabet the site is written in', 'uch-alifbo' ),
		'latin1995' => __( '1995 Latin (sh, ch, oʻ, gʻ)', 'uch-alifbo' ),
		'latin2026' => __( 'New Latin (ş, ç, ö, ğ)', 'uch-alifbo' ),
		'cyrillic'  => __( 'Cyrillic', 'uch-alifbo' ),
	);
}

function uch_alifbo_position_choices() {
	return array(
		'left'  => __( 'Bottom left', 'uch-alifbo' ),
		'right' => __( 'Bottom right', 'uch-alifbo' ),
	);
}

add_action(
	'init',
	function () {
		load_plugin_textdomain( 'uch-alifbo', false, dirname( plugin_basename( __FILE__ ) ) . '/languages' );
		// [alifbo] puts the switcher in a header, menu or page instead of the corner.
		add_shortcode(
			'alifbo',
			function () {
				return '<span data-uch-alifbo></span>';
			}
		);
	}
);

add_action(
	'wp_enqueue_scripts',
	function () {
		$settings = uch_alifbo_settings();
		// Many Uzbek sites run WordPress in English or Russian, so <html lang> only means
		// something when a translation plugin sets it page by page.
		$translated = function_exists( 'pll_current_language' ) || defined( 'ICL_SITEPRESS_VERSION' ) || defined( 'TRP_PLUGIN_VERSION' );
		$options    = array(
			'keep'     => array_values( array_filter( array_map( 'trim', preg_split( '/[,\r\n]+/', $settings['keep'] ) ) ) ),
			'position' => $settings['position'],
			'anyLang'  => ! $translated,
		);
		if ( $settings['initial'] ) {
			$options['initial'] = $settings['initial'];
		}
		wp_enqueue_script(
			'uch-alifbo',
			plugins_url( 'uch-alifbo.js', __FILE__ ),
			array(),
			UCH_ALIFBO_VERSION,
			array( 'strategy' => 'defer' )
		);
		wp_add_inline_script( 'uch-alifbo', 'window.uchAlifboOptions = ' . wp_json_encode( $options, JSON_HEX_TAG | JSON_UNESCAPED_UNICODE ) . ';', 'before' );
	}
);

add_action(
	'admin_init',
	function () {
		register_setting( UCH_ALIFBO_OPTION, UCH_ALIFBO_OPTION, array( 'sanitize_callback' => 'uch_alifbo_sanitize' ) );
	}
);

function uch_alifbo_sanitize( $input ) {
	$input    = is_array( $input ) ? $input : array();
	$initial  = $input['initial'] ?? '';
	$position = $input['position'] ?? '';
	return array(
		'keep'     => sanitize_textarea_field( $input['keep'] ?? '' ),
		'initial'  => array_key_exists( $initial, uch_alifbo_initial_choices() ) ? $initial : '',
		'position' => array_key_exists( $position, uch_alifbo_position_choices() ) ? $position : 'left',
	);
}

add_action(
	'admin_menu',
	function () {
		add_options_page( 'Uch Alifbo', 'Uch Alifbo', 'manage_options', 'uch-alifbo', 'uch_alifbo_page' );
	}
);

add_filter(
	'plugin_action_links_' . plugin_basename( __FILE__ ),
	function ( $links ) {
		array_unshift( $links, '<a href="' . esc_url( admin_url( 'options-general.php?page=uch-alifbo' ) ) . '">' . esc_html__( 'Settings', 'uch-alifbo' ) . '</a>' );
		return $links;
	}
);

function uch_alifbo_select( $name, $choices, $current ) {
	printf( '<select id="uch-alifbo-%1$s" name="%2$s[%1$s]">', esc_attr( $name ), esc_attr( UCH_ALIFBO_OPTION ) );
	foreach ( $choices as $value => $label ) {
		printf( '<option value="%s"%s>%s</option>', esc_attr( $value ), selected( $current, $value, false ), esc_html( $label ) );
	}
	echo '</select>';
}

function uch_alifbo_page() {
	$settings = uch_alifbo_settings();
	?>
	<div class="wrap">
		<h1>Uch Alifbo</h1>
		<form method="post" action="options.php">
			<?php settings_fields( UCH_ALIFBO_OPTION ); ?>
			<table class="form-table" role="presentation">
				<tr>
					<th scope="row"><label for="uch-alifbo-keep"><?php esc_html_e( 'Names that must not change', 'uch-alifbo' ); ?></label></th>
					<td>
						<textarea id="uch-alifbo-keep" name="<?php echo esc_attr( UCH_ALIFBO_OPTION ); ?>[keep]" rows="4" class="large-text" aria-describedby="uch-alifbo-keep-help"><?php echo esc_textarea( $settings['keep'] ); ?></textarea>
						<p class="description" id="uch-alifbo-keep-help"><?php esc_html_e( 'One per line. For example your brand, or a name that comes out wrong in Cyrillic.', 'uch-alifbo' ); ?></p>
					</td>
				</tr>
				<tr>
					<th scope="row"><label for="uch-alifbo-initial"><?php esc_html_e( 'A first-time visitor sees', 'uch-alifbo' ); ?></label></th>
					<td><?php uch_alifbo_select( 'initial', uch_alifbo_initial_choices(), $settings['initial'] ); ?></td>
				</tr>
				<tr>
					<th scope="row"><label for="uch-alifbo-position"><?php esc_html_e( 'Place of the switcher', 'uch-alifbo' ); ?></label></th>
					<td>
						<?php uch_alifbo_select( 'position', uch_alifbo_position_choices(), $settings['position'] ); ?>
						<p class="description"><?php echo wp_kses( __( 'To put it in your header or a page instead, add the shortcode <code>[alifbo]</code> there.', 'uch-alifbo' ), array( 'code' => array() ) ); ?></p>
					</td>
				</tr>
			</table>
			<?php submit_button(); ?>
		</form>
	</div>
	<?php
}

register_uninstall_hook( __FILE__, 'uch_alifbo_uninstall' );

function uch_alifbo_uninstall() {
	delete_option( UCH_ALIFBO_OPTION );
}
