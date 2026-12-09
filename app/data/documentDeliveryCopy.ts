import type { Article } from './articles';

export const documentDeliveryCopy: Article = {
  slug: 'prepare-clean-client-word-document',
  title: 'How to Prepare a Clean Word Document for Client Delivery',
  description: 'Review tracked changes, comments and document properties in a separate delivery copy. Includes a hypothetical editing example and a reusable release checklist.',
  publishedAt: '2026-12-09',
  category: 'Freelance Writing and Editing',
  keywords: ['client Word document delivery checklist', 'tracked changes before sharing', 'freelance editing clean copy'],
  aiSummary: 'Decide whether the recipient needs a review copy or a clean copy. Preserve the working original, resolve editorial decisions, inspect the delivery copy for comments and hidden information, and reopen the exact file before sharing. A clean-looking page is not proof that review material was removed.',
  ctaHref: '/articles',
  ctaLabel: 'Read more practical freelance guides',
  relatedLinks: [
    { label: 'Source: Microsoft Track Changes guidance', href: 'https://support.microsoft.com/en-us/word/training/track-changes-in-word' },
    { label: 'Source: Microsoft Document Inspector guidance', href: 'https://support.microsoft.com/en-us/office/collab-files/remove-hidden-data-and-personal-information-by-inspecting-documents-presentations-or-workbooks' },
    { label: 'Write a useful client handoff guide', href: '/articles/freelance-client-handoff-guide-template' },
    { label: 'Turn interview notes into a service page outline', href: '/articles/turn-client-interview-notes-into-service-page-outline' },
  ],
  sections: [
    {
      heading: 'Choose the delivery state before cleaning the file',
      body: [
        'A client may need two different things from an edited document: a review copy showing your proposed changes, or a clean copy containing the agreed wording. Those are different deliverables. Removing every comment from a document still awaiting decisions can erase the very questions the client needs to answer.',
        'This workflow is for freelance writers, editors and assistants preparing a Word document for delivery with software they already have. The specific Document Inspector menu path below follows Microsoft’s Windows desktop instructions. Do not assume that Word for the web, a Mac version or another editor has identical controls. If a required inspection is unavailable, record that limit and arrange an approved check rather than buying software or claiming completion.',
        'All project details, filenames, messages and review findings below are hypothetical teaching examples, not client work or measured results. The running example is a fictional two-page workshop information sheet. The goal is a clearly identified delivery artifact, not a promise that a file contains no sensitive information.'
      ]
    },
    {
      heading: '1. Preserve the working original and define what the recipient needs',
      body: [
        'Confirm the intended recipient, file format and review state. Ask whether they want tracked edits, comments requiring decisions, an editable clean document, a reading PDF, or more than one clearly labeled file. Keep the original working document in the approved project location. Do not overwrite it with the cleaned delivery version.',
        'Hypothetical file plan: workshop-info_v06_review.docx retains proposed edits for the designated reviewer. After the wording is agreed, workshop-info_v07_delivery.docx becomes the clean editable copy. A separately requested PDF will be exported from that delivery version. The word “delivery” in a filename is a label to verify, not evidence that checks have passed.',
        'If another collaborator is still editing the source, establish which version you are using and pause the final-copy preparation until outstanding changes are reconciled. Record the source version and the time the copy was made. Otherwise, a neatly cleaned file can still contain yesterday’s wording.',
        'Keep the working history only where the project’s access and retention rules allow it. A private review copy and a client-facing delivery folder should not be confused. Do not put reviewer names, internal disputes or confidential project details into a public filename.'
      ]
    },
    {
      heading: '2. Make the editorial decisions before hiding any markup',
      body: [
        'In the delivery copy, show all relevant markup and all reviewers before checking changes. Microsoft explains that No Markup hides markup to display the document with changes incorporated; it does not remove the underlying changes. Turning Track Changes off only stops marking new changes. Existing revisions remain until they are handled.',
        'Review each unresolved insertion and deletion against the client’s agreed wording. Accept a change when that revised text is intended, or reject it when the earlier text should remain. Do not use Accept All as a substitute for a content decision. Be especially careful with options referring to changes “shown,” because a filtered view is not the same as the whole document.',
        'Hypothetical decision: an editor has replaced “materials included” with “bring your own materials,” but the client has not confirmed which statement is correct. Neither accepting the edit nor rejecting it is justified by the need to send a clean file. Put the question in the decision list and hold the final copy until the authorized reviewer answers.',
        'After decisions are resolved, read the resulting sentences continuously. A sequence of individually sensible edits may leave a repeated word, missing punctuation or inconsistent terminology. Check headings, tables and repeated details as well as the main paragraphs. The visible text still needs an editorial pass after the revision marks are gone.'
      ]
    },
    {
      heading: '3. Handle comments as a separate review layer',
      body: [
        'Microsoft notes that comments are no longer part of the Track Changes function. Accepting revisions is therefore not a sufficient comment-removal check. Review comments separately, including threads outside the paragraph you last edited, and distinguish an answered question from one that merely disappeared from your current view.',
        'Before deleting a comment from the delivery copy, confirm that its decision has been incorporated or recorded in the approved project record. Do not discard unresolved factual questions simply to make the comment count smaller. If the recipient needs those questions, the file is still a review copy and should be labeled accordingly.',
        'Hypothetical comment: “Confirm the venue entrance before publication.” Once the client supplies the approved entrance description, update the body text and record that decision in the working record. Remove the comment from the clean delivery copy, then check that the approved description is actually present. A deleted question without an answer in the document is not a finished edit.',
        'Inspect the comments interface again after cleanup. Do not treat closing a pane, hiding markup or marking a discussion resolved as evidence that the delivery file contains no comment material. Use the available inspection tools and reopen the saved copy to check the resulting state.'
      ]
    },
    {
      heading: '4. Inspect the copy, but do not remove every category blindly',
      body: [
        'Microsoft recommends using Document Inspector on a copy because removed information may not be recoverable with Undo. In the documented Windows desktop workflow, open the copy, go to File > Info > Check for Issues > Inspect Document, choose the categories to inspect, and select Inspect. Review the findings before choosing Remove All beside any category.',
        'The inspector can identify categories including comments and revisions, document properties and personal information, headers and footers, hidden text, and certain invisible content. Decide what should be removed for this deliverable. A header may contain the approved document title, and a footer may contain required contact details; removing that entire category without review can damage useful content.',
        'Hypothetical finding: the properties show the name of an unrelated internal template and an author value that should not accompany the delivery. Record the affected category, remove the unwanted information using the supported controls, then reinspect and save. Separately check that the visible title, footer and approved body text remain correct.',
        'Treat a clean inspection result as a scoped result, not a complete confidentiality assessment. Microsoft explicitly says the hidden-text inspector cannot detect text hidden by other methods, such as white text on a white background, and the invisible-content inspector cannot detect objects covered by other objects. Review visible content, images and layered objects where relevant rather than relying on one indicator.',
        'Do not upload a private client document to an unfamiliar online cleanup service. Use the tools and storage already approved for the project. If the document needs formal redaction, specialist privacy review or handling under a client’s information-security procedure, stop at the limits of this editing checklist and follow that process.'
      ]
    },
    {
      heading: '5. Reopen the exact deliverable and check any separate export',
      body: [
        'Save and close the delivery copy, then reopen that exact file from its intended folder. Check the filename, visible wording, revision state, comments and relevant properties again. Read the first and last page, tables, headers, footers and page breaks. Confirm that cleanup did not leave a blank page, broken reference or missing sentence.',
        'If the client requested a PDF, export it only after the editable copy is ready, then inspect the actual PDF separately. Check whether the export includes review markup, whether text is clipped, and whether links and page order are as intended. A PDF is another artifact to check; changing the extension or viewing a clean Word screen is not evidence about what the exported file contains.',
        'Hypothetical mismatch: the Word copy says “West entrance,” but the PDF in the delivery folder still says “Main entrance.” Replace the outdated export with one generated from the approved version and repeat the PDF check. Keep superseded files out of the delivery selection without deleting the project record indiscriminately.',
        'This checklist does not verify cloud version history or sharing permissions. If delivery uses a shared link, confirm the intended file and recipient access through the client’s approved process. Do not assume that cleaning a downloaded copy changes the history or access settings of the original online document.'
      ]
    },
    {
      heading: '6. Describe what was checked without overstating it',
      body: [
        'Send a short handoff note naming the exact files, their purpose and any remaining limits. Keep “wording approved,” “review material checked” and “PDF inspected” as separate statements. If a required check was unavailable, say which one and who needs to perform it before broader sharing.',
        'Hypothetical handoff note: “The package contains workshop-info_v07_delivery.docx and its reading PDF. The agreed entrance wording is in both. I reviewed tracked changes and comments, checked the selected Document Inspector categories in the Word copy, and reopened both files. Cloud version history and access permissions were not assessed in this file review.”',
        'Do not describe a file as anonymous, fully sanitized or safe for unrestricted publication based on these steps alone. The body text itself may identify people, and the client may have additional review requirements. A precise completion note is more useful than an absolute assurance.'
      ]
    },
    {
      heading: 'Copy this document-delivery checklist',
      body: [
        'Recipient and purpose: [who needs what]. Required formats: [review DOCX, clean DOCX, PDF or other]. Source version: [file and date]. Working original preserved at: [approved location]. Delivery filenames: [exact names]. Unresolved decisions: [question, owner and status].',
        'Editorial check: [all relevant reviewers and markup shown; revisions accepted or rejected against agreed wording; continuous read completed]. Comments: [decisions recorded; delivery-copy comments checked separately]. Inspection: [application and version; categories checked; findings; removals; reinspection result; unavailable checks].',
        'Final artifact check: [saved, closed and reopened; wording, layout and properties reviewed]. Separate export: [exact PDF and checks, if requested]. Sharing review: [approved process or not assessed]. Handoff status: [ready for the named recipient or awaiting a specific decision].'
      ]
    }
  ]
};
