import type {
	IDataObject,
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	INodeProperties,
	PreSendAction,
} from 'n8n-workflow';
import { spaceGroupLocator, spaceIdLocator } from '../../shared/descriptions';
import {
	FROM_V1_1,
	getManyFields,
	idListToBody,
	operationRouting,
	outputFields,
	parameterToBody,
	V1_ONLY,
} from '../../shared/routing';

/** Fields kept by 'Simplified' for a space group. The nested `spaces` list is left out. */
const GROUP_SIMPLE_FIELDS = [
	'id',
	'title',
	'slug',
	'description',
	'status',
	'serial',
	'settings',
	'created_at',
	'updated_at',
];

/** Every field a space group has (live, nodes-lab, 2026-12-05), for 'Selected Fields'. */
const GROUP_ALL_FIELDS = [
	'cover_photo',
	'created_at',
	'created_by',
	'description',
	'id',
	'logo',
	'parent_id',
	'privacy',
	'serial',
	'settings',
	'slug',
	'spaces',
	'status',
	'title',
	'type',
	'updated_at',
];

/**
 * preSend: the re-index route takes `indexes` as group ID → position (0 first);
 * the node takes the group IDs in their new order.
 */
export const groupOrderToIndexes: PreSendAction = async function (
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const ids = String(this.getNodeParameter('groupIds', ''))
		.split(',')
		.map((id) => id.trim())
		.filter((id) => id !== '');
	const indexes: IDataObject = {};
	ids.forEach((id, position) => {
		indexes[id] = position;
	});
	return { ...requestOptions, body: { ...((requestOptions.body as IDataObject) ?? {}), indexes } };
};

const show = (operation: string[]) => ({ resource: ['spaceGroup'], operation });

const body = (property: string) => ({ send: { type: 'body' as const, property } });

export const spaceGroupOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['spaceGroup'] } },
	options: [
		{
			name: 'Create',
			value: 'create',
			action: 'Create space group',
			description: 'Add a sidebar group that spaces and courses can be listed under',
			routing: operationRouting({
				method: 'POST',
				path: '/spaces/space_groups',
				rootProperty: 'group',
				simplifyFields: GROUP_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Delete',
			value: 'delete',
			action: 'Delete space group',
			description: 'Permanently remove an empty space group. A group that still has spaces is refused.',
			routing: operationRouting({
				method: 'DELETE',
				path: '/spaces/space_groups/{groupId}',
				deleted: true,
			}),
		},
		{
			name: 'Get Many',
			value: 'getAll',
			action: 'Get many space groups',
			description: 'List the space groups in sidebar order, each with its spaces and courses',
			routing: operationRouting({
				method: 'GET',
				path: '/spaces/space_groups',
				rootProperty: 'groups',
				simplifyFields: GROUP_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Move Space',
			value: 'moveSpace',
			action: 'Move space to space group',
			description: 'List a space or course under a different space group in the sidebar',
			routing: operationRouting({
				method: 'PATCH',
				path: '/spaces/space_groups/move-space',
				preSend: [parameterToBody('spaceId', 'space_id'), parameterToBody('groupId', 'group_id')],
			}),
		},
		{
			name: 'Reorder',
			value: 'reorder',
			action: 'Reorder space groups',
			description: 'Set the order of space groups in the sidebar',
			routing: operationRouting({
				method: 'PATCH',
				path: '/spaces/space_groups/re-index',
				preSend: [groupOrderToIndexes],
			}),
		},
		{
			name: 'Reorder Spaces',
			value: 'reorderSpaces',
			action: 'Reorder spaces in space group',
			description: 'Set the order of spaces and courses within the sidebar',
			routing: operationRouting({
				method: 'PATCH',
				path: '/spaces/space_groups/re-index-spaces',
				preSend: [idListToBody('spaceIds', 'indexes')],
			}),
		},
		{
			name: 'Update',
			value: 'update',
			action: 'Update space group',
			description:
				"Replace a space group's title and description. A description left empty is cleared.",
			routing: operationRouting({
				method: 'PUT',
				path: '/spaces/space_groups/{groupId}',
				rootProperty: 'group',
				simplifyFields: GROUP_SIMPLE_FIELDS,
			}),
		},
	],
	default: 'getAll',
};

const alwaysShowSpaces: INodeProperties = {
	displayName: 'Always Show Spaces',
	name: 'alwaysShowSpaces',
	description: "Whether the group's spaces stay listed in the sidebar, or fold away until opened",
	type: 'options',
	options: [
		{ name: 'Yes', value: 'yes' },
		{ name: 'No', value: 'no' },
	],
	default: 'yes',
	routing: body('settings.always_show_spaces'),
};

export const spaceGroupFields: INodeProperties[] = [
	{
		...spaceGroupLocator,
		displayOptions: { show: show(['delete', 'moveSpace', 'update']) },
	},
	{ ...spaceIdLocator, displayOptions: { show: show(['moveSpace']) } },
	{
		displayName: 'Group IDs',
		name: 'groupIds',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. 3, 1, 2',
		description: 'Comma-separated space group IDs in their new order, first at the top',
		displayOptions: { show: show(['reorder']) },
	},
	{
		displayName: 'Space IDs',
		name: 'spaceIds',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. 4, 1, 6',
		description:
			'Comma-separated space and course IDs in their new order, first at the top. Spaces left out keep their place.',
		displayOptions: { show: show(['reorderSpaces']) },
	},
	{
		displayName: 'Title',
		name: 'title',
		description: "The group's name. It must not be used by another group, space or course.",
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. Learning',
		displayOptions: { show: show(['create', 'update']) },
		routing: body('title'),
	},
	{
		displayName: 'Slug',
		name: 'slug',
		description: 'A unique short name for the group, e.g. learning',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. learning',
		displayOptions: { show: show(['create']) },
		routing: body('slug'),
	},
	{
		displayName: 'Description',
		name: 'description',
		description: 'A short description of the group. On Update, an empty value clears it.',
		type: 'string',
		typeOptions: { rows: 2 },
		default: '',
		placeholder: 'e.g. Courses and study spaces',
		displayOptions: { show: { ...show(['update']), ...V1_ONLY } },
		routing: body('description'),
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: show(['create']) },
		options: [
			{
				displayName: 'Description',
				name: 'description',
				description: 'A short description of the group',
				type: 'string',
				typeOptions: { rows: 2 },
				default: '',
				placeholder: 'e.g. Courses and study spaces',
				routing: body('description'),
			},
			alwaysShowSpaces,
		],
	},
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: { ...show(['update']), ...V1_ONLY } },
		options: [alwaysShowSpaces],
	},
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: { ...show(['update']), ...FROM_V1_1 } },
		options: [
			alwaysShowSpaces,
			{
				displayName: 'Description',
				name: 'description',
				description:
					'A short description of the group. FluentCommunity 2.17.0 clears the description when this is left out; later versions keep it.',
				type: 'string',
				typeOptions: { rows: 2 },
				default: '',
				placeholder: 'e.g. Courses and study spaces',
				routing: body('description'),
			},
		],
	},
	...getManyFields(show(['getAll']), { paginated: false }),
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show: show(['getAll']) },
		options: [
			{
				displayName: 'IDs and Titles Only',
				name: 'optionsOnly',
				type: 'boolean',
				default: false,
				description: "Whether to return only each group's ID and title, without its spaces. Every group is listed.",
				routing: { send: { type: 'query', property: 'options_only', value: '={{ $value ? 1 : undefined }}' } },
			},
		],
	},
	...outputFields(show(['create', 'getAll', 'update']), 'id', GROUP_ALL_FIELDS),
];
