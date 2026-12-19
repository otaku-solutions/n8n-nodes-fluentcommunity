import type { INodeProperties } from 'n8n-workflow';
import { describe, expect, it } from 'vitest';
import { commentFields } from '../nodes/Fluentcommunity/resources/comment';
import { courseFields } from '../nodes/Fluentcommunity/resources/course';
import { courseSectionFields } from '../nodes/Fluentcommunity/resources/courseSection';
import { mediaFields } from '../nodes/Fluentcommunity/resources/media';
import { memberFields, memberOperations } from '../nodes/Fluentcommunity/resources/member';
import { markdownFeed, postFields } from '../nodes/Fluentcommunity/resources/post';
import { spaceFields } from '../nodes/Fluentcommunity/resources/space';
import { previewMethod } from '../nodes/Fluentcommunity/resources/setting';
import { spaceGroupFields } from '../nodes/Fluentcommunity/resources/spaceGroup';
import { context } from './helpers';

/** Every routed request key under the fields shown for one operation. */
function sentKeys(fields: INodeProperties[], resource: string, operation: string): string[] {
	const keys: string[] = [];
	const walk = (props: INodeProperties[]) => {
		for (const p of props) {
			const send = p.routing?.send;
			if (send?.property) keys.push(`${send.type}:${send.property}`);
			if (p.options && p.type === 'collection') walk(p.options as INodeProperties[]);
		}
	};
	walk(
		fields.filter((f) => {
			const show = f.displayOptions?.show ?? {};
			const ops = show.operation as string[] | undefined;
			const res = show.resource as string[] | undefined;
			return (!res || res.includes(resource)) && (!ops || ops.includes(operation));
		}),
	);
	return keys;
}

describe('documented post fields', () => {
	it.each([
		['create', ['body:send_announcement_email', 'body:survey.options', 'body:survey.type', 'body:survey.end_date']],
		[
			'update',
			[
				'body:new_space_id',
				'body:move_to_profile',
				'body:status',
				'body:send_announcement_email',
				'body:survey.options',
				'body:survey.type',
				'body:survey.end_date',
			],
		],
		['getAll', ['query:search_in', 'query:status']],
		['getBookmarks', ['query:search', 'query:topic_slug', 'query:type', 'query:order_by_type']],
		['get', ['query:context']],
		['getBySlug', ['query:context']],
		['renderMarkdown', ['body:with', 'body:feed.space_id']],
		['uploadImage', ['body:context', 'body:disable_convert', 'body:max_width', 'body:resize']],
	])('post %s sends %j', (operation, expected) => {
		expect(sentKeys(postFields, 'post', operation)).toEqual(expect.arrayContaining(expected));
	});

	it('adds an empty feed when media data is asked for without a space', async () => {
		const { ctx } = context({});
		const withMeta = await markdownFeed.call(ctx, { url: '', body: { text: 'x', with: ['meta'] } });
		const plain = await markdownFeed.call(ctx, { url: '', body: { text: 'x' } });
		const spaced = await markdownFeed.call(ctx, { url: '', body: { with: ['meta'], feed: { space_id: 1 } } });
		expect(withMeta.body).toEqual({ text: 'x', with: ['meta'], feed: {} });
		expect(plain.body).toEqual({ text: 'x' });
		expect(spaced.body).toEqual({ with: ['meta'], feed: { space_id: 1 } });
	});
});

describe('documented fields on other resources', () => {
	it.each([
		[courseFields, 'course', 'create', ['body:settings', 'body:cover_photo', 'body:category_ids']],
		[courseFields, 'course', 'update', ['body:settings', 'body:cover_photo', 'body:category_ids', 'body:created_by']],
		[courseFields, 'course', 'getAll', ['query:topic_slug']],
		[courseFields, 'course', 'getCatalog', ['query:topic_slug', 'query:sort_by']],
		[courseFields, 'course', 'getBySlug', ['query:intended_lesson_slug']],
		[courseFields, 'course', 'getStudentView', ['query:intended_lesson_slug']],
		[courseSectionFields, 'courseSection', 'getAll', ['query:conditions']],
		[mediaFields, 'media', 'getPlayer', ['query:url', 'query:player_media_id', 'query:share_url']],
		[mediaFields, 'media', 'renderPlayer', ['body:url', 'body:player_media_id']],
		[memberFields, 'member', 'updateProfile', ['body:data.is_verified', 'body:data.status', 'body:data.badge_slugs']],
		[memberFields, 'member', 'updateNotificationPreferences', ['body:announcement_allowed']],
		[memberFields, 'member', 'getSpaces', ['query:sort_by']],
		[memberFields, 'member', 'getCourses', ['query:sort_by']],
		[memberFields, 'member', 'searchMentions', ['query:mention', 'query:space_id', 'query:space']],
		[spaceFields, 'space', 'create', ['body:space.settings', 'body:space.topic_ids']],
		[spaceFields, 'space', 'update', ['body:data.settings', 'body:data.topic_ids']],
		[spaceFields, 'space', 'updateById', ['body:data.settings']],
		[spaceFields, 'space', 'discover', ['query:sort_by']],
		[spaceFields, 'space', 'getPaywalls', ['query:paywall_ids']],
		[spaceGroupFields, 'spaceGroup', 'getAll', ['query:options_only']],
		[commentFields, 'comment', 'get', ['query:context']],
	] as Array<[INodeProperties[], string, string, string[]]>)('%#: %s %s sends the documented fields', (fields, resource, operation, expected) => {
		expect(sentKeys(fields, resource, operation)).toEqual(expect.arrayContaining(expected));
	});

	it('searches mentions on the members route', () => {
		const op = (memberOperations.options as Array<{ value: string; routing?: { request?: { url?: string } } }>).find(
			(o) => o.value === 'searchMentions',
		);
		expect(op?.routing?.request?.url).toBe('/members');
	});
});

describe('email template preview', () => {
	it('uses GET with the role in the query when there is no design, POST otherwise', async () => {
		const { ctx } = context({});
		const plain = await previewMethod.call(ctx, { url: '/x', method: 'POST', body: { role: 'post_author' } });
		const design = await previewMethod.call(ctx, { url: '/x', method: 'POST', body: { design: { email_corners: 'round' } } });
		expect(plain.method).toBe('GET');
		expect(plain.body).toBeUndefined();
		expect(plain.qs).toEqual({ role: 'post_author' });
		expect(design.method).toBe('POST');
		expect(design.body).toEqual({ design: { email_corners: 'round' } });
	});
});
