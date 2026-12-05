import type { Article } from './articles';

export const printFlyerProof: Article = {
  slug: 'check-client-flyer-pdf-before-printing',
  title: 'How to Check a Client Flyer PDF Before Sending It to a Printer',
  description: 'Review a flyer PDF against the printer’s specification, check content and trim-sensitive details, and record approval of the exact file. Includes a hypothetical proof log.',
  publishedAt: '2026-12-05',
  category: 'Freelance Design Projects',
  keywords: ['freelance flyer print checklist', 'client flyer PDF proof', 'check flyer before printing'],
  aiSummary: 'Get the print provider’s job specification first, inspect the layout and exported PDF separately, resolve preflight findings, and ask for approval tied to one file version. Keep content approval, technical acceptance and permission to start the print run distinct.',
  ctaHref: '/articles',
  ctaLabel: 'Read more practical freelance guides',
  relatedLinks: [
    { label: 'Source: Adobe printer’s marks guidance', href: 'https://helpx.adobe.com/indesign/desktop/print/page-set-up-and-printer-marks/set-printer-marks.html' },
    { label: 'Source: Adobe preflight panel guidance', href: 'https://helpx.adobe.com/indesign/desktop/print/preflight/configure-and-use-the-preflight-panel.html' },
    { label: 'Write a useful client handoff guide', href: '/articles/freelance-client-handoff-guide-template' },
    { label: 'Prepare separate images for a client website', href: '/articles/prepare-client-website-image-exports' },
  ],
  sections: [
    {
      heading: 'Review the file that will be printed, not just the design on screen',
      body: [
        'A flyer can look finished in a design app while the exported PDF contains yesterday’s date, a clipped line or the wrong page size. Before handing it to a print provider, review the exported artifact against two separate references: the client’s confirmed content and the provider’s specification for this particular job.',
        'This guide is for a freelancer checking a simple flyer, not prescribing settings for every press, paper or finishing process. Use the software you already have and the provider’s existing review process. If a required check is unavailable in your tools, record that limit and ask the provider to check it rather than claiming it passed.',
        'All project details, filenames, dimensions, messages and log entries below are hypothetical teaching examples. The running example is a fictional two-sided community workshop flyer, not completed client work or a measured production result. No print order or software purchase is needed to use the checklist.',
      ],
    },
    {
      heading: '1. Get a job-specific specification before choosing export settings',
      body: [
        'Ask the provider to confirm the finished size, number of sides, orientation, bleed and safe-area requirements, accepted PDF format or preset, color requirements, image-resolution expectations, and whether any printer’s marks are wanted. Ask whether the two sides should be separate pages in one PDF or separate files. Keep the reply with the project record.',
        'Do not substitute a familiar preset for an unanswered question. A preset from a previous brochure may not suit this flyer or this provider. Likewise, do not assume that every printer wants crop marks, every job uses the same bleed distance, or every image must be converted using the same color settings.',
        'Hypothetical specification record: “Finished size: 148 × 210 mm; two portrait sides; front then back in one PDF. Bleed, safe area, color handling and export preset: awaiting the provider’s written specification.” This is an incomplete record, not an instruction to export immediately. Fill the missing fields before calling the file ready.',
        'Adobe’s printer’s marks guidance says to set up bleed and slug space first and confirm which marks the print provider expects. It describes marks as guidance for commercial printing, not decoration to add to every PDF. Follow the confirmed job requirements rather than selecting every available mark.',
      ],
    },
    {
      heading: '2. Check the message independently of the layout',
      body: [
        'Make a content checklist from the latest confirmed details: event name, date, weekday if shown, time, location, contact information, registration address and any conditions the client supplied. Compare every occurrence in the flyer, including small footer text and the reverse side. A correct headline does not compensate for an outdated address underneath it.',
        'Hypothetical discrepancy: the front says “Saturday workshop” while the reverse says “Sunday workshop.” Record the conflict and ask the designated client reviewer to confirm the intended wording. Do not choose the version that fits the layout more neatly. If the schedule changes, check all repeated references again.',
        'Read phone numbers, email addresses and web addresses character by character. Open the written destination in a browser when appropriate, and verify that it is the intended page rather than merely a page that loads. Avoid submitting a registration form, making a purchase or sending a test message as part of this check unless separately authorized.',
        'If the flyer includes a QR code, test the exported code and, where feasible, a physical proof at the intended size using an ordinary phone. Check its destination too. Record the conditions tested; one successful scan is not evidence that every device, print material or viewing distance will work. Keep an agreed readable alternative address where practical.',
      ],
    },
    {
      heading: '3. Inspect the edges and the relationship between both sides',
      body: [
        'Use the provider’s trim and safe-area guidance to inspect anything near an edge: text, logos, borders and background artwork. Distinguish the intended finished edge from artwork extending beyond it. Do not move essential text outward simply because it remains visible in the design app’s full canvas view.',
        'Hypothetical finding: “The registration address sits inside the provider’s stated safe-area boundary on the front, but the phone number on the reverse does not. Move the reverse-side contact block inward, then recheck its spacing.” This is an example of applying a supplied boundary, not a universal millimeter rule.',
        'Check the front and back in the requested order and orientation. Give each side an unmistakable role in the review record. If a fold, perforation or other finishing step is involved, stop using this simple flat-flyer checklist alone and obtain the provider’s template and instructions for that operation.',
        'A paper mockup can help you notice a reversed side, cramped content or awkward reading order. Label it as a layout aid. A home or office printout does not establish how the commercial print run will reproduce color, paper texture or finishing. Ask about the provider’s proof options if those details are important.',
      ],
    },
    {
      heading: '4. Resolve preflight findings without treating the indicator as approval',
      body: [
        'If you use InDesign, Adobe documents the Preflight panel under Window > Output > Preflight. Its live checks can flag issues such as missing fonts, modified links, overset text and low-resolution images. The active profile and checked content determine which problems are reported; the indicator is not a substitute for knowing the job requirements.',
        'Confirm that the profile and scope of the check fit the deliverable. Adobe explains that a specified page range filters which errors appear in the panel. For a two-sided flyer, make sure your review covers both pages rather than relying on an error list filtered to the front only.',
        'Hypothetical finding: “Reverse side: overset text in the venue instructions.” Inspect the full intended text and adjust the layout so the approved wording fits. Recheck reading order and spacing after the fix. Do not simply delete a sentence or shrink everything until the warning disappears without reviewing the result.',
        'For an image or font warning, identify the actual asset and the provider’s requirement before changing it. Request the appropriate source asset or discuss an alternative when needed. Avoid silently substituting a different logo or typeface. Record unresolved findings as unresolved, including who needs to answer them.',
      ],
    },
    {
      heading: '5. Export a new PDF and inspect it outside the design app',
      body: [
        'Save the working file, export using the confirmed settings, and give the PDF a versioned filename. Open that PDF separately. Check page count, order, orientation, the reported page dimensions and the visible content. Where your viewer supports production boxes, distinguish the trim box from the full PDF page containing bleed or marks; do not assume they should have identical dimensions.',
        'If your tools cannot inspect the relevant PDF boxes or other required output properties, ask the provider to confirm them. A visual review alone cannot establish every technical property. Keep “looks correct in this viewer” separate from “accepted by the provider’s technical check.”',
        'Hypothetical export name: “workshop-flyer_v05_PRINT-REVIEW.pdf.” Compare both pages with the confirmed content checklist, then inspect small type, symbols, images and edges at useful zoom levels. Look for missing characters, shifted text, unexpected blank areas and elements that were visible in the working file but absent from the export.',
        'After any correction, export again and repeat the relevant checks on the new PDF. Do not approve version 05 and then send an unreviewed version 06 because the change seemed small. Keep review PDFs separate from website or social-media exports so the print provider receives the intended artifact.',
      ],
    },
    {
      heading: '6. Separate content approval, technical acceptance and print authorization',
      body: [
        'Send a review request that names the exact PDF and asks the client to check specific content. Identify open items and say whether the file is for review or ready for the next agreed step. Avoid asking only “Does this look good?” when the important decision is whether the event details are correct.',
        'Hypothetical client message: “Please review workshop-flyer_v05_PRINT-REVIEW.pdf, pages 1 and 2, for the workshop name, schedule, venue and registration address. The provider’s color-setting confirmation is still open. Your content review will not be treated as permission to place the print order.” Adapt the wording to the roles and process already agreed.',
        'Record the provider’s technical response separately. If it requests a changed export, create a new version and check whether the change affects anything the client reviewed. Do not reuse an old approval as evidence for materially different content or layout. Make the new review requirement explicit.',
        'Before anyone initiates production, identify who is authorized to approve the actual print run and confirm the file they are approving. A client’s content reply, a provider accepting an upload, and authorization to incur printing costs are different events. This workflow does not change the project’s existing commercial arrangements.',
      ],
    },
    {
      heading: 'Copy this flyer proof log',
      body: [
        'Job record: [provider and specification date] | [finished size] | [sides and orientation] | [bleed and safe area] | [PDF format or preset] | [color and image requirements] | [marks requested] | [file packaging]. Mark missing requirements as awaiting confirmation.',
        'Review row: [PDF filename and version] | [page and location] | [finding] | [source of the correct information] | [proposed correction] | [decision owner] | [status] | [new export checked]. Keep content questions distinct from production warnings.',
        'Hypothetical completed correction row: “workshop-flyer_v05_PRINT-REVIEW.pdf | page 2, venue block | clipped final line | approved client text | enlarge text frame without changing wording | designer | corrected | version 06 reopened and line visually checked.” This illustrates recordkeeping, not a real review.',
        'Release record: [exact reviewed PDF] | [content approval and reviewer] | [provider technical acceptance] | [unresolved items] | [person authorized to start printing] | [authorization status]. If any required decision is missing, describe what is waiting instead of labeling the package print-ready.',
        'The useful finish is a specific file with traceable checks and clear remaining decisions. Keep that record beside the PDF so the next person can tell which version was reviewed, what the review covered, and whether production was actually authorized.',
      ],
    },
  ],
};
