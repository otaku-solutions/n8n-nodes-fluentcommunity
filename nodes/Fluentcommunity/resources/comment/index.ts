import type { INodeProperties } from 'n8n-workflow';
import {
	COMMENT_ALL_FIELDS,
	COMMENT_SIMPLE_FIELDS,
	commentLocator,
	postLocator,
	REACTION_ALL_FIELDS,
	REACTION_SIMPLE_FIELDS,
} from '../../shared/descriptions';
import { addToBody, getManyFields, operationRouting, outputFields } from '../../shared/routing';

const show = (operation: string[]) => ({ resource: ['comment'], operation });

const commentText: INodeProperties = {
	displayName: 'Text',
	name: 'comment',
	type: 'string',
	typeOptions: { rows: 3 },
	default: '',
	required: true,
	placeholder: 'e.g. Thanks for sharing, @nathan!',
	description: 'The comment in Markdown. Mention a member with @username.',
	routing: { send: { type: 'body', property: 'comment' } },
};

export const commentOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['comment'] } },
	options: [
		{
			name: 'Add Reaction',
			value: 'addReaction',
			action: 'Add reaction to comment',
			description: 'Like a comment as the connected user',
			routing: operationRouting({
				method: 'POST',
				path: '/feeds/{postId}/comments/{commentId}/reactions',
				preSend: [addToBody({ state: true })],
			}),
		},
		{
			name: 'Create',
			value: 'create',
			action: 'Create comment',
			description: 'Comment on a post, or reply to a comment, as the connected user',
			routing: operationRouting({
				method: 'POST',
				path: '/feeds/{postId}/comments',
				rootProperty: 'comment',
				simplifyFields: COMMENT_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Delete',
			value: 'delete',
			action: 'Delete comment',
			description: 'Permanently remove a comment',
			routing: operationRouting({
				method: 'DELETE',
				path: '/feeds/{postId}/comments/{commentId}',
				deleted: true,
			}),
		},
		{
			name: 'Get',
			value: 'get',
			action: 'Get comment',
			description: 'Retrieve a comment',
			routing: operationRouting({
				method: 'GET',
				path: '/comments/{commentId}',
				rootProperty: 'comment',
				simplifyFields: COMMENT_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Get Many',
			value: 'getAll',
			action: 'Get many comments',
			description: "List a post's comments and replies, oldest first",
			routing: operationRouting({
				method: 'GET',
				path: '/feeds/{postId}/comments',
				rootProperty: 'comments',
				simplifyFields: COMMENT_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Get Reactions',
			value: 'getReactions',
			action: 'Get reactions to comment',
			description: 'List the members who liked a comment (up to 100)',
			routing: operationRouting({
				method: 'GET',
				path: '/comments/{commentId}/reactions',
				rootProperty: 'reactions',
				simplifyFields: REACTION_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Remove Reaction',
			value: 'removeReaction',
			action: 'Remove reaction from comment',
			description: "Take back the connected user's like on a comment",
			routing: operationRouting({
				method: 'POST',
				path: '/feeds/{postId}/comments/{commentId}/reactions',
				preSend: [addToBody({ state: false })],
			}),
		},
		{
			name: 'Update',
			value: 'update',
			action: 'Update comment',
			description: "Replace a comment's text",
			routing: operationRouting({
				method: 'POST',
				path: '/feeds/{postId}/comments/{commentId}',
				rootProperty: 'comment',
				simplifyFields: COMMENT_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Update Settings',
			value: 'updateSettings',
			action: 'Update comment settings',
			description:
				'Pin or unpin a top-level comment on its post. Needs a moderator; pinning unpins the post\'s other pinned comment.',
			routing: operationRouting({
				method: 'PATCH',
				path: '/feeds/{postId}/comments/{commentId}',
				rootProperty: 'comment',
				simplifyFields: COMMENT_SIMPLE_FIELDS,
			}),
		},
	],
	default: 'get',
};

export const commentFields: INodeProperties[] = [
	{
		...postLocator,
		description: 'The post the comment is on',
		displayOptions: {
			show: show([
				'addReaction',
				'create',
				'delete',
				'get',
				'getAll',
				'getReactions',
				'removeReaction',
				'update',
				'updateSettings',
			]),
		},
	},
	{
		...commentLocator,
		displayOptions: {
			show: show([
				'addReaction',
				'delete',
				'get',
				'getReactions',
				'removeReaction',
				'update',
				'updateSettings',
			]),
		},
	},
	{
		displayName: 'Pinned',
		name: 'isSticky',
		type: 'boolean',
		default: true,
		description: 'Whether to pin the comment to the top of the post\'s comments',
		displayOptions: { show: show(['updateSettings']) },
		routing: { send: { type: 'body', property: 'is_sticky', value: '={{ $value ? 1 : 0 }}' } },
	},
	{ ...commentText, displayOptions: { show: show(['create', 'update']) } },
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: show(['create']) },
		options: [
			{
				displayName: 'Reply To Comment ID',
				name: 'parentId',
				type: 'number',
				default: 0,
				placeholder: 'e.g. 512',
				description: 'Post this as a reply to that comment, which must be on the same post',
				routing: { send: { type: 'body', property: 'parent_id' } },
			},
		],
	},
	// The comments route is not paginated: Limit only trims the output.
	...getManyFields(show(['getAll']), { paginated: false }),
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show: show(['get']) },
		options: [
			{
				displayName: 'For Editing',
				name: 'forEditing',
				type: 'boolean',
				default: false,
				description:
					"Whether to return the comment as an edit form loads it, with its uploaded images under media_images. Set Output to Raw to see them.",
				routing: { send: { type: 'query', property: 'context', value: '={{ $value ? "edit" : undefined }}' } },
			},
		],
	},
	...outputFields(
		show(['create', 'get', 'getAll', 'update', 'updateSettings']),
		'id',
		COMMENT_ALL_FIELDS,
	),
	...getManyFields(show(['getReactions']), { paginated: false }),
	...outputFields(show(['getReactions']), 'id', REACTION_ALL_FIELDS),
];
