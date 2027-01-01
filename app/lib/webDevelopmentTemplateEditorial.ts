// Public landing guidance only; does not modify stored templates or agreements.
export const WEB_DEVELOPMENT_TEMPLATE_SLUG = 'web-development-contract';

export const webDevelopmentTemplateEditorial = {
  pain_point_hook: 'Define what the website must do before agreeing to build it. Connect each page or feature to supplied content, integrations, a review task and a handoff owner. Use the worksheet below to separate confirmed work from decisions still pending.',
  snippet_answer: 'A web development agreement organizes the pages and features, content responsibilities, integrations, testing scope, review decisions, launch arrangements, support boundaries and payment steps for a website project. Start with the actual work list, not a promise to deliver every feature implied by “a new website.”',
  why_it_matters: 'A five-page website can mean five static layouts or five layouts plus a booking service, imported content and a custom administration tool. List the functions separately from the page count. Record what the client supplies, what the developer builds and which decisions must be resolved before estimating the next stage.',
  real_world_scenario: 'Hypothetical example, not a customer story: a small studio commissions a five-page information site with an enquiry form. During review, it asks for appointment booking connected to its existing calendar. The developer compares the request with the approved work list: booking was not included. They describe a separate discovery step to check the chosen service, access requirements and limitations, then propose the additional work and its price and timing effects for review. The original enquiry form remains a separate acceptance task. No integration, fee or revised date is treated as agreed merely because someone requested it.',
  deliverables: [
    'Page and feature register: list each layout, reusable component and user task; mark content migration, search, forms and integrations separately.',
    'Content and access plan: name the owner of copy, images, brand files, domain and hosting decisions; record due dates and use an appropriate secure access method rather than putting passwords in the scope.',
    'Integration record: name the service, required operation, test environment, account owner, known limits and any discovery work still needed.',
    'Review plan: define observable tasks, sample content, browser and device coverage, reviewer, feedback format and the handling of unresolved findings.',
    'Launch checklist: identify who approves deployment, changes domain settings, keeps a recovery copy and verifies the public site after release.',
    'Handoff and support: list files, account ownership, instructions, training, proposed support period, included fixes and separately requested ongoing work.'
  ],
  unique_risks: [
    { title: 'Page count hides functional scope', description: 'A contact page and an appointment system may each occupy one URL but require different work. Describe the user task and data flow, not just the number of pages.' },
    { title: 'Integration assumptions become dependencies', description: 'A service name alone does not establish that a required operation is available. Record what has been checked, what remains unknown and who can supply authorized test access.' },
    { title: 'Launch and ongoing support are different decisions', description: 'Separate the initial release, handoff instructions and any agreed post-launch fixes from hosting administration, content updates and ongoing maintenance.' }
  ],
  best_practices: [
    { title: 'Write acceptance tasks someone can repeat', description: 'Replace “the form works” with a task such as submitting agreed sample fields in the test environment, checking validation and confirming the intended recipient receives the test message. Name the environment, expected result and reviewer; do not use real customer data for a demonstration.' },
    { title: 'Agree a testing matrix', description: 'MDN recommends agreeing the range of browsers and devices with the site owner rather than assuming every possible combination can be tested. Record browser versions, device or viewport, key tasks and accessibility checks. A resized desktop window is not proof of testing on a physical phone.' },
    { title: 'Give content and feedback an owner', description: 'Name who supplies approved copy and media, who consolidates feedback and when decisions are needed. If a dependency is late, discuss the schedule effect and record the revised plan instead of assuming an automatic charge or a silent approval.' },
    { title: 'Separate defects from new requests', description: 'Compare a finding with the agreed expected result. Record a defect when the delivered behavior misses that result; record a proposed change when the requested behavior goes beyond it. Discuss ambiguous cases before assigning cost or responsibility.' },
    { title: 'Plan launch and handoff explicitly', description: 'Record deployment approval, domain and hosting ownership, recovery steps and the post-launch checks. Discuss payment amounts and due events separately. Do not use withheld account access or a universal DNS rule as a substitute for an agreed handoff plan.' }
  ],
  faqs: [
    { q: 'What should I gather before customizing the web development template?', a: 'Bring the page and feature list, content owners, integration questions, review tasks, proposed dates, handoff responsibilities and payment discussion. Open the editor, transfer the confirmed details and review the draft. This page does not automatically update a stored template or saved agreement.' },
    { q: 'How do I describe a third-party integration?', a: 'Name the service and the exact operation required, such as creating a booking or sending a form submission. Record the account owner, test access process, known limits and questions still requiring discovery. Do not assume naming the service establishes feasibility or ongoing availability.' },
    { q: 'Which browsers and devices should the project cover?', a: 'Agree a project-specific matrix using the intended audience and available evidence. Record versions and actual test environments, plus important user tasks and accessibility checks. Do not describe untested combinations as passed or equate one automated check with a complete accessibility review.' },
    { q: 'What if the client requests a new feature during review?', a: 'Compare it with the agreed work list and expected results. For additional work, describe the proposal, dependencies and price or timing effects, then record the review decision before treating the change as agreed.' },
    { q: 'Does launching the website include ongoing maintenance?', a: 'Only the work both sides actually agree should be listed as included. Describe any post-launch review period, support tasks, response arrangements and exclusions separately from content updates, hosting administration or future features. No universal support period or payment percentage is recommended here.' }
  ]
};
