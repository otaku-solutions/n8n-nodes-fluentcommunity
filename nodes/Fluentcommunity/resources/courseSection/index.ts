import type { INodeProperties } from 'n8n-workflow';
import {
	COURSE_CONTENT_ALL_FIELDS,
	courseLocator,
	SECTION_SIMPLE_FIELDS,
	sectionLocator,
} from '../../shared/descriptions';
import {
	getManyFields,
	idOrderToIndexes,
	operationRouting,
	outputFields,
} from '../../shared/routing';

const show = (operation: string[]) => ({ resource: ['courseSection'], operation });

const body = (property: string) => ({ send: { type: 'body' as const, property } });

const STATUS_OPTIONS = [
	{ name: 'Archived', value: 'archived' },
	{ name: 'Draft', value: 'draft' },
	{ name: 'Published', value: 'published' },
];

export const courseSectionOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['courseSection'] } },
	options: [
		{
			name: 'Copy to Course',
			value: 'copy',
			action: 'Copy course section to course',
			description: 'Copy a section with its lessons from one course to the end of another',
			routing: operationRouting({
				method: 'PUT',
				path: '/admin/courses/{courseId}/copy-section',
				rootProperty: 'section',
				simplifyFields: SECTION_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Create',
			value: 'create',
			action: 'Create course section',
			description: 'Add a published section at the end of a course',
			routing: operationRouting({
				method: 'POST',
				path: '/admin/courses/{courseId}/sections',
				rootProperty: 'section',
				simplifyFields: SECTION_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Delete',
			value: 'delete',
			action: 'Delete course section',
			description: 'Permanently remove a section and every lesson in it',
			routing: operationRouting({
				method: 'DELETE',
				path: '/admin/courses/{courseId}/sections/{sectionId}',
				deleted: true,
			}),
		},
		{
			name: 'Get',
			value: 'get',
			action: 'Get course section',
			description: 'Retrieve a section with its lessons',
			routing: operationRouting({
				method: 'GET',
				path: '/admin/courses/{courseId}/sections/{sectionId}',
				rootProperty: 'topic',
				simplifyFields: SECTION_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Get Many',
			value: 'getAll',
			action: 'Get many course sections',
			description: "List a course's sections in course order, each with its lessons",
			routing: operationRouting({
				method: 'GET',
				path: '/admin/courses/{courseId}/sections',
				rootProperty: 'sections',
				simplifyFields: SECTION_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Reorder',
			value: 'reorder',
			action: 'Reorder course sections',
			description: "Set the order of a course's sections",
			routing: operationRouting({
				method: 'PATCH',
				path: '/admin/courses/{courseId}/sections/indexes',
				rootProperty: 'sections',
				simplifyFields: SECTION_SIMPLE_FIELDS,
				preSend: [idOrderToIndexes('sectionIds')],
			}),
		},
		{
			name: 'Reorder Lessons',
			value: 'reorderLessons',
			action: 'Reorder lessons in course section',
			description: 'Set the order of the lessons in a section',
			routing: operationRouting({
				method: 'PATCH',
				path: '/admin/courses/{courseId}/sections/{sectionId}/indexes',
				rootProperty: 'lessons',
				preSend: [idOrderToIndexes('lessonIds')],
			}),
		},
		{
			name: 'Replace',
			value: 'replace',
			action: 'Replace course section',
			description: "Set a section's title and status together",
			routing: operationRouting({
				method: 'PUT',
				path: '/admin/courses/{courseId}/sections/{sectionId}',
				rootProperty: 'topic',
				simplifyFields: SECTION_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Update',
			value: 'update',
			action: 'Update course section',
			description: "Change a section's title or status. Fields left out stay as they are.",
			routing: operationRouting({
				method: 'PATCH',
				path: '/admin/courses/{courseId}/sections/{sectionId}',
				rootProperty: 'topic',
				simplifyFields: SECTION_SIMPLE_FIELDS,
			}),
		},
	],
	default: 'getAll',
};

export const courseSectionFields: INodeProperties[] = [
	{
		...courseLocator,
		displayOptions: {
			show: show(['create', 'delete', 'get', 'getAll', 'reorder', 'reorderLessons', 'replace', 'update']),
		},
	},
	{
		...courseLocator,
		description: 'The course to copy the section into',
		displayOptions: { show: show(['copy']) },
	},
	{
		...sectionLocator,
		displayOptions: { show: show(['delete', 'get', 'reorderLessons', 'replace', 'update']) },
	},
	{
		displayName: 'Source Course ID',
		name: 'fromCourseId',
		type: 'number',
		default: 0,
		required: true,
		placeholder: 'e.g. 7',
		description: 'The course the section is in now',
		displayOptions: { show: show(['copy']) },
		routing: body('from_course_id'),
	},
	{
		displayName: 'Source Section ID',
		name: 'sourceSectionId',
		type: 'number',
		default: 0,
		required: true,
		placeholder: 'e.g. 12',
		description: 'The section to copy',
		displayOptions: { show: show(['copy']) },
		routing: body('section_id'),
	},
	{
		displayName: 'Section IDs',
		name: 'sectionIds',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. 12, 10, 11',
		description: 'Comma-separated section IDs in their new order, first at the top',
		displayOptions: { show: show(['reorder']) },
	},
	{
		displayName: 'Lesson IDs',
		name: 'lessonIds',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. 31, 30, 32',
		description: 'Comma-separated lesson IDs in their new order, first at the top',
		displayOptions: { show: show(['reorderLessons']) },
	},
	{
		displayName: 'Title',
		name: 'title',
		description: "The section's name",
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. Getting Started',
		displayOptions: { show: show(['replace']) },
		routing: body('title'),
	},
	{
		displayName: 'Status',
		name: 'status',
		description: 'Whether students see the section',
		type: 'options',
		options: STATUS_OPTIONS,
		default: 'published',
		required: true,
		displayOptions: { show: show(['replace']) },
		routing: body('status'),
	},
	{
		displayName: 'Title',
		name: 'title',
		description: "The section's name",
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. Getting Started',
		displayOptions: { show: show(['create']) },
		routing: body('title'),
	},
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: show(['update']) },
		options: [
			{
				displayName: 'Status',
				name: 'status',
				description: 'Whether students see the section',
				type: 'options',
				options: STATUS_OPTIONS,
				default: 'published',
				routing: body('status'),
			},
			{
				displayName: 'Title',
				name: 'title',
				description: "The section's name",
				type: 'string',
				default: '',
				placeholder: 'e.g. Getting Started',
				routing: body('title'),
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
				displayName: 'Published Only',
				name: 'onlyPublished',
				type: 'boolean',
				default: false,
				description: 'Whether to leave out draft sections and draft lessons',
				routing: {
					send: { type: 'query', property: 'conditions', value: '={{ $value ? ["only_published"] : undefined }}' },
				},
			},
		],
	},
	...outputFields(
		show(['copy', 'create', 'get', 'getAll', 'reorder', 'replace', 'update']),
		'id',
		[...COURSE_CONTENT_ALL_FIELDS, 'lessons'].sort(),
	),
];
