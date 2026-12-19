# Changelog

## 0.5.0 (2026-12-19)

A field-by-field check against the FluentCommunity API docs found documented fields the node did not send. They are all added, as optional fields, so existing workflows run unchanged.

- Post › Update: Move to Space, Move to Author Profile, Status, Send Announcement Email, Poll Options, Poll Type and Poll End Date. Post › Create: Send Announcement Email.
- Post › Get Many: Search In and Status filters. Get Bookmarks: filters and Sort. Get and Get by Slug: For Editing. Render Markdown: Include Media Data and Space. Upload Image: Convert to WebP, Max Width, Resize and Context.
- Course: Settings, Cover Photo URL, Category IDs (Pro) and Owner User ID; Category Slug filter; Sort on Get Catalog; Lesson Slug on Get by Slug and Get Student View. Course Section › Get Many: Published Only.
- Member: new Search for Mention operation; Update Profile gets Status, Verified and Badge Slugs; notification preferences get Announcement Space IDs and Space Push Settings; Sort on Get Spaces and Get Courses.
- Space: Settings and Topic IDs (Pro) on create and update; Sort on Discover; Paywall IDs on Get Paywalls. Space Group › Get Many: IDs and Titles Only. Comment › Get: For Editing. Media: FluentPlayer Media ID, and Get Player options.
- Setting: Get Email Templates, Preview Email Template and Send Test Email (FluentCommunity 2.18 or later).
- Codex files now give node version 1.1, matching the node's default version.
- The repository moved to github.com/otaku-solutions; package links point there.

## 0.4.0 (2026-12-08)

Changes from n8n's review for verified community nodes. The FluentCommunity node and the trigger are now version 1.1; existing workflows stay on version 1 and run unchanged.

- Community › Search returns one item per match (type in `result_type`) and has Return All and Limit instead of Page and Per Type.
- Insight › Get Card has Return All and Limit for the rows of table cards instead of Page and Per Page. Export Card always exported every row; its Page and Per Page are gone. Compare adds Same Period Last Year.
- Optional parameters moved into Options, Filters, Additional Fields or Update Fields across Community, Course, Course Lesson, Course Student, Insight, Media, Member, Migration, Notification, Post, Setting, Space, Space Group and Space Member.
- FluentCommunity Trigger: the New Post space filter is under Options. The note about what the trigger can see moved to the README and the credential.

## 0.3.0 (2026-12-06)

The node now covers the whole free FluentCommunity REST API: 194 operations for 191 of its 197 free routes. The other six need Pro in practice (invitations, cloud storage settings).

- Post: polls (create, vote, voters), images (upload, attach by URL), bookmarks, get by slug, get many by ID, changes and live updates, link previews, Markdown preview, pin and comment settings, and Add or Remove Reaction.
- Comment: Update Settings (pin).
- Space: join, leave, discover, joined spaces, by-ID get/update/delete, menus, links, lock screen, meta settings, email preferences, mark as seen, spaces with courses, and FluentCart paywalls (list, add, remove, search and create products). Space Group: reorder groups and spaces. Space Member: Get Non-Members.
- Member: profile, images, password, notification preferences, moderation (badges, flags, verification, notes), comments, courses, spaces, memberships, content summary, purge content, deactivate, resend email confirmation.
- Notification: Get Unread, Mark Post Notifications as Read, Mark Thread as Read. New Activity resource and Community resource (search, app variables, menus, feed links, welcome banner).
- Course: catalog, published list, by slug, student view, enroll, reset own progress, duplicate, comments, instructor candidates, meta settings, links. Course Section: copy, reorder, replace, reorder lessons. Course Lesson: complete, duplicate, by slug, video watched, move, replace. Course Student: Schedule, Get Non-Students.
- New Setting resource: every free admin and settings screen (general, email, push, welcome banner, onboarding, features, menu, order, customization, privacy, colors, CRM tagging, getting started, FluentPlayer, FluentEvent, MCP, add-ons, site icon, portal slug).
- New Insight resource: pages, cards and CSV export. New Media resource (FluentPlayer) and Migration resource (BuddyPress, LearnDash).

## 0.2.0 (2026-12-05)

- Space Group resource: Create, Delete, Get Many, Update, and Move Space (list a space or course under another group).
- Reactions: Post and Comment get Add Reaction, Remove Reaction and Get Reactions. Posts can also be bookmarked.
- Notification resource: Get Many (read or unread, mentions or following), Mark as Read, Mark All as Read.
- Course Section and Course Lesson resources: Create, Delete, Get, Get Many, Update. Updates change only the fields you set.
- Course Student: Reset Progress.

## 0.1.2 (2026-12-05)

- Node and credential icons now use the official FluentCommunity logo.

## 0.1.1 (2026-12-05)

- Releases publish through npm Trusted Publishing and staged publishing: each version waits for maintainer approval on npmjs.com. No code changes.

## 0.1.0 (2026-12-05)

- Follow the documented update routes, with no extra reads: Update Post requires the text (a title or topics left out are cleared), Update Course requires its five documented fields, Update Space returns the API's reply, and Update Member takes the WordPress user ID.
- AI agent ready: an `Output` option (Simplified, Raw, Selected Fields) replaces `Simplify`, and every record picker and field has a description an agent can use.
- FluentCommunity node: Space, Space Member, Member, Post, Comment, Course and Course Student resources.
- FluentCommunity Trigger: polling for new members, new posts and new space members.
- FluentCommunity API credential: application password, plain-permalink sites, method override.
