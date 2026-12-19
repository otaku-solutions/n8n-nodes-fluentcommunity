import type { INodeProperties } from 'n8n-workflow';
import { operationRouting, versionedCollection } from '../../shared/routing';
import { binaryPropertyField, binaryToMultipart } from '../../shared/upload';

const show = (operation: string[]) => ({ resource: ['media'], operation });

const body = (property: string) => ({ send: { type: 'body' as const, property } });

export const mediaOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['media'] } },
	options: [
		{
			name: 'Get Player',
			value: 'getPlayer',
			action: 'Get media player',
			description:
				'Get the FluentPlayer HTML for an uploaded video or audio the connected user can see. Empty without FluentPlayer.',
			routing: operationRouting({ method: 'GET', path: '/fluent-player/video-content/{mediaId}' }),
		},
		{
			name: 'Render Player',
			value: 'renderPlayer',
			action: 'Render media player',
			description:
				'Get the FluentPlayer HTML for a video, including an external one by its URL. Empty without FluentPlayer.',
			routing: operationRouting({ method: 'POST', path: '/fluent-player/video-content/{mediaId}' }),
		},
		{
			name: 'Update Audio',
			value: 'updateAudio',
			action: 'Update audio media',
			description:
				"Change an uploaded audio's title and poster image. A poster left empty is removed. Needs FluentPlayer.",
			routing: operationRouting({
				method: 'POST',
				path: '/fluent-player/audio-media/{mediaId}',
				rootProperty: 'media',
			}),
		},
		{
			name: 'Upload',
			value: 'upload',
			action: 'Upload media',
			description:
				'Upload a video or audio file for posts, played with FluentPlayer. Needs FluentPlayer with uploads switched on.',
			routing: operationRouting({
				method: 'POST',
				path: '/fluent-player/video-upload',
				rootProperty: 'media',
				preSend: [binaryToMultipart('file')],
			}),
		},
	],
	default: 'upload',
};

const playerOptions: INodeProperties[] = [
	{
		displayName: 'FluentPlayer Media ID',
		name: 'playerMediaId',
		type: 'number',
		default: 0,
		placeholder: 'e.g. 12',
		description:
			'Play this FluentPlayer library item instead. Needs FluentCommunity 2.18 or later.',
		routing: body('player_media_id'),
	},
	{
		displayName: 'Image URL',
		name: 'image',
		type: 'string',
		default: '',
		placeholder: 'e.g. https://example.com/thumb.jpg',
		description: "An external video's thumbnail",
		routing: body('image'),
	},
	{
		displayName: 'Player Instance Key',
		name: 'playerInstanceKey',
		type: 'string',
		default: '',
		placeholder: 'e.g. feed_42',
		description: 'A key that keeps several players on one page apart',
		routing: body('player_instance_key'),
	},
	{
		displayName: 'Provider',
		name: 'provider',
		type: 'string',
		default: '',
		placeholder: 'e.g. youtube',
		description: "An external video's provider",
		routing: body('provider'),
	},
	{
		displayName: 'Share URL',
		name: 'shareUrl',
		type: 'string',
		default: '',
		placeholder: 'e.g. https://example.com/portal/post/welcome',
		description: "The link the player's share button copies",
		routing: body('share_url'),
	},
	{
		displayName: 'Title',
		name: 'title',
		type: 'string',
		default: '',
		placeholder: 'e.g. Product tour',
		description: "An external video's title",
		routing: body('title'),
	},
	{
		displayName: 'Type',
		name: 'type',
		type: 'string',
		default: '',
		placeholder: 'e.g. video',
		description: "An external video's type",
		routing: body('type'),
	},
	{
		displayName: 'Video URL',
		name: 'url',
		type: 'string',
		default: '',
		placeholder: 'e.g. https://www.youtube.com/watch?v=abc123',
		description: 'The external video to play, when the media ID is not an upload',
		routing: body('url'),
	},
];

export const mediaFields: INodeProperties[] = [
	{
		displayName: 'Media ID',
		name: 'mediaId',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. 31',
		description: "The media's ID, from Upload. For an external video, any number.",
		displayOptions: { show: show(['getPlayer', 'renderPlayer', 'updateAudio']) },
	},
	{ ...binaryPropertyField, displayOptions: { show: show(['upload']) } },
	{
		displayName: 'Kind',
		name: 'mediaKind',
		type: 'options',
		options: [
			{
				name: 'Audio',
				value: 'audio',
				description: 'Needs audio uploads switched on in FluentPlayer settings',
			},
			{ name: 'Video', value: 'video' },
		],
		default: 'video',
		description: 'Whether the file is a video or an audio',
		displayOptions: { show: show(['upload']) },
		routing: body('media_kind'),
	},
	...versionedCollection(
		show(['updateAudio']),
		{ displayName: 'Additional Fields', name: 'additionalFields', placeholder: 'Add Field' },
		[
			{
				displayName: 'Title',
				name: 'title',
				type: 'string',
				default: '',
				placeholder: 'e.g. Episode 12',
				description: "The audio's display title. Empty keeps the current one.",
				displayOptions: { show: show(['updateAudio']) },
				routing: body('title'),
			},
			{
				displayName: 'Poster URL',
				name: 'posterSrc',
				type: 'string',
				default: '',
				placeholder: 'e.g. https://example.com/poster.jpg',
				description: "The audio's poster image URL",
				displayOptions: { show: show(['updateAudio']) },
				routing: body('posterSrc'),
			},
		],
	),
	{
		displayName: 'Options',
		name: 'playerOptions',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show: show(['renderPlayer']) },
		options: playerOptions,
	},
	{
		displayName: 'Options',
		name: 'playerOptions',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show: show(['getPlayer']) },
		options: playerOptions.map((option) => ({
			...option,
			routing: { send: { type: 'query' as const, property: option.routing!.send!.property } },
		})),
	},
];
