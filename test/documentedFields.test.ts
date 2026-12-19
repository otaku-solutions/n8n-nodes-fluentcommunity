import type { INodeProperties } from 'n8n-workflow';
import { describe, expect, it } from 'vitest';
import { markdownFeed, postFields } from '../nodes/Fluentcommunity/resources/post';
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
