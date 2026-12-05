import type { Article } from './articles';

export const servicePageOutline: Article = {
  slug: 'turn-client-interview-notes-into-service-page-outline',
  title: 'How to Turn Client Interview Notes into a Service Page Outline',
  description: 'Turn a client interview into a useful service-page outline: identify visitor decisions, separate facts from assumptions, assign evidence, and draft a reviewable brief.',
  publishedAt: '2026-12-03',
  category: 'Freelance Content Projects',
  keywords: ['client interview content brief', 'service page outline', 'freelance website copywriting'],
  aiSummary: 'Sort interview notes by the decisions a prospective customer needs to make. Track the source and approval status of each factual statement, build an outline around those decisions, and send the client specific unresolved questions before drafting polished copy.',
  ctaHref: '/articles',
  ctaLabel: 'Read more practical freelance guides',
  relatedLinks: [
    { label: 'Source: GOV.UK identifying user needs', href: 'https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/plan-manage-content/identify-user-needs/' },
    { label: 'Estimate the work behind a freelance deliverable', href: '/articles/estimate-freelance-project-hours' },
    { label: 'Write a useful client handoff guide', href: '/articles/freelance-client-handoff-guide-template' },
  ],
  sections: [
    {
      heading: 'Do not turn the interview transcript into the page',
      body: [
        'A client interview often mixes company history, service details, ambitions and unanswered questions. Publishing those notes in the order they were spoken produces a page about the conversation, not necessarily a page that helps someone choose a service.',
        'Your first deliverable can be a short outline rather than a polished draft. It should show what the visitor needs to decide, which facts support that decision, and what the client still needs to confirm. This gives a freelance writer or designer something concrete to review before spending time on final wording.',
        'All business names, interview notes, dates, draft copy and review messages below are hypothetical teaching examples. They do not describe client work or measured results. The running example is a fictional furniture-repair workshop called Alder Workshop. The method is an editorial recommendation, not evidence that a particular layout increases inquiries.',
      ],
    },
    {
      heading: '1. Choose one visitor and one useful next decision',
      body: [
        'Write down who this page is for and what they need to do. “Tell people about the business” is too broad to guide the outline. A more useful hypothetical brief is: “A homeowner with a damaged wooden chair needs to find out whether the workshop might handle the repair and what information to send for an initial review.”',
        'GOV.UK’s user-needs guidance recommends basing content on tasks and evidence, and writing needs from the user’s perspective rather than inventing a need to justify an existing solution. That guidance is written for government content; here we are borrowing its task-first planning approach for a small commercial page, not presenting it as a rule every business must follow.',
        'Ask what supports the proposed need: approved summaries of recurring inquiries, an existing service description, or the client’s account of common questions. Label a client recollection as a recollection. Do not call it customer research or claim that most visitors ask a question unless the available evidence supports that statement.',
        'Keep a boundary beside the brief. Hypothetical scope: one chair-repair service page, leading to an inquiry; not a full furniture catalog, online booking system or pricing calculator. If a second audience needs a different decision, record it separately rather than forcing every service onto this page.',
      ],
    },
    {
      heading: '2. Sort the notes before you rewrite them',
      body: [
        'Create four working groups: visitor questions, stated facts, proposed claims, and open questions. Preserve the original notes separately so that your edits do not become the only record of what was said. Use approved summaries rather than copying private customer messages into a shared brief.',
        'Hypothetical raw note: “We mainly do dining chairs. People send dark photos. Sometimes we collect nearby. We want to be known for quick work.” This is not four publication-ready sentences. It contains a possible service boundary, a practical instruction, a conditional service and an aspiration.',
        'Sort it this way: “Which chairs can you assess?” is a visitor question. “Dining-chair repairs are offered” is a stated fact to confirm. “Collection is available” needs locations and conditions. “Quick work” is an aspiration, not a turnaround commitment. Do not silently convert it into “Repairs completed in 48 hours.”',
        'Use the interview to locate missing information, not to fill it with plausible details. If you do not know whether the workshop handles upholstered seats, mark that question open. A specific blank in a brief is easier to resolve than an invented sentence hidden inside attractive copy.',
      ],
    },
    {
      heading: '3. Give each publishable fact a source and an owner',
      body: [
        'Build a small fact ledger with these columns: statement; source and date; person who can confirm it; status; limitation; intended section. Useful statuses are confirmed, awaiting confirmation and excluded. An outline may contain unresolved notes, but the final public copy should not present them as settled facts.',
        'Hypothetical ledger entry: “Workshop assesses loose wooden dining-chair joints | service notes dated December 1 | workshop owner | confirmed | assessment does not mean every chair can be repaired | service scope.” A separate entry might read: “Collection radius | interview note | operations owner | awaiting confirmation | do not publish a distance yet | getting the chair to us.”',
        'For facts controlled by the business, ask the responsible person to confirm the exact statement and its limits. For an external technical or regulatory claim, locate an authoritative source and ask for appropriate specialist review when needed. A client’s approval of wording does not by itself establish an external fact.',
        'Keep sensitive source material in the client-approved location and reference it by a useful document name or internal identifier. The public page does not need access links to private notes. Do not add testimonials, certifications, years of experience or outcome figures just because they would make the outline feel more persuasive.',
      ],
    },
    {
      heading: '4. Turn questions into a decision-led outline',
      body: [
        'Arrange the sections in the order that makes the proposed task understandable. For the hypothetical chair page, a workable sequence is: what repairs the workshop assesses; what is outside the service; which photos and details to send; how the initial review works; how transport arrangements are discussed; and the next action.',
        'For each section, write three short lines: visitor question, answer ingredients, and evidence needed. Hypothetical section: “What should I send? | a full-chair photo, a close-up of the damage and a short description of the problem | owner to confirm that these are the required details.” This is more actionable than a heading that simply says “Our process.”',
        'Put a necessary limitation near the claim it qualifies. If transport depends on location and availability, keep that condition with the transport explanation rather than putting an unconditional collection promise near the top and a caveat far below.',
        'Do not hide essential service information in a miscellaneous FAQ just because it came from an interview question. If the reader needs the information to choose the next step, give it an appropriate place in the main outline. Keep genuinely secondary questions separate, and avoid repeating the same answer in several sections.',
      ],
    },
    {
      heading: '5. Draft one section to test the brief',
      body: [
        'Before writing the entire page, draft the section with the most important decision. Check whether the outline contains enough confirmed information to write it without guesswork. If not, return to the ledger rather than padding the paragraph with general statements about quality.',
        'Hypothetical weak draft: “Alder Workshop offers fast, comprehensive furniture restoration with convenient collection.” The interview did not establish speed, comprehensive coverage or unconditional collection. The sentence is polished but introduces several unsupported commitments.',
        'Hypothetical revised draft, assuming the stated service scope and photo requirements have been confirmed: “Need help with a loose wooden dining-chair joint? Send a photo of the whole chair, a close-up of the damaged area and a short description of the problem. The workshop will review the details to discuss whether an assessment is suitable.” Leave collection out until its conditions are confirmed.',
        'Mark this as draft copy and identify what approval covers. A request to approve “the tone” is different from a request to confirm repair scope and inquiry requirements. Do not treat a positive comment about style as approval of every factual detail.',
      ],
    },
    {
      heading: '6. Send a review that can produce decisions',
      body: [
        'Package the one-page outline, the sample section and only the unresolved questions needed for the next draft. Give each question an owner and a clear consequence. “Any feedback?” invites broad reactions; “Which chair types should this page explicitly exclude?” asks for an answer you can use.',
        'Hypothetical review message: “Please confirm the service scope and the three requested inquiry details. Collection remains out of the draft until you specify the areas and conditions. The outline does not include a turnaround promise. Once these points are confirmed, I can draft the page around the agreed inquiry step.”',
        'Record each decision against the relevant ledger entry and identify the reviewed version. If a response changes the service boundary, update both the outline and the affected facts. If a decision is still missing, keep its status open; silence is not confirmation.',
        'Before handoff, read the outline as a first-time visitor: Can I tell whether this service might fit, what I need to prepare, and what happens when I take the next step? Separately check that the proposed button leads to a real destination the implementer can provide. A useful outline is not yet a tested or published website.',
      ],
    },
    {
      heading: 'Copy this service-page outline worksheet',
      body: [
        'Page purpose: [specific visitor, decision, next action]. Evidence for the need: [approved source or clearly labeled assumption]. Scope: [included service, exclusions, related pages outside this brief].',
        'For each section: [visitor question] → [answer ingredients] → [source and owner] → [confirmation status] → [conditions that must stay with the answer]. Draft sample: [one section with no unresolved facts presented as confirmed].',
        'Review requests: [question, responsible person, effect on the draft]. Handoff: [approved version, remaining open items, destination for the next action, person responsible for implementation].',
        'The finished brief should let another writer continue without inventing missing business details. Keep it small enough to review, but specific enough that every public claim and next step has a deliberate place.',
      ],
    },
  ],
};
