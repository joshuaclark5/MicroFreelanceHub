import type { Article } from './articles';

export const revisionLimits: Article = {
  slug: 'freelance-revision-limit-payment-terms',
  title: 'How to Set Freelance Revision Limits and Payment Terms',
  description: 'Define revision rounds, separate corrections from new scope, and use a worked example and review worksheet to agree on extra work before starting it.',
  publishedAt: '2026-07-28',
  updatedAt: '2026-12-27',
  category: 'Revision Limits',
  keywords: ['freelance revision limits', 'freelance revision clause', 'revision rounds', 'client approval payment terms', 'paid change requests'],
  aiSummary: 'Define a revision round as one consolidated feedback list on a named version within the agreed scope. Record who combines feedback, how many rounds are included, and when it is due. Separate corrections to missed requirements from new requests; agree on any additional work, price and timing before proceeding.',
  ctaHref: '/create?template=mobile-app-designer-milestone-approval-template',
  ctaLabel: 'Draft your revision and approval steps',
  relatedLinks: [
    { label: 'Preview the milestone approval template', href: '/templates/mobile-app-designer-milestone-approval-template' },
    { label: 'Reply when a client requests extra revisions after approval', href: '/articles/freelance-extra-revisions-after-approval-reply' },
    { label: 'Handle a scope change as a separate request', href: '/articles/freelance-scope-creep-change-request-payment-link' }
  ],
  sections: [
    { heading: 'Start with what a revision round actually means', body: [
      '“Two rounds of revisions” leaves several questions unanswered. Is a round one email, one meeting, or every change received during a week? Does a request from a second stakeholder start another round? What happens when the freelancer misses a requirement? Agree on these details before the first draft, rather than using the revision count to settle a disagreement later.',
      'A practical starting definition is one consolidated feedback list on one named draft, followed by one revised version. Name the deliverables covered by that round. If a project includes a landing page and a brochure, state whether each has two rounds or whether the allowance covers both together. A round is a review cycle, not a unit of effort: ten small text changes and a new page layout can take very different amounts of work.'
    ] },
    { heading: 'Use a scope baseline to classify each request', body: [
      'Keep the approved brief beside the feedback. Separate three kinds of request: a correction where the deliverable does not match an agreed requirement; an in-scope refinement to the chosen direction; and a proposed change to a deliverable, audience, format or previously approved direction. Do not automatically charge for every item arriving after a round is used.',
      'For example, if the brief requires a phone number and you omitted it, record that as a correction rather than silently deducting a revision round. If the client asks for a different button label within the approved layout, it may fit the included refinement round. A request to add a booking page needs a separate scope discussion. These are proposed working rules to agree together, not universal definitions or legal conclusions.',
      'When classification is unclear, write down the requirement and the requested difference. Ask a specific question: “The brief lists one contact form. Do you want to replace that form, or add a separate booking flow?” This is more useful than immediately calling the request scope creep.'
    ] },
    { heading: 'Worked example: two rounds on a landing-page design', body: [
      'Hypothetical example: a designer quotes $900 for one landing-page design, supplied as desktop and mobile design files, using client-approved copy. The example excludes development, a new logo and additional pages. Two consolidated revision rounds are included. The amounts and timing below illustrate a discussion, not recommended market rates.',
      'Round one reviews hierarchy, layout and image choices on design v1. The client contact collects comments from the owner and sales lead in one list by the agreed review date. The designer returns v2 and a short response showing what changed and which questions remain open. Round two refines that version within the same brief.',
      'Suppose the second list contains three items: correct a misspelled company name, shorten an existing heading, and add a second page for a new service. The spelling correction is recorded separately; the heading edit fits the included review; the extra page is a proposed addition. The designer can complete the agreed edits without treating the whole list as chargeable extra work.',
      'For the additional page, the designer offers a separate $250 quote with one review round and a revised delivery date. The client may accept it, defer it, or keep the original scope. No extra work starts merely because the client mentioned it. Record the selected option and any agreed payment step before scheduling the addition.'
    ] },
    { heading: 'Copy and adapt a revision-round description', body: [
      'Discussion draft, not legal advice: “The quoted scope includes two revision rounds for the landing-page design in the approved brief. Each round consists of one combined feedback list from the named client contact on the current version, followed by an updated design. The client contact will combine stakeholder comments and resolve contradictory requests before sending the list.”',
      '“We will agree on review dates in the project schedule. Corrections where the delivered work does not match the agreed brief will be recorded separately from requested refinements. New pages, new deliverables or a different creative direction will be discussed as a separate change, with any added cost and schedule impact confirmed before that work begins.”',
      'Replace the deliverable, number of rounds, contact and exclusions with the actual project details. Do not paste a two-round allowance into every project by default. A complex review involving several departments may need a different process. For questions about legal effect or local requirements, consult a qualified professional.'
    ] },
    { heading: 'Make feedback actionable before counting the round', body: [
      'Ask the client to identify the version, location, requested change and reason. “On v2, change the first button label to Request a quote so it matches our contact form” is actionable. “Make it more premium” needs clarification before you can estimate or implement it.',
      'Agree on how late additions to the list will be handled. One workable approach is to confirm when the list is complete, then place newly requested refinements in the next available round. If comments conflict, return the conflicting items to the named contact rather than choosing one stakeholder’s preference without confirmation.',
      'Keep the review record small: version sent; feedback due; consolidated list received; corrections; included refinements; proposed additions; unresolved questions; next version. If feedback is late, discuss a revised schedule. Do not describe silence as approval unless the parties have explicitly reviewed and agreed on an appropriate process.'
    ] },
    { heading: 'Separate the extra-work quote from the payment step', body: [
      'Before asking for payment, describe exactly what the added work includes and excludes. State whether the quote covers a fixed deliverable or a time allowance, how many reviews it includes, and what happens to the original delivery date. A payment link alone does not explain any of those decisions.',
      'For the hypothetical extra page, a short confirmation might read: “I can add the service page for $250, including desktop and mobile designs and one consolidated review round. Development is not included. If you approve the addition, we can agree on its payment date and move final design delivery to the revised date below. Otherwise I will continue with the original landing page.”',
      'Use the payment arrangement actually agreed with the client; do not present upfront payment as mandatory for every project. If an invoice is overdue, handle that issue under the existing agreement rather than quietly changing its terms through a revision email. Confirm the required payment status in your payment system before treating a payment condition as complete.'
    ] },
    { heading: 'Use a short approval record before handoff', body: [
      'Name the exact version and what the approval covers. “Approved” in a long chat can be ambiguous if several drafts were discussed. Ask for a clear response such as “v3 landing-page desktop and mobile designs approved for the agreed design handoff.” Keep any unresolved items visible instead of burying them in the approval message.',
      'Copy this planning worksheet: Deliverables and versions: __. Approved brief: __. Included rounds per deliverable: __. Client feedback contact: __. Review dates: __. Correction handling: __. Excluded additions: __. Extra-work approval and pricing process: __. Payment timing already agreed: __. Handoff files: __.',
      'You can put these decisions into a MicroFreelanceHub agreement draft using the linked milestone approval template. Review and customize the draft for the actual project before sharing it. The worksheet is useful even if you keep your review record in another tool; it does not establish that a client has approved, signed or paid.'
    ] }
  ]
};
