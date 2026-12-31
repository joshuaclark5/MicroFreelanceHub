// Public landing guidance only; does not modify stored templates or agreements.
export const UPHOLSTERY_TEMPLATE_SLUG = 'upholsterer-contract-template';

export const upholsteryTemplateEditorial = {
  pain_point_hook: 'Before cutting fabric, connect each furniture item to the selected material, work included, inspection limits and decisions still pending. Use the worksheet below to discuss the actual job rather than assuming a fabric choice or hidden repair is already approved.',
  snippet_answer: 'An upholstery agreement organizes the furniture items, fabric and trim selections, work included, inspection and repair decisions, collection arrangements, proposed dates and payment steps. It is a project discussion draft, not a fabric specification or a finding about the condition inside a piece.',
  why_it_matters: '“Recover two chairs” leaves the fabric reference, pattern direction, cushion work, frame repairs and collection arrangements unclear. Record the confirmed choices and keep assumptions separate. If the inside of a piece has not been inspected, say so instead of promising its condition.',
  real_world_scenario: 'Hypothetical example, not a customer story: a quote covers recovering two dining chairs using fabric sample F3, with frame repairs excluded pending inspection. After stripping the first chair, the upholsterer finds a loose joint. They photograph the finding, describe the proposed repair and any price or timing effect, and ask the customer to review it before continuing that additional work. The second chair remains a separate inspection item. The record organizes the choice; it does not decide responsibility for damage or a disputed charge.',
  deliverables: [
    'Item register: identify each chair, sofa or cushion, with photos of visible condition and the parts included in the quote.',
    'Fabric record: supplier, product and color reference, sample reference, pattern direction, proposed quantity and who confirms it before ordering or cutting.',
    'Work list: covering, cushion filling, webbing, springs, trim and frame work marked included, excluded or pending inspection.',
    'Material responsibilities: who supplies the fabric, checks the delivered material, handles questions with the supplier and approves a substitution.',
    'Change review: record an inspection finding, proposed work, price and timing effects, reviewer and decision before treating extra work as agreed.',
    'Collection and handoff: delivery or pickup arrangements, proposed dates, agreed payment events, final review and supplier care information.'
  ],
  unique_risks: [
    { title: 'A sample is not a complete cutting instruction', description: 'Record the exact material and pattern direction, then confirm the required quantity for the actual piece before ordering. Do not treat an early yardage estimate as a final cutting plan.' },
    { title: 'Hidden condition remains unconfirmed', description: 'Separate visible intake observations from findings made after stripping. List which repairs are included and which require a further discussion.' },
    { title: 'Customer-supplied fabric needs review too', description: 'Ask for the supplier reference and product information. Confirm suitability questions, quantity and delivery condition with the appropriate supplier or upholsterer rather than assuming all supplied fabric is ready to use.' }
  ],
  best_practices: [
    { title: 'Use an item-by-item intake record', description: 'Photograph visible condition and label each furniture item before work begins. Describe what is visible and what has not been inspected. Photos support the record but do not establish when hidden damage occurred or resolve responsibility.' },
    { title: 'Review more than an abrasion number', description: 'The Association for Contract Textiles explains that higher abrasion test results do not necessarily mean longer fabric service life. Discuss the intended use, cleaning guidance and other relevant product information with the supplier. Do not convert a rub count into a promised number of years.' },
    { title: 'Confirm materials before cutting', description: 'Record the fabric reference, color, sample, pattern direction and quantity decision. Note whether the customer or upholsterer is supplying it. Resolve discrepancies in the delivered material before treating it as approved for the piece.' },
    { title: 'Keep newly found work separate', description: 'Describe the finding and the proposed repair, with any price or schedule effect. Record whether the customer accepts, declines or needs more information. Do not silently include extra work because the original quote mentioned reupholstery.' },
    { title: 'Agree project-specific payment and collection steps', description: 'Discuss the actual purchases, amounts and due dates rather than applying a universal deposit percentage. Record collection or delivery arrangements and discuss any proposed storage terms before relying on them. Check applicable requirements separately.' }
  ],
  faqs: [
    { q: 'What should I gather before customizing the upholstery template?', a: 'Gather the item list, photos, quote, fabric and trim references, included work, inspection questions, proposed dates and collection arrangements. Open the editor with Customize this template, transfer confirmed details and review the draft. This page does not automatically update a saved agreement.' },
    { q: 'Can a customer supply the fabric?', a: 'Discuss this with the upholsterer before buying or cutting it. Record the exact product, quantity and supplier information, and who will resolve suitability or delivery questions. Customer supply does not by itself settle responsibility for every later problem.' },
    { q: 'What if hidden frame or spring work is found?', a: 'Record the finding and compare it with the agreed work list. If additional work is proposed, describe its price and timing effects and obtain a clear review decision before treating it as agreed. Do not assume the original covering price includes every hidden repair.' },
    { q: 'Does a higher abrasion rating mean the fabric will last longer?', a: 'Not necessarily. ACT cautions against treating higher abrasion results as a prediction of service life. Consider the actual use, maintenance and other product characteristics with the supplier; this worksheet does not certify a material for a particular application.' },
    { q: 'What deposit should an upholsterer request?', a: 'No standard percentage is recommended here. Agree amounts and due dates based on the actual project and applicable requirements. The workflow illustration uses fictional amounts, not recommended payment terms.' }
  ]
};
