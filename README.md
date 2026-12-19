<div align="center">

# 🏘️ n8n-nodes-fluentcommunity

### Run your WordPress community from n8n workflows.

**An n8n community node for [FluentCommunity](https://fluentcommunity.co/), the self-hosted community, forum and course plugin for WordPress.** Create spaces, publish posts, reply to comments, approve members and enroll students. Start workflows when someone joins or posts. Everything runs against the FluentCommunity REST API on your own site, with your own WordPress login.

[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](#-license)
[![Status: pre-release](https://img.shields.io/badge/status-pre--release-orange)](#-roadmap)
[![n8n community node](https://img.shields.io/badge/n8n-community%20node-EA4B71?logo=n8n&logoColor=white)](https://docs.n8n.io/integrations/community-nodes/)
[![FluentCommunity 2.16](https://img.shields.io/badge/FluentCommunity-2.16-6E56CF)](https://fluentcommunity.co/)
[![n8n 2.46.1+](https://img.shields.io/badge/n8n-2.46.1%2B-EA4B71)](#-compatibility)
[![Works as an AI agent tool](https://img.shields.io/badge/AI%20agent-tool%20ready-111)](#-operations)

</div>

---

[Installation](#-installation) ·
[Operations](#-operations) ·
[Credentials](#-credentials) ·
[Compatibility](#-compatibility) ·
[Usage](#-usage) ·
[Resources](#-resources) ·
[Version history](#-version-history)

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/sustainable-use-license/) workflow automation platform.

---

## ⚡ What it does

Two nodes and one credential:

- **FluentCommunity** covers the whole free FluentCommunity REST API: spaces and space groups, members and profiles, posts, polls, comments and reactions, notifications and activity, courses with their sections, lessons and students, community settings, Insights reports, FluentCart paywalls, FluentPlayer media and BuddyPress or LearnDash migrations. It does what the WordPress user behind the credential can do in the community.
- **FluentCommunity Trigger** watches for new members, new posts and new space members, and starts your workflow once for each one.

Typical workflows:

> _"When someone joins, post a welcome in the Introductions space and enroll them in the starter course."_ · _"Approve pending members whose email is on our customer list."_ · _"Copy every new post in Announcements to Slack."_ · _"Give an AI agent the tools to answer questions from the forum."_

The FluentCommunity node can also be used as a tool by n8n AI agents.

---

## 💬 What a workflow looks like

A new member joins, and the workflow welcomes them and enrolls them in a course.

<details>
<summary><b>"Welcome new members and enroll them in the starter course"</b>, click to expand</summary>

```
┌───────────────────────────┐    ┌────────────────────────────┐    ┌───────────────────────────┐
│ FluentCommunity Trigger   │    │ FluentCommunity            │    │ FluentCommunity           │
│ Event: New Member         │───▶│ Post › Create              │───▶│ Course Student › Add      │
│ Poll every 5 minutes      │    │ Space: introductions       │    │ Course: Getting Started   │
└───────────────────────────┘    └────────────────────────────┘    └───────────────────────────┘
```

**Trigger output** (one item per new member, simplified):

```json
{
  "user_id": 42,
  "username": "cora",
  "display_name": "Cora Ellis",
  "status": "active",
  "is_verified": 1,
  "total_points": 0,
  "created_at": "2026-12-04 03:12:09",
  "permalink": "https://example.com/portal/u/cora/"
}
```

**Post › Create**, with the message set to an expression:

```
Welcome @{{ $json.username }}! Tell us what you're building. 👋
```

**Post › Create output** (simplified):

```json
{
  "id": 318,
  "title": "",
  "message_rendered": "<p>Welcome @cora! Tell us what you're building. 👋</p>",
  "space_id": 3,
  "user_id": 1,
  "status": "published",
  "comments_count": 0,
  "reactions_count": 0,
  "created_at": "2026-12-04 03:15:02",
  "permalink": "https://example.com/portal/space/introductions/post/welcome-cora"
}
```

**Course Student › Add** takes the user ID from the trigger, `{{ $('FluentCommunity Trigger').item.json.user_id }}`, and enrolls the new member.

</details>

> Illustrative. The IDs, slugs and fields depend on your site. Set **Output** to **Raw** to get the full FluentCommunity record.

---

## 🎯 Why this node?

- **🧩 Covers the free plugin, end to end.** 198 operations cover 195 of the free plugin's 201 REST routes, with every documented field. The other six (invitations and cloud storage settings) only work with FluentCommunity Pro. Post topics and unlisting posts need Pro too, and the node says so on the field.
- **🔎 Pick, don't paste IDs.** Spaces, space groups, members, posts, comments, courses, sections and lessons come from searchable lists. You can also enter a slug, username, ID or the page address you copied from the portal.
- **📐 Follows the API as documented.** Each operation sends exactly what FluentCommunity's REST API documents. There are no hidden extra requests, and nothing is worked around. Where the API replaces a whole record on update, the node says so on the field.
- **⏱️ A trigger that doesn't replay history.** The first check after you activate a workflow only records where to start. Old members and posts never fire it, even when several were created in the same second.
- **🔐 Your WordPress login, nothing else.** It uses a WordPress application password. No plugin to install on the site and no third-party service in between.
- **🛡️ Works on awkward hosts.** Plain-permalink sites and hosts that block PUT, PATCH or DELETE are both handled by credential settings.
- **🤖 Agent ready.** The action node can be handed to an n8n AI agent as a tool.

---

## 🧠 How it works

```
          n8n workflow
               │
   ┌───────────┴────────────┐
   ▼                        ▼
┌──────────────────┐   ┌──────────────────────────┐
│ FluentCommunity  │   │ FluentCommunity Trigger  │  polls on your schedule,
│ (action node)    │   │ (polling)                │  remembers the newest record
└────────┬─────────┘   └────────────┬─────────────┘
         │  Basic auth: WordPress username + application password
         ▼                          ▼
┌───────────────────────────────────────────────────┐
│ https://your-site/wp-json/fluent-community/v2/... │  or /?rest_route=... on
│ FluentCommunity REST API on your WordPress site   │  plain-permalink sites
└───────────────────────────────────────────────────┘
```

The action node is declarative: each operation maps to one FluentCommunity route, with small hooks where the API needs help. Those hooks send a space as its slug, unwrap list responses and trim the output to what you asked for. The trigger asks for the newest records on each poll and keeps a cursor of the last creation time and IDs it saw, so it emits each record once.

---

## 📦 Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community nodes documentation. The package name is `n8n-nodes-fluentcommunity`.

---

## 🧰 Operations

### FluentCommunity node

| Resource | Operations |
|---|---|
| Activity | Get Many |
| Comment | Add Reaction, Create, Delete, Get, Get Many, Get Reactions, Remove Reaction, Update, Update Settings |
| Community | Get App Variables, Get Feed Links, Get Menu Items, Get Sidebar Menu HTML, Get Welcome Banner, Search, Update Feed Links |
| Course | Create, Delete, Duplicate, Enroll, Get, Get Catalog, Get Comments, Get Instructor Candidates, Get Many, Get Meta Settings, Get Published, Get Student View, Get by Slug, Reset My Progress, Update, Update Links |
| Course Lesson | Complete, Create, Delete, Duplicate, Get, Get Many, Get by Slug, Mark Video Watched, Move, Replace, Update |
| Course Section | Copy to Course, Create, Delete, Get, Get Many, Reorder, Reorder Lessons, Replace, Update |
| Course Student | Add, Get Many, Get Non-Students, Remove, Reset Progress, Schedule |
| Insight | Export Card, Get Card, Get Page, Get Pages |
| Media | Get Player, Render Player, Update Audio, Upload |
| Member | Change Password, Deactivate, Get, Get Comments, Get Content Summary, Get Courses, Get Many, Get Memberships, Get Notification Preferences, Get Spaces, Purge Content, Resend Email Confirmation, Save Moderation Note, Search for Mention, Update, Update Images, Update Moderation, Update Notification Preferences, Update Profile |
| Migration | Get BuddyPress Config, Get BuddyPress Status, Get LearnDash Courses, Get Many, Migrate LearnDash Course, Migrate LearnDash Students, Start BuddyPress Migration |
| Notification | Get Many, Get Unread, Mark All as Read, Mark Post Notifications as Read, Mark Thread as Read, Mark as Read |
| Post | Add Reaction, Add or Remove Reaction, Create, Delete, Get, Get Bookmarks, Get Changes, Get Link Preview, Get Live Updates, Get Many, Get Many by ID, Get Poll Voters, Get Reactions, Get by Slug, Remove Link Preview, Remove Reaction, Render Markdown, Update, Update Settings, Upload Image, Vote in Poll |
| Setting | Change Portal Slug, Enable MCP Hub, Get Auth, Get CRM Tagging, Get Colors, Get Customization, Get Email, Get Features, Get FluentEvent, Get FluentPlayer, Get Email Templates, Get General, Get Getting Started, Get MCP, Get Menu, Get Onboarding, Get Order, Get Privacy, Get Profile Link Providers, Get Push Notifications, Get Welcome Banner, Install Add-On, Install MCP Adapter, Preview Email Template, Remove Site Icon, Send Test Email, Update Customization, Update Email, Update Features, Update FluentEvent, Update FluentPlayer, Update General, Update Getting Started, Update MCP, Update Menu, Update Onboarding, Update Order, Update Privacy, Update Profile Link Providers, Update Push Notifications, Update Welcome Banner, Upload Site Icon |
| Space | Add Paywall, Create, Create Paywall Product, Delete, Delete by ID, Discover, Get, Get Email Preferences, Get Joined, Get Lock Screen, Get Many, Get Many With Courses, Get Menu, Get Meta Settings, Get Paywalls, Join, Leave, Mark as Seen, Remove Paywall, Search Paywall Products, Update, Update Email Preferences, Update Links, Update Menu, Update by ID |
| Space Group | Create, Delete, Get Many, Move Space, Reorder, Reorder Spaces, Update |
| Space Member | Add, Get Many, Get Non-Members, Remove |

Some operations need another plugin and say so in their description: paywalls need FluentCart, media needs FluentPlayer, and migrations need BuddyPress, BuddyBoss or LearnDash to be active. Settings and Insights need a community admin.

Spaces, space groups, members, posts, comments, courses, sections and lessons can be picked from a searchable list or entered by slug, username or ID. Spaces and members can also be entered by their page address. Get, Get Many, Create and Update return a simplified record (10 or fewer fields) by default. Set **Output** to **Raw** for the full record, or to **Selected Fields** to choose exactly which fields come back. The ID is always included.

The node can be used as a tool by n8n AI agents. Every field has a description the agent can read, and **Selected Fields** keeps the agent's context small.

### FluentCommunity Trigger (polling)

- New Member
- New Post (in the whole community or one space)
- New Space Member

The trigger checks FluentCommunity on the schedule you set and starts the workflow once for each new record. The first check after you activate the workflow only records where to start, so older records don't start it.

The trigger sees what the credential's user can see. Connect a community admin to get every post and member.

Fields marked FluentCommunity Pro (post topics) need the Pro add-on on your site; everything else works on the free plugin.

---

## 🔐 Credentials

You need a WordPress user with an active community profile, and an application password for that user. The node can do what that user can do in the community: use a community admin to manage spaces and members and to see every post, and a course admin for courses.

1. In WordPress, go to **Users > Profile > Application Passwords**, enter a name such as `n8n` and click **Add New Application Password**. Copy the password. WordPress offers application passwords only on sites served over HTTPS.
2. In n8n, create a **FluentCommunity API** credential:
   - **WordPress URL**: your site address, such as `https://example.com`. A pasted `/wp-json/...` or `/wp-admin/...` address is fine; it's trimmed.
   - **Username**: the WordPress login name (not the email).
   - **Application Password**: the password from step 1.
3. Click **Test**. n8n calls FluentCommunity's `feeds/bookmarks` endpoint, which only answers a signed-in user, so a test that passes means the login reached the site.

Advanced settings, for sites that need them:

- **URL Style**: choose **Plain Permalinks** if the site uses plain permalinks (`?p=123`). Requests then go to `/?rest_route=/fluent-community/v2/...`.
- **Send PUT, PATCH and DELETE as POST**: turn on if the host or a firewall blocks those methods. Requests are sent as POST with an `X-HTTP-Method-Override` header.

If the test fails with a 401 on Apache, the server may be dropping the `Authorization` header. Add this to `.htaccess`:

```
SetEnvIf Authorization "(.*)" HTTP_AUTHORIZATION=$1
```

---

## ✅ Compatibility

- n8n 2.46.1 or later.
- Built against the FluentCommunity 2.16 to 2.19 REST API (email templates need 2.18 or later) (`fluent-community/v2`). Post topics need FluentCommunity Pro.
- Tested with n8n-workflow 3.4.1.

---

## 📖 Usage

- **Posts** are written in Markdown. Mention a member with `@username`. A post goes into the space you choose, as the credential's user. FluentCommunity refuses the same text in the same space twice within a week.
- **Update Post** replaces the post, as FluentCommunity's API does: the text is required, and a title or topics left out are cleared. **Update Course** likewise needs the title, description, course type, privacy and status every time.
- **Comments** always start from a post: choose the post, then the comment. Get Many returns every comment and reply on the post, oldest first.
- **Members and users.** The Member picker finds community profiles by username. Adding someone to a space or course uses the User picker, which takes a WordPress user ID, so you can add users who have no community profile yet.
- **Update Space** returns FluentCommunity's reply: a message and the space's address, which shows the new slug if you changed it. Use **Get** to read the saved space.
- **Update Member** takes the WordPress user ID, as the API does. A member's `user_id` field holds it.
- **Search** returns one item per match, with its type (`posts`, `comments`, `people`, `spaces`, `courses`, `lessons`) in `result_type`. FluentCommunity gives at most 200 matches per type.
- **Insight › Get Card** returns the card once. On table cards, **Return All** and **Limit** set how many rows come back in `data.rows`. **Export Card** always exports every row.
- The node and trigger see what the credential's user can see. Posts in spaces the user hasn't joined, and posts by blocked members, are left out.

---

## ❓ FAQ

- **Do I need FluentCommunity Pro?** No. Everything works on the free plugin except post topics, unlisting posts and profile link choices, which are Pro features.
- **Why does Update Onboarding have its own fields?** Saving the onboarding form back as it comes from Get Onboarding would install FluentCRM, FluentSMTP and FluentCart and sign the admin up to FluentCommunity's newsletter, because those boxes come pre-ticked. In the node they're off unless you switch them on.
- **Do I need to install anything on WordPress?** No. The node uses the REST API that FluentCommunity already ships and a standard WordPress application password.
- **Why can't I see some posts?** The node sees what the credential's user sees. Use a community admin to see posts in every space.
- **Why does the trigger do nothing on its first run?** On purpose. The first poll after activation records where to start, so it doesn't fire for every member or post you already have. Use **Fetch Test Event** in the editor to get a sample record.
- **Can it start a workflow the moment something happens?** Not yet. FluentCommunity has no outgoing webhooks, so the trigger polls. Choose the poll interval in the trigger.
- **Why is there no New Comment event?** FluentCommunity has no route that lists comments across the whole community, only per post, so a New Comment event can't be built.
- **My host blocks DELETE requests. What now?** Turn on **Send PUT, PATCH and DELETE as POST** in the credential.

---

## 🧭 Roadmap

- Pro operations (invitations, topics, cloud storage, leaderboards and more) once they can be tested against a Pro site.

---

## 🤝 Contributing

Development docs live in [`CLAUDE.md`](CLAUDE.md), [`AGENTS.md`](AGENTS.md) and `.claude/rules/`. The API contract is [`docs/research/fluentcommunity-api.md`](docs/research/fluentcommunity-api.md), and [`docs/n8n-node-checklist.md`](docs/n8n-node-checklist.md) tracks every n8n requirement.

```bash
npm install
npm run dev     # n8n with this node loaded, at http://localhost:5678
npm run lint
npm run build
npm test
```

Work is tracked with **bd (beads)**: `bd ready` to find work. One branch and one pull request per issue.

This package shares its credential, request layer and trigger poller with [`n8n-nodes-fluentcrm`](https://github.com/otaku-solutions/n8n-nodes-fluentcrm). The code is copied rather than imported, because verified community nodes can't have runtime dependencies. A fix in one goes to the other.

---

## 📚 Resources

- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- [FluentCommunity REST API](https://github.com/WPManageNinja/fluent-community-developer-docs/tree/main/docs/restapi)
- [WordPress application passwords](https://make.wordpress.org/core/2020/11/05/application-passwords-integration-guide/)

---

## 🕓 Version history

See [CHANGELOG.md](CHANGELOG.md).

---

## 🙏 Acknowledgments

- **[FluentCommunity](https://fluentcommunity.co/)** by [WPManageNinja](https://wpmanageninja.com/), for the plugin and its open REST API docs.
- **[n8n](https://n8n.io/)**, for the workflow platform and the `@n8n/node-cli` toolchain.
- **[WordPress](https://wordpress.org/)**, for application passwords.

---

## 📜 License

**MIT.** Copyright © 2026 Otaku Solutions.
