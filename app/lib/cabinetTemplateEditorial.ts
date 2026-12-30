// Public landing guidance only: no stored template or agreement changes.
export const CABINET_TEMPLATE_SLUG = 'cabinet-maker-contract-template';

export const cabinetTemplateEditorial = {
  pain_point_hook: 'Before ordering materials, connect the cabinet quote to a drawing revision, finish samples, hardware choices and installation responsibilities. Use the checklist below to record what is confirmed and what still needs a decision.',
  snippet_answer: 'A cabinet-making agreement organizes the cabinets being supplied, the drawings and selections being reviewed, fabrication and installation scope, proposed dates, and payment stages. It is a starting point for discussing the actual project, not a substitute for technical drawings.',
  why_it_matters: '“White oak vanity” does not identify the approved finish, drawer layout, hardware, installation work or plumbing coordination. Put those decisions beside the quote rather than leaving them scattered across messages. Record an unresolved selection as pending, not as an assumed approval.',
  real_world_scenario: 'Hypothetical example, not a customer story: a vanity quote references drawing V2, with the plumbing position still awaiting confirmation. Before fabrication, a revised plumbing layout would interfere with a drawer. The cabinet maker records the conflict, prepares drawing V3 with a different drawer layout, and lists any price and timing changes for review. The customer and the relevant trade confirm the revised details before that work proceeds. This record helps organize the decision; it does not determine who must pay a disputed cost.',
  deliverables: [
    'Drawing register: room, cabinet identifier, dimensions or drawing reference, revision date and review status.',
    'Materials and finish schedule: wood or panel specification, visible surfaces, finish sample reference and pending selections.',
    'Hardware schedule: hinge, slide and handle model or specification, quantities, and the process for reviewing substitutions.',
    'Fabrication and installation scope: identify supply-only versus installed items, delivery, access, fitting, removal and cleanup.',
    'Trade coordination: record who confirms site measurements, appliance information, plumbing and electrical interfaces, with dates and unresolved questions.',
    'Price, changes and handoff: list included work, exclusions, payment events, change-review steps, final adjustments and care information.'
  ],
  unique_risks: [
    { title: 'Different drawing versions', description: 'Keep one revision register so the quote, selections and fabrication discussion refer to the same version.' },
    { title: 'Unconfirmed selections', description: 'Mark the finish, handles and hardware still awaiting a decision. Record the effect of a proposed substitution before ordering.' },
    { title: 'Installation boundaries', description: 'Clarify who handles removal, delivery access, fitting and coordination with other trades rather than assuming installation includes everything.' }
  ],
  best_practices: [
    { title: 'Keep drawings and samples together', description: 'AWI describes shop drawings and sample submittals as communication and coordination tools. For your project, list the drawing revision and sample reference alongside the decision, reviewer and date. This checklist is a planning aid, not an AWI technical specification or certification.' },
    { title: 'Name the decisions needed before fabrication', description: 'Create a short pending-decisions list: final site dimensions, finish selection, hardware, and appliance or service locations relevant to the cabinets. Assign each question to a person and record when it needs resolution. A target date is not confirmation that those dependencies are complete.' },
    { title: 'Separate the supply price from site work', description: 'List fabrication, delivery and installation separately, even when the quote combines them into one total. State whether removal, disposal, decorating and work by other trades are included, excluded or awaiting a separate quote.' },
    { title: 'Review a change before treating it as approved', description: 'Record the original drawing or selection, the requested change, affected items, price difference, timing effect and review status. Keep the superseded version for reference and identify the version the parties agreed to use.' },
    { title: 'Use project-specific payment and handoff steps', description: 'Discuss amounts, payment events and due dates for this project rather than copying a standard deposit percentage. Identify the final adjustment list and the care or hardware information to hand over. Check applicable requirements separately before agreeing terms.' }
  ],
  faqs: [
    { q: 'What should I gather before customizing the cabinet maker template?', a: 'Gather the itemized quote, drawing revision, material and finish choices, hardware schedule, proposed dates and installation responsibilities. Use Customize this template to open the editor, transfer the confirmed details, and review the resulting draft. The checklist on this page is not automatically added to an existing agreement.' },
    { q: 'Does the template include installation?', a: 'Do not assume that it does. Specify whether the quote is supply-only or includes delivery and installation, and list the site tasks and work by other trades separately.' },
    { q: 'What happens if the client changes the finish or drawer layout?', a: 'Prepare a proposed change linked to the original selection or drawing, including any price or timing effects. Record the review outcome before treating the revised work as agreed. This page does not decide a payment dispute.' },
    { q: 'How much deposit should a cabinet maker request?', a: 'There is no deposit percentage recommended here. Discuss the actual material purchases, fabrication stages, applicable requirements and due dates. The amounts in the workflow illustration are fictional, not recommended terms.' },
    { q: 'Does this checklist certify the cabinets to an industry standard?', a: 'No. It is an editorial planning aid. Any specified technical standard, inspection, tolerance or certification needs separate project-specific review by the appropriate professionals.' }
  ]
};
