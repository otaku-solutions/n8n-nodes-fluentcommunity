import type {
	IDataObject,
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	INodeProperties,
	INodePropertyOptions,
	PreSendAction,
} from 'n8n-workflow';
import { idListToBody, jsonToBody, operationRouting, versionedCollection } from '../../shared/routing';
import { binaryPropertyField, binaryToMultipart } from '../../shared/upload';

const show = (operation: string[]) => ({ resource: ['setting'], operation });

/**
 * A settings area with a GET and a POST route. The POST takes the whole
 * settings object under `bodyKey`, in the shape the GET returns.
 */
interface SettingsArea {
	key: string;
	label: string;
	/** Lower-case words for the action and description, e.g. 'email settings'. */
	noun: string;
	about: string;
	path: string;
	bodyKey?: string;
}

const AREAS: SettingsArea[] = [
	{
		key: 'Customization',
		label: 'Customization',
		noun: 'customization settings',
		about: 'layout and display choices for the portal',
		path: '/settings/customization-settings',
		bodyKey: 'settings',
	},
	{
		key: 'Email',
		label: 'Email',
		noun: 'email settings',
		about: 'the sender, footer and notification emails',
		path: '/admin/email-settings',
		bodyKey: 'email_settings',
	},
	{
		key: 'Features',
		label: 'Features',
		noun: 'feature settings',
		about: 'which community modules are switched on, such as courses or the leaderboard',
		path: '/settings/features',
		bodyKey: 'features',
	},
	{
		key: 'EventSettings',
		label: 'FluentEvent',
		noun: 'FluentEvent settings',
		about: 'the FluentEvent integration',
		path: '/settings/fluent-event-settings',
		bodyKey: 'settings',
	},
	{
		key: 'PlayerSettings',
		label: 'FluentPlayer',
		noun: 'FluentPlayer settings',
		about: 'the FluentPlayer video integration',
		path: '/settings/fluent-player-settings',
		bodyKey: 'settings',
	},
	{
		key: 'General',
		label: 'General',
		noun: 'general settings',
		about: 'the site title, portal address, logo and access rules',
		path: '/admin/general',
		bodyKey: 'settings',
	},
	{
		key: 'Mcp',
		label: 'MCP',
		noun: 'MCP settings',
		about: "the community's MCP server for AI tools",
		path: '/settings/mcp',
		bodyKey: 'settings',
	},
	{
		key: 'Menu',
		label: 'Menu',
		noun: 'menu settings',
		about: 'the portal sidebar and top menu items',
		path: '/settings/menu-settings',
		bodyKey: 'menuSettings',
	},
	{
		key: 'Onboarding',
		label: 'Onboarding',
		noun: 'onboarding settings',
		about: 'the first-run setup answers: site title, portal address and logo',
		path: '/admin/on-boardings',
	},
	{
		key: 'Privacy',
		label: 'Privacy',
		noun: 'privacy settings',
		about: 'who can see member profiles and the member directory',
		path: '/settings/privacy-settings',
		bodyKey: 'settings',
	},
	{
		key: 'ProfileLinks',
		label: 'Profile Link Providers',
		noun: 'profile link providers',
		about: 'the social link fields members can fill in on their profiles',
		path: '/admin/profile-link-providers',
	},
	{
		key: 'Push',
		label: 'Push Notifications',
		noun: 'push notification settings',
		about: 'browser push notifications',
		path: '/admin/push-settings',
		bodyKey: 'settings',
	},
	{
		key: 'WelcomeBanner',
		label: 'Welcome Banner',
		noun: 'welcome banner settings',
		about: 'the banner shown above the feed to guests and members',
		path: '/admin/welcome-banner',
		bodyKey: 'settings',
	},
	// Read-only areas
	{
		key: 'Auth',
		label: 'Auth',
		noun: 'auth settings',
		about: 'the login and sign-up forms and pages',
		path: '/admin/auth-settings',
	},
	{
		key: 'Colors',
		label: 'Colors',
		noun: 'color settings',
		about: 'the light and dark color schemes',
		path: '/settings/color-config',
	},
	{
		key: 'CrmTagging',
		label: 'CRM Tagging',
		noun: 'CRM tagging settings',
		about: 'the FluentCRM tags and lists linked to spaces and courses',
		path: '/settings/crm-tagging-config',
	},
	{
		key: 'GettingStarted',
		label: 'Getting Started',
		noun: 'getting started checklist',
		about: "the connected admin's setup checklist",
		path: '/settings/getting-started',
	},
];

/**
 * preSend: an email preview with no unsaved design goes to the GET route,
 * with the role in the query string; with a design it is POSTed.
 */
export const previewMethod: PreSendAction = async function (
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const body = (requestOptions.body as IDataObject) ?? {};
	if (body.design !== undefined) return requestOptions;
	const { role } = body;
	return {
		...requestOptions,
		method: 'GET',
		body: undefined,
		qs: { ...(requestOptions.qs ?? {}), ...(role ? { role } : {}) },
	};
};

const EMAIL_KEY_HINT =
	"The email's key, as Get Email Templates lists it, e.g. comment, new_post, announcement, weekly_digest, join_request, invitation, email_change, course_section, course_lesson or signup_verification";

const areaOperations: INodePropertyOptions[] = AREAS.flatMap((area) => {
	const get: INodePropertyOptions = {
		name: `Get ${area.label}`,
		value: `get${area.key}`,
		action: `Get ${area.noun}`,
		description: `Get ${area.about}. Needs community admin rights.`,
		routing: operationRouting({ method: 'GET', path: area.path }),
	};
	if (!area.bodyKey) return [get];
	const update: INodePropertyOptions = {
		name: `Update ${area.label}`,
		value: `update${area.key}`,
		action: `Update ${area.noun}`,
		description: `Save ${area.about}. Start from the settings object Get ${area.label} returns.`,
		routing: operationRouting({
			method: 'POST',
			path: area.path,
			preSend: [jsonToBody('settings', area.bodyKey)],
		}),
	};
	return [get, update];
});

const updateValues = AREAS.filter((area) => area.bodyKey).map((area) => `update${area.key}`);

export const settingOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['setting'] } },
	// Sorted by name, as n8n lists operations
	options: [
		...areaOperations,
		{
			name: 'Change Portal Slug',
			value: 'changePortalSlug',
			action: 'Change portal slug',
			description: "Move the community portal to a new address on the site, such as '/community'",
			routing: operationRouting({ method: 'POST', path: '/admin/on-boardings/change-slug' }),
		},
		{
			name: 'Enable MCP Hub',
			value: 'enableMcpHub',
			action: 'Enable MCP hub',
			description: "Connect the community's MCP server to the site's FluentHub MCP hub, if FluentHub is installed",
			routing: operationRouting({ method: 'POST', path: '/settings/mcp/enable-hub' }),
		},
		{
			name: 'Get Email Templates',
			value: 'getEmailTemplates',
			action: 'Get email templates',
			description:
				'List the built-in emails, with their group, reader roles and whether each can be previewed. Needs FluentCommunity 2.18 or later.',
			routing: operationRouting({ method: 'GET', path: '/admin/email-templates', rootProperty: 'emails' }),
		},
		{
			name: 'Preview Email Template',
			value: 'previewEmailTemplate',
			action: 'Preview email template',
			description:
				"Build one built-in email from the site's newest content and return its subject, inbox preview text and HTML. Needs FluentCommunity 2.18 or later.",
			routing: operationRouting({
				method: 'POST',
				path: '/admin/email-templates/{emailKey}/preview',
				preSend: [previewMethod],
			}),
		},
		{
			name: 'Send Test Email',
			value: 'sendTestEmail',
			action: 'Send test email',
			description:
				'Send one built-in email to the connected admin\'s own address, to check how it looks. Needs FluentCommunity 2.18 or later.',
			routing: operationRouting({ method: 'POST', path: '/admin/email-templates/{emailKey}/test' }),
		},
		{
			name: 'Get Order',
			value: 'getOrder',
			action: 'Get sidebar order',
			description: 'List the spaces or courses in the order the portal shows them',
			routing: operationRouting({ method: 'GET', path: '/settings/reorder', rootProperty: 'items' }),
		},
		{
			name: 'Install Add-On',
			value: 'installAddOn',
			action: 'Install add-on plugin',
			description:
				'Install and activate a free WPManageNinja add-on plugin on the site. Needs the WordPress right to install plugins.',
			routing: operationRouting({ method: 'POST', path: '/settings/install_plugin' }),
		},
		{
			name: 'Install MCP Adapter',
			value: 'installMcpAdapter',
			action: 'Install MCP adapter',
			description:
				"Install the WordPress MCP adapter plugin that the community's MCP server runs on. Needs the WordPress right to install plugins.",
			routing: operationRouting({ method: 'POST', path: '/settings/mcp/install-adapter' }),
		},
		{
			name: 'Remove Site Icon',
			value: 'removeSiteIcon',
			action: 'Remove site icon',
			description: "Remove the site's browser icon",
			routing: operationRouting({ method: 'DELETE', path: '/admin/site-icon' }),
		},
		{
			name: 'Update Getting Started',
			value: 'updateGettingStarted',
			action: 'Update getting started checklist',
			description: "Dismiss, reopen or mark done the connected admin's setup checklist",
			routing: operationRouting({ method: 'POST', path: '/settings/getting-started' }),
		},
		{
			name: 'Update Profile Link Providers',
			value: 'updateProfileLinks',
			action: 'Update profile link providers',
			description:
				'Requires FluentCommunity Pro. Choose the social link fields members can fill in; the free plugin accepts the call but nothing saves it.',
			routing: operationRouting({
				method: 'POST',
				path: '/admin/profile-link-providers',
				preSend: [idListToBody('providers', 'configs', false)],
			}),
		},
		{
			name: 'Update Onboarding',
			value: 'updateOnboarding',
			action: 'Update onboarding settings',
			description:
				"Run FluentCommunity's first-run setup: site title, portal address, logo and starter spaces. Plugin installs and the newsletter sign-up happen only when switched on here.",
			routing: operationRouting({ method: 'POST', path: '/admin/on-boardings' }),
		},
		{
			name: 'Update Order',
			value: 'updateOrder',
			action: 'Update sidebar order',
			description: 'Set the order the portal shows spaces or courses in',
			routing: operationRouting({ method: 'POST', path: '/settings/reorder' }),
		},
		{
			name: 'Upload Site Icon',
			value: 'uploadSiteIcon',
			action: 'Upload site icon',
			description: "Set the site's browser icon from a PNG, JPG, GIF or WebP image under 5 MB",
			routing: operationRouting({
				method: 'POST',
				path: '/admin/site-icon',
				preSend: [binaryToMultipart('file')],
			}),
		},
	].sort((a, b) => (a.name < b.name ? -1 : 1)),
	default: 'getGeneral',
};

export const settingFields: INodeProperties[] = [
	{
		displayName: 'Email Key',
		name: 'emailKey',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. comment',
		description: EMAIL_KEY_HINT,
		displayOptions: { show: show(['previewEmailTemplate', 'sendTestEmail']) },
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show: show(['previewEmailTemplate', 'sendTestEmail']) },
		options: [
			{
				displayName: 'Design (JSON)',
				name: 'design',
				type: 'json',
				default: '{\n  "email_footer": ""\n}',
				description:
					'Unsaved email design settings to try for this email only; nothing is saved. Keys: logo, email_footer, and with FluentCommunity Pro also disable_powered_by, email_button_color, email_corners, email_background, email_background_color.',
				routing: {
					send: {
						type: 'body',
						property: 'design',
						value: '={{ typeof $value === "string" ? JSON.parse($value || "{}") : $value }}',
					},
				},
			},
			{
				displayName: 'Reader Role',
				name: 'role',
				type: 'string',
				default: '',
				placeholder: 'e.g. post_author',
				description:
					"The reader wording to use, from the email's roles in Get Email Templates. Empty means the default wording.",
				routing: { send: { type: 'body', property: 'role' } },
			},
		],
	},
	{
		displayName: 'Settings (JSON)',
		name: 'settings',
		type: 'json',
		default: '{}',
		required: true,
		description:
			'The full settings object, in the shape the matching Get operation returns. Fields left out may be reset to their defaults.',
		displayOptions: { show: show(updateValues) },
	},
	{
		displayName: 'New Slug',
		name: 'newSlug',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. community',
		description: 'The new address part of the portal URL',
		displayOptions: { show: show(['changePortalSlug']) },
		routing: { send: { type: 'body', property: 'new_slug' } },
	},
	...versionedCollection(
		show(['enableMcpHub']),
		{ displayName: 'Options', name: 'options', placeholder: 'Add Option' },
		[
			{
				displayName: 'Target',
				name: 'target',
				type: 'string',
				default: 'hub',
				placeholder: 'e.g. hub',
				description: "Where FluentHub registers the server. 'hub' unless FluentHub documents another target.",
				displayOptions: { show: show(['enableMcpHub']) },
				routing: { send: { type: 'body', property: 'target' } },
			},
		],
	),
	{
		displayName: 'Type',
		name: 'type',
		type: 'options',
		options: [
			{ name: 'Courses', value: 'courses' },
			{ name: 'Spaces', value: 'spaces' },
		],
		default: 'spaces',
		description: 'Whether to order spaces or courses',
		displayOptions: { show: show(['getOrder']) },
		routing: { send: { type: 'query', property: 'type' } },
	},
	{
		displayName: 'Type',
		name: 'type',
		type: 'options',
		options: [
			{ name: 'Courses', value: 'courses' },
			{ name: 'Spaces', value: 'spaces' },
		],
		default: 'spaces',
		description: 'Whether to order spaces or courses',
		displayOptions: { show: show(['updateOrder']) },
		routing: { send: { type: 'body', property: 'type' } },
	},
	{
		displayName: 'IDs in Order',
		name: 'order',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. 5, 1, 6',
		description: 'Comma-separated space or course IDs, first at the top',
		displayOptions: { show: show(['updateOrder']) },
		routing: {
			send: {
				type: 'body',
				property: 'order',
				value: '={{ String($value).split(",").map((id) => Number(id.trim())).filter((id) => id) }}',
			},
		},
	},
	{
		displayName: 'Add-On',
		name: 'plugin',
		type: 'options',
		options: [
			{ name: 'FluentEvent', value: 'fluent-event' },
			{ name: 'FluentCommunity Chat', value: 'fluent-messaging' },
			{ name: 'FluentNotify', value: 'fluent-notify' },
			{ name: 'FluentPlayer', value: 'fluent-player' },
		],
		default: 'fluent-player',
		description: 'The plugin to install',
		displayOptions: { show: show(['installAddOn']) },
		routing: { send: { type: 'body', property: 'plugin' } },
	},
	{
		displayName: 'Action',
		name: 'checklistAction',
		type: 'options',
		options: [
			{ name: 'Dismiss', value: 'dismiss', description: 'Hide the checklist' },
			{ name: 'Mark Celebrated', value: 'celebrated', description: 'Record that the finished checklist was celebrated' },
			{ name: 'Reopen', value: 'reopen', description: 'Show the checklist again' },
		],
		default: 'dismiss',
		description: 'What to do with the checklist',
		displayOptions: { show: show(['updateGettingStarted']) },
		routing: { send: { type: 'body', property: 'action' } },
	},
	{
		displayName: 'Onboarding Fields',
		name: 'onboardingFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: show(['updateOnboarding']) },
		options: [
			{
				displayName: 'Install FluentCart',
				name: 'installFluentcart',
				type: 'boolean',
				default: false,
				description: 'Whether to install and activate the FluentCart plugin',
				routing: { send: { type: 'body', property: 'settings.install_fluentcart', value: '={{ $value ? "yes" : "no" }}' } },
			},
			{
				displayName: 'Install FluentCRM',
				name: 'installFluentcrm',
				type: 'boolean',
				default: false,
				description: 'Whether to install and activate the FluentCRM plugin',
				routing: { send: { type: 'body', property: 'settings.install_fluentcrm', value: '={{ $value ? "yes" : "no" }}' } },
			},
			{
				displayName: 'Install FluentSMTP',
				name: 'installFluentsmtp',
				type: 'boolean',
				default: false,
				description: 'Whether to install and activate the FluentSMTP plugin',
				routing: { send: { type: 'body', property: 'settings.install_fluentsmtp', value: '={{ $value ? "yes" : "no" }}' } },
			},
			{
				displayName: 'Logo URL',
				name: 'logo',
				type: 'string',
				default: '',
				placeholder: 'e.g. https://example.com/wp-content/uploads/logo.png',
				description: 'A logo uploaded to FluentCommunity, by its URL',
				routing: { send: { type: 'body', property: 'settings.logo' } },
			},
			{
				displayName: 'Newsletter Email',
				name: 'userEmailAddress',
				type: 'string',
				default: '',
				placeholder: 'e.g. name@email.com',
				description: "The email for FluentCommunity's newsletter, with 'Subscribe to Newsletter'",
				routing: { send: { type: 'body', property: 'settings.user_email_address' } },
			},
			{
				displayName: 'Newsletter Name',
				name: 'userFullName',
				type: 'string',
				default: '',
				placeholder: 'e.g. Nathan Smith',
				description: "The name for FluentCommunity's newsletter, with 'Subscribe to Newsletter'",
				routing: { send: { type: 'body', property: 'settings.user_full_name' } },
			},
			{
				displayName: 'Portal Slug',
				name: 'slug',
				type: 'string',
				default: '',
				placeholder: 'e.g. community',
				description: "The portal's address on the site. Ignored when the slug is fixed in wp-config.",
				routing: { send: { type: 'body', property: 'settings.slug' } },
			},
			{
				displayName: 'Share Data',
				name: 'shareData',
				type: 'boolean',
				default: false,
				description: 'Whether to share essential site data with FluentCommunity along with the newsletter sign-up',
				routing: { send: { type: 'body', property: 'settings.share_data', value: '={{ $value ? "yes" : "no" }}' } },
			},
			{
				displayName: 'Site Title',
				name: 'siteTitle',
				type: 'string',
				default: '',
				placeholder: 'e.g. Makers Club',
				description: "The community's name",
				routing: { send: { type: 'body', property: 'settings.site_title' } },
			},
			{
				displayName: 'Starter Spaces',
				name: 'template',
				type: 'options',
				options: [
					{ name: 'Blank', value: 'blank', description: 'No starter spaces' },
					{ name: 'Community', value: 'community', description: 'Start Here, Say Hello and the other starter spaces' },
					{ name: 'Course', value: 'course', description: 'The starter spaces plus a Courses group' },
					{ name: 'Product', value: 'product', description: 'The starter spaces plus product discussion spaces' },
				],
				default: 'blank',
				description: 'Starter spaces to create. FluentCommunity only creates them while the community has fewer than 2 spaces.',
				routing: { send: { type: 'body', property: 'settings.template' } },
			},
			{
				displayName: 'Subscribe to Newsletter',
				name: 'subscribeToNewsletter',
				type: 'boolean',
				default: false,
				description: "Whether to sign the newsletter email up to FluentCommunity's newsletter",
				routing: {
					send: { type: 'body', property: 'settings.subscribe_to_newsletter', value: '={{ $value ? "yes" : "no" }}' },
				},
			},
		],
	},
	{
		displayName: 'Providers',
		name: 'providers',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. instagram, linkedin, youtube',
		description: 'Comma-separated provider keys, from Get Profile Link Providers',
		displayOptions: { show: show(['updateProfileLinks']) },
	},
	{ ...binaryPropertyField, displayOptions: { show: show(['uploadSiteIcon']) } },
];
