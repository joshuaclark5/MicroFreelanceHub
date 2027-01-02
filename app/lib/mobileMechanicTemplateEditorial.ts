// Public landing guidance only; does not change stored templates or agreements.
export const MOBILE_MECHANIC_TEMPLATE_SLUG = 'mobile-mechanic-contract-template';

export const mobileMechanicTemplateEditorial = {
  pain_point_hook: 'Agree what the mobile visit includes before ordering parts or starting repairs. Separate the diagnostic task, travel charge, proposed repair and customer decision so a booked visit is not mistaken for approval of every repair found.',
  snippet_answer: 'A mobile mechanic agreement records the vehicle, service location, diagnostic scope, call-out charges, approved repairs, parts choices, customer contact and payment steps. It should distinguish the work already approved from recommendations that still need a decision.',
  why_it_matters: 'A report that a vehicle will not start describes a symptom, not an agreed repair. The first visit may cover diagnosis only. Record what the technician will check, the price or pricing basis for that visit and what happens after the findings are discussed. Do not treat the appointment itself as permission to buy parts or expand the work.',
  real_world_scenario: 'Hypothetical example, not a customer story: a customer books a visit to investigate a starting problem. The agreed visit covers a stated diagnostic task and call-out charge, not a replacement part. After checking the vehicle, the technician proposes additional testing before recommending a repair. They send the findings, added task, revised cost and timing for review. The customer can approve that proposal or decline it; the original visit record and any agreed charges remain separate. This example does not diagnose a vehicle or recommend a particular repair.',
  deliverables: [
    'Vehicle and contact record: identify the vehicle with the details needed for the job, the reported symptom, service address and person authorized to make repair decisions.',
    'Visit scope: list the diagnostic task or specific repair, appointment window, access arrangements, call-out charge and diagnostic pricing basis; state what is not included.',
    'Parts proposal: identify the proposed part, supplier or customer-supplied status, expected availability and cost; record compatibility questions before ordering.',
    'Approval checkpoint: describe additional work, revised parts and labor, total estimate and timing effects; record the customer decision before expanding the agreed work.',
    'Site decision: have the technician assess whether the location and conditions are suitable for the proposed task; record any rescheduling or workshop referral decision separately.',
    'Completion record: list work actually performed, parts supplied, itemized charges, relevant readings or observations, unresolved findings and any written warranty information supplied.'
  ],
  unique_risks: [
    { title: 'A diagnostic visit is confused with a repair order', description: 'Separate the reported symptom, the checks agreed for this visit and any later repair proposal. A booking or diagnostic finding does not by itself approve additional work.' },
    { title: 'Parts arrive before the decision is recorded', description: 'Clarify who supplies parts, what compatibility details remain to be checked, and any supplier return conditions before ordering. Do not assume every part is returnable or every deposit is non-refundable.' },
    { title: 'The location does not suit the task', description: 'Describe access and site conditions before the visit, but leave the task-specific suitability assessment to the technician. A written agreement is not a safety assessment or permission to proceed at an unsuitable site.' }
  ],
  best_practices: [
    { title: 'Make the estimate readable', description: 'List the condition being investigated or repaired, proposed parts and anticipated labor separately. The FTC recommends a written estimate and an approval checkpoint before work exceeds a specified amount of time or money. Agree the checkpoint for this job rather than inventing a universal limit.' },
    { title: 'Name the decision-maker and contact method', description: 'Record who can approve changes, how they will be contacted and how the decision will be documented. If they cannot be reached, do not interpret silence as approval of additional work.' },
    { title: 'Clarify customer-supplied parts', description: 'Record what the customer proposes to supply and what the technician needs to verify. Discuss how an unsuitable or unavailable part affects the plan, any further visit and its proposed charges before treating those changes as agreed.' },
    { title: 'Separate appointment changes from automatic penalties', description: 'Discuss access problems, weather interruptions and cancellation arrangements before the visit. If circumstances change, record the proposed next step and review any charge under the agreed terms and applicable requirements; do not present a rescheduling fee as automatic.' },
    { title: 'Close with the work actually completed', description: 'Give the customer an itemized completion record and identify unresolved findings separately from completed repairs. The FTC notes there is no standard repair warranty; record the actual written coverage and limits supplied, distinguishing parts from labor.' }
  ],
  faqs: [
    { q: 'What should I gather before customizing a mobile mechanic agreement?', a: 'Bring the vehicle details needed for the job, reported symptom, location, contact person, visit scope, proposed charges and approval process. Transfer confirmed details into the editor and review the draft. Reading this page does not update a saved agreement or authorize a repair.' },
    { q: 'Does booking a diagnostic visit approve the repair?', a: 'Keep those decisions separate. Describe the diagnostic work and its charges first. Record any proposed repair, parts, revised estimate and customer decision before treating additional work as approved.' },
    { q: 'What if the customer supplies the parts?', a: 'Identify the proposed parts and who will check suitability before installation. Discuss availability, any supplier return terms, and the effect of an unsuitable part on the work and schedule. Do not assume a universal parts or labor warranty.' },
    { q: 'What if the service location is unsuitable?', a: 'The technician should assess whether the proposed task can be performed there. Record the decision to stop, reschedule or refer the work elsewhere, then discuss any proposed charges using the agreed terms and applicable requirements. This worksheet does not certify a worksite as safe.' },
    { q: 'Is this template the required repair authorization form everywhere?', a: 'No. This is a general business-document starting point, not a jurisdiction-specific repair form. Check the applicable estimate, authorization, licensing and consumer requirements for the service location with the relevant authority or qualified adviser before relying on it.' }
  ]
};
