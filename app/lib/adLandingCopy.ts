/** Two existing, indexable template URLs used by the paid-test creative. */
export function adLandingCopy(slug: string) {
  if (slug === 'graphic-designer-service-agreement') return {
    audience: 'FOR DESIGN & MARKETING FREELANCERS',
    headline: 'Agree on the scope. Then get creative.',
    intro: 'Turn a vague brief into a project agreement your client can review. Set out deliverables, revision rounds, dates and pricing before work begins.',
    benefits: ['Make deliverables and exclusions clear.', 'Set revision rounds and review dates.', 'Keep the saved agreement ready to find and reuse.'],
    example: 'Brand refresh: one logo direction, two revision rounds and final SVG + PNG files. Client supplies the approved business name and copy. Website design is outside this scope.',
  };
  if (slug === 'parking-lot-striper-contract-template') return {
    audience: 'FOR SPECIALTY PROJECT CONTRACTORS',
    headline: 'Put the job details in writing before you start.',
    intro: 'Turn your site notes into a project agreement your customer can review. Outline quantities, preparation, access, exclusions and payment stages in one place.',
    benefits: ['List the work and what is not included.', 'Record site access and scheduling assumptions.', 'Keep the saved agreement ready to find and reuse.'],
    example: 'Parking-lot striping example: repaint 20 existing stalls using owner-confirmed dimensions. Customer arranges clear site access. Surface repairs and new layout design are excluded; timing depends on suitable weather.',
  };
  return null;
}
