import type { Article } from './articles';

export const redirectMap: Article = {
  slug: 'build-client-website-redirect-map',
  title: 'How to Build a URL Redirect Map Before a Client Website Redesign',
  description: 'Map old website URLs to useful destinations before a redesign: inventory pages, resolve ambiguous matches, document decisions, and test the implemented redirects.',
  publishedAt: '2026-11-28',
  category: 'Freelance Website Projects',
  keywords: ['website redirect map', 'freelance website redesign checklist', 'URL mapping worksheet'],
  aiSummary: 'Inventory existing public URLs before changing a client website. Keep useful addresses when possible, map necessary moves to relevant destinations, separate unresolved decisions from approved mappings, and verify both the redirect response and the destination content.',
  ctaHref: '/articles',
  ctaLabel: 'Read more practical freelance guides',
  relatedLinks: [
    { label: 'Source: Google site moves with URL changes', href: 'https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes' },
    { label: 'Source: Google redirects and Search', href: 'https://developers.google.com/search/docs/crawling-indexing/301-redirects' },
    { label: 'Document a reproducible website problem', href: '/articles/write-reproducible-client-website-bug-report' },
    { label: 'Prepare the client handoff guide', href: '/articles/freelance-client-handoff-guide-template' },
  ],
  sections: [
    {
      heading: 'A new navigation menu is not a migration plan',
      body: [
        'A redesigned website can look complete while old bookmarks lead to missing pages. Before changing addresses, make a redirect map: a record of each existing public URL, what should happen to it, and how that decision will be checked. A spreadsheet or shared document is enough for a small project; a new paid migration service is not required.',
        'This guide is for freelancers preparing a small client website redesign with the responsible site owner and developer. It covers the mapping and review work, not server-specific deployment instructions. A visual redesign does not automatically require different URLs. Keeping an established address is often the simplest decision when the page still serves the same purpose.',
        'All paths, page names, project details, worksheet rows, and test observations below are hypothetical teaching examples. They describe a fictional ceramics studio, not a customer migration or measured search results. The technical recommendations are drawn from the two Google Search Central sources linked with this guide.',
      ],
    },
    {
      heading: '1. Collect the old URLs before replacing the website',
      body: [
        'Start with the existing sitemap and a CMS page export if available. Add public pages found in navigation, footer links, downloadable resources, and older campaign materials the client still uses. Ask the authorized owner for relevant Search Console page and link exports where available. Google’s site-move guidance recommends gathering important URLs from several sources rather than relying on one list.',
        'Record where each address came from. A sitemap is a useful inventory input, not proof that every live or externally linked page is listed. A page absent from recent analytics is not automatically safe to remove. Mark missing sources and the period covered by any export so the reviewer can see the limits of the inventory.',
        'Keep an unchanged copy of the collected list. In the working sheet, use the complete public URL when domains or subdomains matter. Preserve observed capitalization, trailing slashes, and meaningful query parameters until the developer confirms how the site handles them. Do not collapse similar-looking addresses by guesswork.',
        'Exclude private account pages, password-reset links, and access tokens from the shared public-URL worksheet. If an export includes sensitive addresses, ask the responsible owner for a filtered copy. A migration inventory does not require copying customer records or credentials.',
      ],
    },
    {
      heading: '2. Give each URL a decision, not just a replacement string',
      body: [
        'Use these working columns: old URL; current page purpose; inventory source; proposed action; destination URL; reason; decision owner; approval state; test result. Add implementation details only when the developer needs them. Keep proposed, approved, implemented, and verified as separate states.',
        'A practical action list is keep, move, consolidate, or unresolved. Keep means the page remains at its established address. Move means substantially the same useful content gets a new address. Consolidate means several pages are deliberately combined into a page that actually covers their content. Unresolved means no suitable decision has been approved yet.',
        'Hypothetical row: “/classes/beginner-pottery | introductory class information | old sitemap | move | /workshops/beginner-pottery | same class, reorganized section | studio owner | proposed | not tested.” The reason lets the client review the meaning of the move instead of approving a list of unfamiliar strings.',
        'Hypothetical keep row: “/contact | contact details and directions | footer | keep | /contact | purpose unchanged | studio owner | approved | awaiting implementation.” Do not create a redirect from an address back to itself. Keeping a page still requires checking that the redesigned page has the intended content.',
      ],
    },
    {
      heading: '3. Match the visitor’s task, not a similar keyword',
      body: [
        'Open the old page and proposed destination side by side. Ask what someone following the old link was trying to learn or do. A beginner-class page should not point to an unrelated shop category merely because both mention pottery. Note the information the destination must retain for the match to make sense.',
        'Hypothetical consolidation: /classes/handbuilding and /classes/wheel-intro are proposed to point to /workshops. That is only a useful match if the destination genuinely explains both offerings and gives visitors a clear way to find the relevant details. If it is just a general brand introduction, mark both mappings unresolved.',
        'Google warns against redirecting many old URLs to an irrelevant destination such as the homepage; those redirects can confuse visitors and may be treated as soft 404 errors. The same guidance allows redirecting older pages to a new consolidated page when their content has actually been combined there.',
        'When there is no relevant replacement, record the gap and ask the owner whether the content should remain or be recreated. If the owner instead approves removal, have the developer document the appropriate missing-page behavior. Do not quietly substitute the homepage to make every spreadsheet row look complete. A blank decision is more honest than a misleading destination.',
      ],
    },
    {
      heading: '4. Agree on redirect behavior with the implementer',
      body: [
        'Google recommends permanent server-side redirects, such as HTTP 301 or 308, when a page has permanently moved. Its redirect guidance distinguishes permanent from temporary moves and says permanent redirects should be used when the change will not be reverted. Ask the implementer to select the supported mechanism for the actual hosting platform.',
        'The map is a specification, not permission to edit production configuration. Confirm who implements it, who reviews it, and where it can be tested. Avoid copying a generic server rule into an unfamiliar CMS or hosting setup. One broad pattern can affect URLs that were never intended to move.',
        'Map each old address directly to its intended final destination where possible. Hypothetical chain to avoid: /pottery-class redirects to /classes/beginner-pottery, which redirects again to /workshops/beginner-pottery. The proposed final map sends both old addresses directly to /workshops/beginner-pottery. Google recommends avoiding redirect chains and going directly to the final destination.',
        'Record decisions about meaningful query parameters separately. Hypothetical question: “Does ?session=evening select a class session that the new page must preserve?” Do not discard it as tracking noise without confirmation. Likewise, check any important in-page anchor against the destination section; arriving at the right page does not necessarily locate the right information.',
      ],
    },
    {
      heading: '5. Test the response and the content as separate checks',
      body: [
        'Test the implemented map on an approved environment, using the developer’s documented way to resolve old and new addresses there. For a small map, check every approved row. If a larger migration uses sampling, state which rows were checked and which were not; a sample is not a completed full inventory.',
        'For a moved URL, record the initial response status, the redirect destination, the final response status, and the content reached. A browser landing on a page does not by itself establish whether the first response was permanent or temporary. The developer can use browser network tools or an existing HTTP inspection tool to capture that evidence.',
        'Hypothetical passing observation: “Old /classes/beginner-pottery returns 301; destination is /workshops/beginner-pottery; final response is 200; page heading is Beginner Pottery and the class description is present.” These numbers and observations are illustrative, not results from a real website.',
        'Also check for loops, an extra unexpected hop, a destination that displays an error, and a page that answers a different question. For a keep row, verify that the original URL still opens the intended content. Record the tested version, time, and actual outcome rather than simply coloring the row green.',
        'Google’s move guidance also calls for updating internal links, canonical annotations, and the sitemap to the new URLs, and reviewing robots rules. Ask the developer to confirm these on the released site. Keep any preview access protections in place during review; removing a preview’s protections is not a prerequisite for testing a map.',
      ],
    },
    {
      heading: '6. Close the loop after the public release',
      body: [
        'Freeze a dated approved map before launch and retain the earlier inventory. After the authorized release, repeat the agreed checks against the actual public addresses. A passing preview does not prove the public redirect configuration changed. Add the release identifier and public verification results to the same worksheet.',
        'Send unresolved rows back to a named owner with a specific question. Hypothetical note: “The old group-booking page has no relevant destination in the approved design. Please confirm whether to retain the existing page or provide replacement content. This row is not ready for implementation.” Do not describe the whole map as verified while these decisions remain open.',
        'Agree who maintains the redirect configuration after handoff. Google recommends keeping redirects for as long as possible, generally at least one year, and notes that keeping them indefinitely can help users. Treat that as a maintenance planning recommendation from the source, not a promise about rankings or a reason to purchase another service.',
        'A successful technical check shows that the tested old addresses reach the intended content. It does not prove search indexing, stable rankings, traffic retention, or business results. Keep any later Search Console review separate from the launch test record, with its own owner and actual observations.',
      ],
    },
    {
      heading: 'Copy this small redirect-map handoff',
      body: [
        'Project and scope: [site, included public sections, excluded areas]. Baseline: [dated URL inventory, sources, known gaps]. Map version: [approved file and date]. Each row: [old URL, purpose, action, destination, reason, decision owner, approval state].',
        'Implementation: [responsible developer, platform-specific configuration location, tested version]. Verification: [old response, destination, final response, content check, environment, time, reviewer]. Exceptions: [unresolved decision, owner, next step]. Maintenance: [who retains the configuration and who reviews later problems].',
        'Deliver the map together with the evidence, not instead of it. The useful result is a set of reviewed decisions another person can implement and verify without guessing why an old address matters.',
      ],
    },
  ],
};
