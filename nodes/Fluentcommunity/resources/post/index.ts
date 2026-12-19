import type {
	IDataObject,
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	INodeProperties,
	PreSendAction,
} from 'n8n-workflow';
import {
	POST_ORDER_OPTIONS,
	POST_SIMPLE_FIELDS,
	postLocator,
	spaceIdLocator,
	spaceLocator,
	POST_ALL_FIELDS,
	REACTION_ALL_FIELDS,
	REACTION_SIMPLE_FIELDS,
} from '../../shared/descriptions';
import {
	addToBody,
	getManyFields,
	idListToBody,
	operationRouting,
	outputFields,
	parameterToBody,
	versionedCollection,
} from '../../shared/routing';
import { binaryPropertyField, binaryToMultipart } from '../../shared/upload';

const show = (operation: string[]) => ({ resource: ['post'], operation });

/**
 * preSend: topic IDs arrive as text, e.g. "3, 7"; the API takes a list of
 * numbers.
 */
export const splitTopicIds: PreSendAction = async function (
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const body = (requestOptions.body as IDataObject) ?? {};
	if (typeof body.topic_ids !== 'string') return requestOptions;
	const ids = body.topic_ids
		.split(',')
		.map((id) => id.trim())
		.filter((id) => id !== '')
		.map(Number);
	return { ...requestOptions, body: { ...body, topic_ids: ids } };
};

/**
 * preSend: FluentCommunity reads the media and link data of a Markdown
 * preview only when a 'feed' object comes with 'with: [meta]'.
 */
export const markdownFeed: PreSendAction = async function (
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const body = (requestOptions.body as IDataObject) ?? {};
	if (!body.with || body.feed !== undefined) return requestOptions;
	return { ...requestOptions, body: { ...body, feed: {} } };
};

const topicIdsField: INodeProperties = {
	displayName: 'Topic IDs',
	name: 'topicIds',
	type: 'string',
	default: '',
	placeholder: 'e.g. 3, 7',
	description:
		'Requires FluentCommunity Pro. Comma-separated topic IDs. Spaces that require a topic reject posts without one.',
	routing: { send: { type: 'body', property: 'topic_ids' } },
};

const titleField: INodeProperties = {
	displayName: 'Title',
	name: 'title',
	type: 'string',
	default: '',
	placeholder: 'e.g. Welcome to the community',
	description: 'Used only when post titles are turned on in the community settings',
	routing: { send: { type: 'body', property: 'title' } },
};

const imageUrlsField: INodeProperties = {
	displayName: 'Image URLs',
	name: 'imageUrls',
	type: 'string',
	default: '',
	placeholder: 'e.g. https://example.com/wp-content/uploads/fluent-community/photo.webp?media_key=abc',
	description: "Comma-separated addresses of images from 'Upload Image', shown with the post",
	routing: {
		send: {
			type: 'body',
			property: 'media_images',
			value: "={{ String($value).split(',').map(url => url.trim()).filter(url => url).map(url => ({ url, provider: 'uploader' })) }}",
		},
	},
};

const messageDescription = 'The post text in Markdown. Mention a member with @username.';

const announcementEmailField: INodeProperties = {
	displayName: 'Send Announcement Email',
	name: 'sendAnnouncementEmail',
	type: 'boolean',
	default: false,
	description:
		'Whether to email the post to every member of its space. Needs a community moderator and announcement emails turned on in the email settings.',
	routing: {
		send: { type: 'body', property: 'send_announcement_email', value: '={{ $value ? "yes" : undefined }}' },
	},
};

const pollTypeField: INodeProperties = {
	displayName: 'Poll Type',
	name: 'pollType',
	type: 'options',
	options: [
		{ name: 'Multiple Choice', value: 'multi_choice' },
		{ name: 'Single Choice', value: 'single_choice' },
	],
	default: 'multi_choice',
	description: "Whether members can pick more than one answer. Used with 'Poll Options'.",
	routing: { send: { type: 'body', property: 'survey.type' } },
};

const pollEndDateField: INodeProperties = {
	displayName: 'Poll End Date',
	name: 'pollEndDate',
	type: 'dateTime',
	default: '',
	description: "When voting closes. Used with 'Poll Options'.",
	routing: { send: { type: 'body', property: 'survey.end_date' } },
};

export const postOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['post'] } },
	options: [
		{
			name: 'Add Reaction',
			value: 'addReaction',
			action: 'Add reaction to post',
			description:
				'Like or bookmark a post as the connected user. Reacting twice is not an error.',
			routing: operationRouting({ method: 'POST', path: '/feeds/{postId}/react' }),
		},
		{
			name: 'Add or Remove Reaction',
			value: 'toggleReaction',
			action: 'Add or remove reaction on post',
			description:
				"Like or bookmark a post as the connected user, or take it back with 'Remove'. The post's reaction count comes back.",
			routing: operationRouting({ method: 'POST', path: '/feeds/{postId}/reactions/toggle' }),
		},
		{
			name: 'Create',
			value: 'create',
			action: 'Create post',
			description: 'Publish a post in a space as the connected user',
			routing: operationRouting({
				method: 'POST',
				path: '/feeds',
				rootProperty: 'feed',
				simplifyFields: POST_SIMPLE_FIELDS,
				preSend: [parameterToBody('spaceSlug', 'space'), splitTopicIds],
			}),
		},
		{
			name: 'Delete',
			value: 'delete',
			action: 'Delete post',
			description: 'Permanently remove a post with its comments and reactions',
			routing: operationRouting({ method: 'DELETE', path: '/feeds/{postId}', deleted: true }),
		},
		{
			name: 'Get',
			value: 'get',
			action: 'Get post',
			description: 'Retrieve a post',
			routing: operationRouting({
				method: 'GET',
				path: '/feeds/{postId}/by-id',
				rootProperty: 'feed',
				simplifyFields: POST_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Get Bookmarks',
			value: 'getBookmarks',
			action: 'Get bookmarked posts',
			description: 'List the posts the connected user bookmarked, newest first',
			routing: operationRouting({
				method: 'GET',
				path: '/feeds/bookmarks',
				rootProperty: 'feeds.data',
				simplifyFields: POST_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Get Changes',
			value: 'getChanges',
			action: 'Get post changes',
			description:
				'List the IDs of posts created, updated or deleted since a time (up to 100 updated and 50 deleted)',
			routing: operationRouting({ method: 'GET', path: '/feeds/ticker-updates', rootProperty: 'updates' }),
		},
		{
			name: 'Get Link Preview',
			value: 'getLinkPreview',
			action: 'Get link preview',
			description: 'Fetch the title, description and image FluentCommunity would show for a web address',
			routing: operationRouting({ method: 'GET', path: '/feeds/oembed', rootProperty: 'oembed' }),
		},
		{
			name: 'Get Live Updates',
			value: 'getLiveUpdates',
			action: 'Get live updates',
			description:
				"Get the posts changed in the last few minutes (up to 20) and the connected user's unread notification count",
			routing: operationRouting({ method: 'GET', path: '/feeds/ticker' }),
		},
		{
			name: 'Get Many',
			value: 'getAll',
			action: 'Get many posts',
			description: 'List the posts you can see, newest first',
			routing: operationRouting({
				method: 'GET',
				path: '/feeds',
				// Without this, a space's pinned post is left out of the list.
				qs: { disable_sticky: 'yes' },
				rootProperty: 'feeds.data',
				simplifyFields: POST_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Get Many by ID',
			value: 'getManyById',
			action: 'Get many posts by ID',
			description: 'Retrieve up to 20 published posts by their IDs in one request',
			routing: operationRouting({
				method: 'POST',
				path: '/feeds/batch',
				rootProperty: 'feeds',
				simplifyFields: POST_SIMPLE_FIELDS,
				preSend: [idListToBody('postIds', 'feed_ids')],
			}),
		},
		{
			name: 'Get Poll Voters',
			value: 'getPollVoters',
			action: 'Get poll voters',
			description: 'List the members who voted for one option of a poll post (up to 100)',
			routing: operationRouting({
				method: 'GET',
				path: '/feeds/{postId}/apps/survey-voters/{optionSlug}',
				rootProperty: 'voters',
			}),
		},
		{
			name: 'Get Reactions',
			value: 'getReactions',
			action: 'Get reactions to post',
			description: 'List the members who liked a post (up to 100)',
			routing: operationRouting({
				method: 'GET',
				path: '/feeds/{postId}/reactions',
				rootProperty: 'reactions',
				simplifyFields: REACTION_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Get by Slug',
			value: 'getBySlug',
			action: 'Get post by slug',
			description: "Retrieve a post by the slug in its address, such as 'welcome-to-the-community'",
			routing: operationRouting({
				method: 'GET',
				path: '/feeds/{postSlug}/by-slug',
				rootProperty: 'feed',
				simplifyFields: POST_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Remove Link Preview',
			value: 'removeLinkPreview',
			action: 'Remove link preview from post',
			description: 'Remove the link preview image shown under a post. The text stays.',
			routing: operationRouting({ method: 'DELETE', path: '/feeds/{postId}/media-preview' }),
		},
		{
			name: 'Remove Reaction',
			value: 'removeReaction',
			action: 'Remove reaction from post',
			description: "Take back the connected user's like or bookmark on a post",
			routing: operationRouting({
				method: 'POST',
				path: '/feeds/{postId}/react',
				preSend: [addToBody({ remove: true })],
			}),
		},
		{
			name: 'Render Markdown',
			value: 'renderMarkdown',
			action: 'Render markdown',
			description: 'Turn Markdown text into the HTML FluentCommunity would show for it, without saving anything',
			routing: operationRouting({ method: 'POST', path: '/feeds/markdown-preview', preSend: [markdownFeed] }),
		},
		{
			name: 'Update',
			value: 'update',
			action: 'Update post',
			description: "Replace a post's text, title and topics, or move it to another space",
			routing: operationRouting({
				method: 'POST',
				path: '/feeds/{postId}',
				rootProperty: 'feed',
				simplifyFields: POST_SIMPLE_FIELDS,
				preSend: [splitTopicIds],
			}),
		},
		{
			name: 'Update Settings',
			value: 'updateSettings',
			action: 'Update post settings',
			description:
				'Pin or unpin a post, turn its comments on or off, or list or unlist it. Only the settings you add change.',
			routing: operationRouting({
				method: 'PATCH',
				path: '/feeds/{postId}',
				rootProperty: 'feed',
				simplifyFields: POST_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Upload Image',
			value: 'uploadImage',
			action: 'Upload image',
			description:
				'Upload an image file for use in posts and comments. Returns its address to put in the post text.',
			routing: operationRouting({
				method: 'POST',
				path: '/feeds/media-upload',
				rootProperty: 'media',
				preSend: [binaryToMultipart('file')],
			}),
		},
		{
			name: 'Vote in Poll',
			value: 'vote',
			action: 'Vote in poll',
			description:
				'Cast the connected user\'s vote on a poll post. Returns the poll with the vote counts.',
			routing: operationRouting({
				method: 'POST',
				path: '/feeds/{postId}/apps/survey-vote',
				rootProperty: 'survey_config',
				preSend: [idListToBody('optionSlugs', 'vote_indexes', false)],
			}),
		},
	],
	default: 'get',
};

export const postFields: INodeProperties[] = [
	{ ...spaceLocator, displayOptions: { show: show(['create']) } },
	{
		...postLocator,
		displayOptions: {
			show: show([
				'addReaction',
				'delete',
				'get',
				'getPollVoters',
				'getReactions',
				'removeLinkPreview',
				'removeReaction',
				'toggleReaction',
				'update',
				'updateSettings',
				'vote',
			]),
		},
	},
	{
		displayName: 'Post Slug',
		name: 'postSlug',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. welcome-to-the-community',
		description: "The slug at the end of the post's address",
		displayOptions: { show: show(['getBySlug']) },
	},
	{
		displayName: 'Post IDs',
		name: 'postIds',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. 12, 15, 31',
		description: 'Comma-separated post IDs, up to 20. Posts the connected user cannot see are left out.',
		displayOptions: { show: show(['getManyById']) },
	},
	{
		displayName: 'Option Slug',
		name: 'optionSlug',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. option-1',
		description: "The poll option's slug, found in the post's survey_config options",
		displayOptions: { show: show(['getPollVoters']) },
	},
	{
		displayName: 'Option Slugs',
		name: 'optionSlugs',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. option-1',
		description:
			"Comma-separated slugs of the options to vote for, found in the post's survey_config options. Single-choice polls take one.",
		displayOptions: { show: show(['vote']) },
	},
	{
		displayName: 'Since',
		name: 'since',
		type: 'dateTime',
		default: '',
		required: true,
		description: 'Return changes after this time',
		displayOptions: { show: show(['getChanges']) },
		routing: { send: { type: 'query', property: 'since' } },
	},
	...versionedCollection(
		show(['getChanges']),
		{ displayName: 'Options', name: 'options', placeholder: 'Add Option' },
		[
			{
				displayName: 'Scope',
				name: 'context',
				type: 'string',
				default: 'global',
				placeholder: 'e.g. space-product-updates',
				description:
					"'global' for every post the connected user can see, 'space-' plus a space slug for one space, or 'user-' plus a user ID for one member's posts",
				displayOptions: { show: show(['getChanges']) },
				routing: { send: { type: 'query', property: 'context' } },
			},
		],
	),
	...versionedCollection(
		show(['getLiveUpdates']),
		{ displayName: 'Options', name: 'options', placeholder: 'Add Option' },
		[
			{
				displayName: 'Since',
				name: 'since',
				type: 'dateTime',
				default: '',
				description:
					'Return posts changed after this time. FluentCommunity looks back at most 5 minutes; empty means the last minute.',
				displayOptions: { show: show(['getLiveUpdates']) },
				routing: { send: { type: 'query', property: 'since', value: '={{ $value || undefined }}' } },
			},
		],
	),
	{
		displayName: 'URL',
		name: 'url',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. https://example.com/blog/launch',
		description: 'The web address to preview',
		displayOptions: { show: show(['getLinkPreview']) },
		routing: { send: { type: 'query', property: 'url' } },
	},
	{
		displayName: 'Text',
		name: 'text',
		type: 'string',
		typeOptions: { rows: 4 },
		default: '',
		required: true,
		placeholder: 'e.g. **Hello** @nathan',
		description: 'The Markdown to render',
		displayOptions: { show: show(['renderMarkdown']) },
		routing: { send: { type: 'body', property: 'text' } },
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show: show(['renderMarkdown']) },
		options: [
			{
				displayName: 'Include Media Data',
				name: 'includeMeta',
				type: 'boolean',
				default: false,
				description:
					'Whether to also return the link preview and image data FluentCommunity would save with a post of this text',
				routing: { send: { type: 'body', property: 'with', value: '={{ $value ? ["meta"] : undefined }}' } },
			},
			{
				...spaceIdLocator,
				required: false,
				description: "The space the post would go in, for 'Include Media Data'. Space rules such as raw HTML embeds then apply.",
				routing: { send: { type: 'body', property: 'feed.space_id' } },
			},
		],
	},
	{ ...binaryPropertyField, displayOptions: { show: show(['uploadImage']) } },
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show: show(['uploadImage']) },
		options: [
			{
				displayName: 'Context',
				name: 'context',
				type: 'string',
				default: '',
				placeholder: 'e.g. feed',
				description:
					"Where the image will be used. Sites can set a different maximum width per context with the 'fluent_community/media_upload_max_width_{context}' filter.",
				routing: { send: { type: 'body', property: 'context' } },
			},
			{
				displayName: 'Convert to WebP',
				name: 'convertToWebp',
				type: 'boolean',
				default: true,
				description: 'Whether FluentCommunity converts the image to WebP. Turn off to keep the original format.',
				routing: { send: { type: 'body', property: 'disable_convert', value: '={{ $value ? undefined : "yes" }}' } },
			},
			{
				displayName: 'Max Width',
				name: 'maxWidth',
				type: 'number',
				typeOptions: { minValue: 1 },
				default: 1200,
				description: "The widest the image may be, in pixels. Used with 'Resize'.",
				routing: { send: { type: 'body', property: 'max_width' } },
			},
			{
				displayName: 'Resize',
				name: 'resize',
				type: 'boolean',
				default: false,
				description: "Whether to shrink an image wider than 'Max Width'",
				routing: { send: { type: 'body', property: 'resize', value: '={{ $value ? "yes" : undefined }}' } },
			},
		],
	},
	{
		displayName: 'Settings',
		name: 'settings',
		type: 'collection',
		placeholder: 'Add Setting',
		default: {},
		description:
			'Pinning and listing need a moderator; authors can only turn comments on or off. Pinning a post unpins the other pinned post in its space.',
		displayOptions: { show: show(['updateSettings']) },
		options: [
			{
				displayName: 'Comments Disabled',
				name: 'commentsDisabled',
				type: 'boolean',
				default: false,
				description: 'Whether to stop members commenting on the post',
				routing: { send: { type: 'body', property: 'comments_disabled', value: '={{ $value ? 1 : 0 }}' } },
			},
			{
				displayName: 'Pinned',
				name: 'isSticky',
				type: 'boolean',
				default: false,
				description: 'Whether to pin the post to the top of its space',
				routing: { send: { type: 'body', property: 'is_sticky', value: '={{ $value ? 1 : 0 }}' } },
			},
			{
				displayName: 'Priority',
				name: 'priority',
				type: 'number',
				default: 0,
				description: 'Sort weight among pinned posts. Higher shows first.',
				routing: { send: { type: 'body', property: 'priority' } },
			},
			{
				displayName: 'Visibility',
				name: 'status',
				type: 'options',
				options: [
					{ name: 'Listed', value: 'published', description: 'Show the post in feeds' },
					{
						name: 'Unlisted',
						value: 'unlisted',
						description:
							'Requires FluentCommunity Pro. Hide the post from feeds; people with the link can still open it.',
					},
				],
				default: 'published',
				description: 'Whether the post shows in feeds',
				routing: { send: { type: 'body', property: 'status' } },
			},
		],
	},
	{
		displayName: 'Reaction',
		name: 'reactType',
		description: 'Like the post, or bookmark it for the connected user',
		type: 'options',
		options: [
			{ name: 'Bookmark', value: 'bookmark' },
			{ name: 'Like', value: 'like' },
		],
		default: 'like',
		displayOptions: { show: show(['addReaction', 'removeReaction', 'toggleReaction']) },
		routing: { send: { type: 'body', property: 'react_type' } },
	},
	{
		displayName: 'Remove',
		name: 'remove',
		type: 'boolean',
		default: false,
		description: 'Whether to take the reaction back instead of adding it',
		displayOptions: { show: show(['toggleReaction']) },
		routing: { send: { type: 'body', property: 'remove', value: '={{ $value ? 1 : undefined }}' } },
	},
	...getManyFields(show(['getReactions']), { paginated: false }),
	...outputFields(show(['getReactions']), 'id', REACTION_ALL_FIELDS),
	{
		displayName: 'Message',
		name: 'message',
		type: 'string',
		typeOptions: { rows: 4 },
		default: '',
		required: true,
		placeholder: 'e.g. Hello everyone! **Welcome** to the community.',
		description: messageDescription,
		displayOptions: { show: show(['create', 'update']) },
		routing: { send: { type: 'body', property: 'message' } },
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: show(['create']) },
		options: [
			imageUrlsField,
			pollEndDateField,
			{
				displayName: 'Poll Options',
				name: 'pollOptions',
				type: 'string',
				default: '',
				placeholder: 'e.g. Monday, Wednesday, Friday',
				description:
					"Comma-separated answers. Adding them makes the post a poll; their slugs come back as opt_1, opt_2 and so on.",
				routing: {
					send: {
						type: 'body',
						property: 'survey.options',
						value: "={{ String($value).split(',').map(label => label.trim()).filter(label => label).map(label => ({ label })) }}",
					},
				},
			},
			pollTypeField,
			announcementEmailField,
			titleField,
			topicIdsField,
		],
	},
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		description:
			'FluentCommunity replaces the whole post on update: a title or topics left out are cleared',
		displayOptions: { show: show(['update']) },
		options: [
			{
				...titleField,
				description:
					'Used only when post titles are turned on in the community settings. Left out, the title is cleared.',
			},
			{
				...imageUrlsField,
				description:
					"Comma-separated addresses of images from 'Upload Image'. Left out, the post keeps its images.",
			},
			{
				...topicIdsField,
				description:
					'Requires FluentCommunity Pro. Comma-separated topic IDs. Left out, the topics are cleared.',
			},
			{
				...spaceIdLocator,
				displayName: 'Move to Space',
				name: 'newSpaceId',
				required: false,
				description:
					"Move the post, with its comments and reactions, into this space. Needs admin rights in both spaces, and the author must be a member of the new space.",
				routing: { send: { type: 'body', property: 'new_space_id' } },
			},
			{
				displayName: 'Move to Author Profile',
				name: 'moveToProfile',
				type: 'boolean',
				default: false,
				description:
					"Whether to take the post out of its space and keep it on the author's profile only. Needs community admin rights in the space.",
				routing: { send: { type: 'body', property: 'move_to_profile', value: '={{ $value ? "yes" : undefined }}' } },
			},
			{
				...announcementEmailField,
				description:
					'Whether to mark the post to be emailed to every member of its space. Needs a community moderator. Left out, the post keeps its current choice.',
			},
			{
				...pollEndDateField,
				description: "When voting closes. Used with 'Poll Options'; left out then, the poll has no end date.",
			},
			{
				displayName: 'Poll Options',
				name: 'pollOptions',
				type: 'string',
				default: '',
				placeholder: 'e.g. Monday, Wednesday, Friday',
				description:
					"Comma-separated answers. List every existing answer in its current order, then any new ones. FluentCommunity 2.18 and later refuse to remove answers. Adding them to a post without a poll makes it a poll. Left out, the poll stays as it is.",
				routing: {
					send: {
						type: 'body',
						property: 'survey.options',
						value:
							"={{ String($value).split(',').map(label => label.trim()).filter(label => label).map((label, index) => ({ label, slug: 'opt_' + (index + 1) })) }}",
					},
				},
			},
			{
				...pollTypeField,
				description:
					"For a post that is not a poll yet: whether members can pick more than one answer. An existing poll keeps its type.",
			},
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				options: [
					{ name: 'Pending', value: 'pending', description: 'Waiting for moderator approval' },
					{ name: 'Published', value: 'published' },
					{ name: 'Scheduled', value: 'scheduled', description: 'Requires FluentCommunity Pro' },
					{
						name: 'Unlisted',
						value: 'unlisted',
						description: 'Requires FluentCommunity Pro. Hidden from feeds; people with the link can still open it.',
					},
				],
				default: 'published',
				description: 'Needs a community moderator; for anyone else it is ignored',
				routing: { send: { type: 'body', property: 'status' } },
			},
		],
	},
	...getManyFields(show(['getAll', 'getBookmarks'])),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: show(['getAll']) },
		options: [
			{
				displayName: 'Author User ID',
				name: 'userId',
				type: 'number',
				default: 0,
				placeholder: 'e.g. 42',
				description: "Only posts by this WordPress user. Find it in the member's data.",
				routing: { send: { type: 'query', property: 'user_id' } },
			},
			{
				displayName: 'Search',
				name: 'search',
				type: 'string',
				default: '',
				placeholder: 'e.g. onboarding',
				description: 'Matches the post text',
				routing: { send: { type: 'query', property: 'search' } },
			},
			{
				displayName: 'Search In',
				name: 'searchIn',
				type: 'multiOptions',
				options: [
					{ name: 'Post Comments', value: 'post_comments' },
					{ name: 'Post Text', value: 'post_content', description: 'The title and text of the post' },
				],
				default: [],
				description: "Where 'Search' looks. Empty means the post text only.",
				routing: { send: { type: 'query', property: 'search_in' } },
			},
			{
				displayName: 'Space Name or ID',
				name: 'space',
				type: 'options',
				typeOptions: { loadOptionsMethod: 'getSpaces' },
				default: '',
				description:
					'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
				routing: { send: { type: 'query', property: 'space' } },
			},
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				options: [
					{ name: 'Pending', value: 'pending' },
					{ name: 'Published', value: 'published' },
					{ name: 'Scheduled', value: 'scheduled' },
					{ name: 'Unlisted', value: 'unlisted' },
				],
				default: 'published',
				description:
					'Requires FluentCommunity Pro. Only posts with this status. Used only for community moderators, or with Author User ID set to the connected user.',
				routing: { send: { type: 'query', property: 'status' } },
			},
			{
				displayName: 'Topic Slug',
				name: 'topicSlug',
				type: 'string',
				default: '',
				placeholder: 'e.g. announcements',
				description: 'Requires FluentCommunity Pro. Only posts with this topic.',
				routing: { send: { type: 'query', property: 'topic_slug' } },
			},
		],
	},
	{
		displayName: 'Sort',
		name: 'sort',
		type: 'collection',
		placeholder: 'Add Sort',
		default: {},
		displayOptions: { show: show(['getAll']) },
		options: [
			{
				displayName: 'Order By',
				name: 'orderBy',
				description: 'How to order the posts',
				type: 'options',
				options: POST_ORDER_OPTIONS,
				default: 'latest',
				routing: { send: { type: 'query', property: 'order_by_type' } },
			},
		],
	},
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: show(['getBookmarks']) },
		options: [
			{
				displayName: 'Search',
				name: 'search',
				type: 'string',
				default: '',
				placeholder: 'e.g. onboarding',
				description: 'Matches the post text',
				routing: { send: { type: 'query', property: 'search' } },
			},
			{
				displayName: 'Topic Slug',
				name: 'topicSlug',
				type: 'string',
				default: '',
				placeholder: 'e.g. announcements',
				description: 'Requires FluentCommunity Pro. Only posts with this topic.',
				routing: { send: { type: 'query', property: 'topic_slug' } },
			},
			{
				displayName: 'Type',
				name: 'type',
				type: 'string',
				default: '',
				placeholder: 'e.g. text',
				description: "Only posts of this type, such as 'text'",
				routing: { send: { type: 'query', property: 'type' } },
			},
		],
	},
	{
		displayName: 'Sort',
		name: 'sort',
		type: 'collection',
		placeholder: 'Add Sort',
		default: {},
		displayOptions: { show: show(['getBookmarks']) },
		options: [
			{
				displayName: 'Order By',
				name: 'orderBy',
				description: 'How to order the posts',
				type: 'options',
				options: POST_ORDER_OPTIONS,
				default: 'latest',
				routing: { send: { type: 'query', property: 'order_by_type' } },
			},
		],
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show: show(['get', 'getBySlug']) },
		options: [
			{
				displayName: 'For Editing',
				name: 'forEditing',
				type: 'boolean',
				default: false,
				description:
					"Whether to return the post as an edit form loads it: with its topic IDs and uploaded images, ready for 'Update'. Needs edit rights on the post.",
				routing: { send: { type: 'query', property: 'context', value: '={{ $value ? "edit" : undefined }}' } },
			},
		],
	},
	...outputFields(
		show(['create', 'get', 'getAll', 'getBookmarks', 'getBySlug', 'getManyById', 'update', 'updateSettings']),
		'id',
		POST_ALL_FIELDS,
	),
];
