import type { INodeProperties } from 'n8n-workflow';
import {
	COMMENT_SIMPLE_FIELDS,
	COURSE_SIMPLE_FIELDS,
	courseLocator,
	COURSE_ALL_FIELDS,
} from '../../shared/descriptions';
import {
	getManyFields,
	jsonToBody,
	operationRouting,
	outputFields,
	versionedCollection,
} from '../../shared/routing';

const show = (operation: string[]) => ({ resource: ['course'], operation });

export const courseOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['course'] } },
	options: [
		{
			name: 'Create',
			value: 'create',
			action: 'Create course',
			description: 'Add a new course, as a draft unless you set its status',
			routing: operationRouting({
				method: 'POST',
				path: '/admin/courses',
				rootProperty: 'course',
				simplifyFields: COURSE_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Delete',
			value: 'delete',
			action: 'Delete course',
			description: 'Permanently remove a course with its lessons, comments and student enrollments',
			routing: operationRouting({
				method: 'DELETE',
				path: '/admin/courses/{courseId}',
				deleted: true,
			}),
		},
		{
			name: 'Duplicate',
			value: 'duplicate',
			action: 'Duplicate course',
			description: 'Copy a course with its sections and lessons, as a new draft course',
			routing: operationRouting({
				method: 'POST',
				path: '/admin/courses/{courseId}/duplicate',
				rootProperty: 'course',
				simplifyFields: COURSE_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Enroll',
			value: 'enroll',
			action: 'Enroll in course',
			description: 'Enroll the connected user in a published course they may join',
			routing: operationRouting({ method: 'POST', path: '/courses/{courseId}/enroll' }),
		},
		{
			name: 'Get',
			value: 'get',
			action: 'Get course',
			description: 'Retrieve a course with its student count. Needs course admin rights.',
			routing: operationRouting({
				method: 'GET',
				path: '/admin/courses/{courseId}',
				rootProperty: 'course',
				simplifyFields: COURSE_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Get Catalog',
			value: 'getCatalog',
			action: 'Get course catalog',
			description: 'List the published courses the connected user can see, as on the Courses page',
			routing: operationRouting({
				method: 'GET',
				path: '/courses',
				rootProperty: 'courses.data',
				simplifyFields: COURSE_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Get Comments',
			value: 'getComments',
			action: 'Get course comments',
			description: "List the comments on a course's lessons, newest first. Needs course admin rights.",
			routing: operationRouting({
				method: 'GET',
				path: '/admin/courses/{courseId}/comments',
				rootProperty: 'comments.data',
				simplifyFields: COMMENT_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Get Instructor Candidates',
			value: 'getInstructorCandidates',
			action: 'Get course instructor candidates',
			description: 'Search the users who could be made instructors of a course',
			routing: operationRouting({
				method: 'GET',
				path: '/admin/courses/{courseId}/instructors/search',
				rootProperty: 'instructors',
			}),
		},
		{
			name: 'Get Many',
			value: 'getAll',
			action: 'Get many courses',
			description: 'List the courses you manage, newest first',
			routing: operationRouting({
				method: 'GET',
				path: '/admin/courses',
				rootProperty: 'courses.data',
				simplifyFields: COURSE_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Get Meta Settings',
			value: 'getMetaSettings',
			action: 'Get course meta settings',
			description: "Get a course's extra settings that add-ons register, if any",
			routing: operationRouting({
				method: 'GET',
				path: '/admin/courses/{courseId}/meta-settings',
				rootProperty: 'meta_settings',
			}),
		},
		{
			name: 'Get Published',
			value: 'getPublished',
			action: 'Get published courses',
			description:
				'List every published course the connected user may see, each with its sections and their progress',
			routing: operationRouting({
				method: 'GET',
				path: '/courses/all-courses',
				rootProperty: 'courses',
			}),
		},
		{
			name: 'Get Student View',
			value: 'getStudentView',
			action: 'Get course student view',
			description:
				"Retrieve a published course as the connected user sees it, with sections, lessons and their progress",
			routing: operationRouting({ method: 'GET', path: '/courses/{courseId}' }),
		},
		{
			name: 'Get by Slug',
			value: 'getBySlug',
			action: 'Get course by slug',
			description:
				'Retrieve a published course as a student sees it, with its sections and lessons, by the slug in its address',
			routing: operationRouting({ method: 'GET', path: '/courses/{courseSlug}/by-slug' }),
		},
		{
			name: 'Reset My Progress',
			value: 'resetMyProgress',
			action: 'Reset my course progress',
			description: "Clear the connected user's own lesson completions in a course",
			routing: operationRouting({ method: 'DELETE', path: '/courses/{courseId}/progress' }),
		},
		{
			name: 'Update',
			value: 'update',
			action: 'Update course',
			description: "Replace a course's title, description, type, privacy and status",
			routing: operationRouting({
				method: 'PUT',
				path: '/admin/courses/{courseId}',
				rootProperty: 'course',
				simplifyFields: COURSE_SIMPLE_FIELDS,
			}),
		},
		{
			name: 'Update Links',
			value: 'updateLinks',
			action: 'Update course links',
			description: "Replace the custom links shown in a course's sidebar",
			routing: operationRouting({
				method: 'POST',
				path: '/admin/courses/{courseId}/links',
				rootProperty: 'links',
				preSend: [jsonToBody('links', 'links')],
			}),
		},
	],
	default: 'get',
};

const COURSE_TYPE_OPTIONS = [
	{ name: 'Scheduled', value: 'scheduled', description: 'Sections open on set dates' },
	{ name: 'Self-Paced', value: 'self_paced', description: 'Every section is open from the start' },
	{
		name: 'Structured',
		value: 'structured',
		description: 'Sections open a set number of days after enrollment',
	},
];

const COURSE_PRIVACY_OPTIONS = [
	{ name: 'Private', value: 'private', description: 'Listed; only students see the lessons' },
	{ name: 'Public', value: 'public', description: 'Listed; anyone with portal access can enroll' },
	{ name: 'Secret', value: 'secret', description: 'Hidden from everyone but its students' },
];

const COURSE_STATUS_OPTIONS = [
	{ name: 'Archived', value: 'archived' },
	{ name: 'Draft', value: 'draft' },
	{ name: 'Published', value: 'published' },
];

const body = (property: string) => ({ send: { type: 'body' as const, property } });

const descriptionField: INodeProperties = {
	displayName: 'Description',
	name: 'description',
	type: 'string',
	typeOptions: { rows: 3 },
	default: '',
	placeholder: 'e.g. Learn the basics in five short lessons',
	description: 'Shown on the course page. HTML is allowed.',
	routing: body('description'),
};

const slugField: INodeProperties = {
	displayName: 'Slug',
	name: 'slug',
	type: 'string',
	default: '',
	placeholder: 'e.g. getting-started',
	description: 'The address part of the course URL. Defaults to one made from the title.',
	routing: body('slug'),
};

const groupField: INodeProperties = {
	displayName: 'Space Group ID',
	name: 'parentId',
	type: 'number',
	default: 0,
	description: 'The space group the course is listed under in the sidebar',
	routing: body('parent_id'),
};

const idList = "={{ String($value).split(',').map(id => id.trim()).filter(id => id).map(Number) }}";

const COURSE_SETTINGS_KEYS =
	"Keys: emoji, shape_svg, course_layout ('classic' or 'modern'), course_details (Markdown), custom_lock_screen ('yes', 'no' or 'redirect', private courses only), onboard_redirect_url, public_lesson_view (public self-paced courses), and 'yes'/'no' switches disable_comments, hide_members_count, hide_instructor_view, show_instructor_students_count, sequential_lesson_order, show_lessons, show_reviews";

const courseSettingsField: INodeProperties = {
	displayName: 'Settings (JSON)',
	name: 'settings',
	type: 'json',
	default: '{\n  "course_layout": "modern",\n  "sequential_lesson_order": "yes"\n}',
	description: `Course settings as an object. ${COURSE_SETTINGS_KEYS}.`,
	routing: {
		send: {
			type: 'body',
			property: 'settings',
			value: '={{ typeof $value === "string" ? JSON.parse($value || "{}") : $value }}',
		},
	},
};

const coverPhotoField: INodeProperties = {
	displayName: 'Cover Photo URL',
	name: 'coverPhoto',
	type: 'string',
	default: '',
	placeholder: 'e.g. https://example.com/wp-content/uploads/fluent-community/cover.webp',
	description: "The address an image upload returned, such as 'Post > Upload Image'",
	routing: body('cover_photo'),
};

const categoryIdsField: INodeProperties = {
	displayName: 'Category IDs',
	name: 'categoryIds',
	type: 'string',
	default: '',
	placeholder: 'e.g. 3, 7',
	description:
		'Requires FluentCommunity Pro, which manages the categories. Comma-separated category (topic) IDs; sending them replaces the current ones.',
	routing: { send: { type: 'body', property: 'category_ids', value: idList } },
};

const topicSlugFilter: INodeProperties = {
	displayName: 'Category Slug',
	name: 'topicSlug',
	type: 'string',
	default: '',
	placeholder: 'e.g. marketing',
	description: 'Requires FluentCommunity Pro. Only courses in this category.',
	routing: { send: { type: 'query', property: 'topic_slug' } },
};

const LISTING_SORT_OPTIONS = [
	{ name: 'Custom', value: 'custom', description: 'The order an admin set' },
	{ name: 'Newest', value: 'latest', description: 'Newest first' },
	{ name: 'Oldest', value: 'oldest' },
	{ name: 'Title', value: 'alphabetical', description: 'A to Z' },
];

export const courseFields: INodeProperties[] = [
	{
		...courseLocator,
		displayOptions: {
			show: show([
				'delete',
				'duplicate',
				'enroll',
				'get',
				'getComments',
				'getInstructorCandidates',
				'getMetaSettings',
				'getStudentView',
				'resetMyProgress',
				'update',
				'updateLinks',
			]),
		},
	},
	{
		displayName: 'Course Slug',
		name: 'courseSlug',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. getting-started',
		description: "The slug in the course's address",
		displayOptions: { show: show(['getBySlug']) },
	},
	...versionedCollection(
		show(['getInstructorCandidates']),
		{ displayName: 'Filters', name: 'filters', placeholder: 'Add Filter' },
		[
			{
				displayName: 'Search',
				name: 'search',
				type: 'string',
				default: '',
				placeholder: 'e.g. nathan',
				description: 'Matches the name or email',
				displayOptions: { show: show(['getInstructorCandidates']) },
				routing: { send: { type: 'query', property: 'search' } },
			},
		],
	),
	{
		displayName: 'Links (JSON)',
		name: 'links',
		type: 'json',
		default: '[\n  {\n    "title": "Workbook",\n    "permalink": "https://example.com/workbook",\n    "enabled": "yes",\n    "new_tab": "yes"\n  }\n]',
		required: true,
		description:
			"The full list of links. Each has a title and permalink, and optionally enabled and new_tab ('yes' or 'no'). Links left out are removed.",
		displayOptions: { show: show(['updateLinks']) },
	},
	{
		displayName: 'Filters',
		name: 'catalogFilters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: show(['getCatalog']) },
		options: [
			{
				displayName: 'Enrolled Only',
				name: 'type',
				type: 'boolean',
				default: true,
				description: 'Whether to list only courses the connected user is enrolled in',
				routing: { send: { type: 'query', property: 'type', value: '={{ $value ? "enrolled" : undefined }}' } },
			},
			{
				displayName: 'Search',
				name: 'search',
				type: 'string',
				default: '',
				placeholder: 'e.g. onboarding',
				description: 'Matches the course title',
				routing: { send: { type: 'query', property: 'search' } },
			},
			topicSlugFilter,
		],
	},
	{
		displayName: 'Sort',
		name: 'sort',
		type: 'collection',
		placeholder: 'Add Sort',
		default: {},
		displayOptions: { show: show(['getCatalog']) },
		options: [
			{
				displayName: 'Sort By',
				name: 'sortBy',
				description: "How to order the courses. A site can lock the order in its settings; this is then ignored.",
				type: 'options',
				options: LISTING_SORT_OPTIONS,
				default: 'alphabetical',
				routing: { send: { type: 'query', property: 'sort_by' } },
			},
		],
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show: show(['getBySlug', 'getStudentView']) },
		options: [
			{
				displayName: 'Lesson Slug',
				name: 'intendedLessonSlug',
				type: 'string',
				default: '',
				placeholder: 'e.g. welcome',
				description:
					"Also return this lesson's content, and keep it in the list even when it is locked so its lock message shows",
				routing: { send: { type: 'query', property: 'intended_lesson_slug' } },
			},
		],
	},
	...getManyFields(show(['getCatalog', 'getComments'])),
	...getManyFields(show(['getInstructorCandidates', 'getPublished']), { paginated: false }),
	{
		displayName: 'Title',
		name: 'title',
		description: 'The course\'s name',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. Getting Started',
		displayOptions: { show: show(['create', 'update']) },
		routing: body('title'),
	},
	{
		...descriptionField,
		required: true,
		displayOptions: { show: show(['create', 'update']) },
	},
	{
		displayName: 'Course Type',
		name: 'courseType',
		description: 'How the course\'s sections open to students',
		type: 'options',
		options: COURSE_TYPE_OPTIONS,
		default: 'self_paced',
		required: true,
		displayOptions: { show: show(['create', 'update']) },
		routing: body('course_type'),
	},
	{
		displayName: 'Privacy',
		name: 'privacy',
		description: 'Who can find and join the course',
		type: 'options',
		options: COURSE_PRIVACY_OPTIONS,
		default: 'public',
		required: true,
		displayOptions: { show: show(['create', 'update']) },
		routing: body('privacy'),
	},
	{
		displayName: 'Status',
		name: 'status',
		description: 'Whether the course is published, a draft or archived',
		type: 'options',
		options: COURSE_STATUS_OPTIONS,
		default: 'published',
		required: true,
		displayOptions: { show: show(['update']) },
		routing: body('status'),
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: show(['create']) },
		options: [
			categoryIdsField,
			coverPhotoField,
			courseSettingsField,
			slugField,
			groupField,
			{
				displayName: 'Status',
				name: 'status',
				description: 'Whether the course is published or still a draft',
				type: 'options',
				options: COURSE_STATUS_OPTIONS,
				default: 'draft',
				routing: body('status'),
			},
		],
	},
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: show(['update']) },
		options: [
			categoryIdsField,
			{ ...coverPhotoField, description: "The address an image upload returned, such as 'Post > Upload Image'. Empty removes the cover photo." },
			{
				displayName: 'Owner User ID',
				name: 'createdBy',
				type: 'number',
				default: 0,
				placeholder: 'e.g. 42',
				description: 'Hand the course to another WordPress user. Needs a site admin.',
				routing: body('created_by'),
			},
			{
				...courseSettingsField,
				description: `Course settings to change, as an object; settings left out keep their value. ${COURSE_SETTINGS_KEYS}, show_paywalls, show_welcome_banner.`,
			},
			slugField,
			groupField,
		],
	},
	...getManyFields(show(['getAll'])),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: show(['getAll']) },
		options: [
			{
				displayName: 'Search',
				name: 'search',
				type: 'string',
				default: '',
				placeholder: 'e.g. onboarding',
				description: 'Matches the course title, its categories, and its lessons',
				routing: { send: { type: 'query', property: 'search' } },
			},
			{
				displayName: 'Status',
				name: 'status',
				description: 'Whether the course is published or still a draft',
				type: 'options',
				options: [
					{ name: 'Draft', value: 'draft' },
					{ name: 'Published', value: 'published' },
				],
				default: 'published',
				routing: { send: { type: 'query', property: 'status' } },
			},
			topicSlugFilter,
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
				displayName: 'Sort By',
				name: 'sortBy',
				description: 'The field to sort courses by',
				type: 'options',
				options: [
					{ name: 'Newest', value: 'latest', description: 'Newest first' },
					{ name: 'Title', value: 'alphabetical', description: 'A to Z' },
				],
				default: 'latest',
				routing: { send: { type: 'query', property: 'sort_by' } },
			},
		],
	},
	...outputFields(
		show(['create', 'duplicate', 'get', 'getAll', 'getCatalog', 'update']),
		'id',
		COURSE_ALL_FIELDS,
	),
];
