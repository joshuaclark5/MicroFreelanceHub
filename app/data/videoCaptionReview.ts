import type { Article } from './articles';

export const videoCaptionReview: Article = {
  slug: 'review-captions-client-video',
  title: 'How to Review Captions for a Client Video Before Handoff',
  description: 'Check a client video’s captions for accurate words, meaningful sounds, timing and player display. Includes hypothetical corrections and a reusable review worksheet.',
  publishedAt: '2026-12-04',
  category: 'Freelance Video Projects',
  keywords: ['client video caption review', 'freelance video captions checklist', 'review automatic captions'],
  aiSummary: 'Review captions against the final video, correct meaning-changing transcription errors, identify speakers and relevant sounds, check timing at normal speed, and test the exported track in its intended player. Record unresolved audio and the exact reviewed versions instead of treating automatic captions as finished.',
  ctaHref: '/articles',
  ctaLabel: 'Read more practical freelance guides',
  relatedLinks: [
    { label: 'Source: W3C captions and subtitles guidance', href: 'https://www.w3.org/WAI/media/av/captions/' },
    { label: 'Write a useful client handoff guide', href: '/articles/freelance-client-handoff-guide-template' },
    { label: 'Estimate the hours behind a freelance deliverable', href: '/articles/estimate-freelance-project-hours' },
  ],
  sections: [
    {
      heading: 'Treat automatic captions as a draft, not a finished deliverable',
      body: [
        'A video export can look polished while its captions misstate a number, omit a negative or attach a sentence to the wrong speaker. For a freelance editor, reviewing the text is part of checking what the audience actually receives, not just whether a caption file exists.',
        'W3C’s captions guidance describes captions as synchronized text for speech and the non-speech audio information needed to understand the content. It also explains that automatic captions need accuracy verification and often significant editing. Use generated text as a starting point, then compare it with the actual soundtrack.',
        'All video names, dialogue, timings, correction records and client messages below are hypothetical teaching examples, not completed client work or measured results. The running example is a fictional 90-second studio-tour video. This is a focused caption-review workflow, not a complete accessibility audit or a certification of the finished video.',
      ],
    },
    {
      heading: '1. Freeze the video version and agree on the caption deliverable',
      body: [
        'Ask which cut is ready for review. Record its filename, duration and revision alongside the language and intended destination. Captions aligned to yesterday’s edit may no longer match today’s introduction. If the edit changes after review, treat the affected text and timing as needing another check.',
        'Hypothetical review record: “studio-tour_v04.mp4; 90 seconds; English audio; English selectable captions; review in the client’s website player.” Keep the original automatic track and save corrections as a new version, such as studio-tour_v04_en_review02.vtt. A filename is an organizational aid, not proof that the files match; play them together.',
        'Confirm the destination’s supported caption formats and upload procedure before exporting. W3C identifies WebVTT, SRT and TTML as caption formats; that does not establish which one a particular client platform accepts. Check that platform’s current documentation rather than changing the extension on a file.',
        'Also distinguish selectable captions from text burned into the picture. W3C calls captions that viewers can show or hide closed captions, and captions always displayed open captions. Ask which is needed for each destination. Do not promise that one delivery will work identically on a website, a social upload and every mobile player.',
      ],
    },
    {
      heading: '2. Correct the words against the soundtrack',
      body: [
        'Listen through the complete video while following the captions. Pause and replay uncertain passages. Check names, product terms, numbers, units and negative words deliberately; a plausible-looking sentence can still reverse the speaker’s meaning. A supplied script helps with spelling, but the spoken recording remains the thing you are captioning.',
        'Hypothetical correction: at 00:18, the audio says “This room is not open on Mondays,” while the draft reads “This room is now open on Mondays.” Change “now” to “not” and replay the whole sentence. Do not improve the line into a different opening-hours policy or infer which other days the studio operates.',
        'Hypothetical number check: the recording says “Choose tray fifteen,” but the draft says “Choose tray fifty.” Replay the word and consult the approved terminology list if available. If the audio remains ambiguous, record the time and ask the responsible person to resolve it. Do not choose whichever number seems more likely.',
        'Keep a short correction log: time range, draft text, confirmed audio, proposed correction and status. Distinguish a transcription error from a factual error in the video. If the speaker gives an outdated address, quietly changing only the captions leaves two conflicting messages; flag the recording for an editorial decision.',
      ],
    },
    {
      heading: '3. Include the sounds and speaker changes that carry meaning',
      body: [
        'A speech-only transcript can miss information the audience needs. W3C’s definition includes non-speech audio that is necessary to understand the content. Review whether a sound explains a reaction, signals an event or changes the meaning of the scene. Do not fill every silence with decorative descriptions.',
        'Hypothetical scene: a door buzzer sounds, the presenter stops speaking and says “That means our visitor has arrived.” A concise “[door buzzer]” cue can make that exchange understandable without hearing it. By contrast, an incidental chair squeak with no relevance to the message need not become a distracting running commentary.',
        'Identify a speaker when the source of a line would otherwise be unclear. Hypothetical example: an off-screen assistant says “The blue tray is ready.” A label such as “Assistant: The blue tray is ready” can help distinguish that voice from the presenter. Use an approved role or name; do not invent an identity from the sound of a voice.',
        'Describe what you can establish from the recording. If music matters to the scene, use a short relevant description rather than guessing the artist, instrument or emotion. Ask for clarification where the audio is unclear. Keep those open questions in the review log instead of publishing confident but unsupported labels.',
      ],
    },
    {
      heading: '4. Review timing and line breaks at normal playback speed',
      body: [
        'A correct sentence is not useful if it appears after the speaker has moved on. Watch the video at its intended playback speed with captions on. Check when each cue appears and disappears, whether the text follows the corresponding speech or sound, and whether a viewer has a practical opportunity to read it.',
        'Hypothetical timing issue: the presenter speaks from 00:12 to 00:15, but the cue appears from 00:15 to 00:18 over the next person’s response. Move the cue to match its own speech, then replay the transition. These times illustrate a mismatch; they are not a universal duration rule for captions.',
        'Break long text at sensible phrase boundaries and inspect the result in the player. A caption split between “not” and “included” can be awkward to read, especially if the words appear in different cues. Prefer a complete thought where timing allows, without removing a qualification merely to shorten the text.',
        'Do not solve an overloaded cue by making the font tiny or displaying a whole paragraph at once. Revisit segmentation and the delivery requirements. If the recording is unusually dense or overlapping speech remains hard to follow, flag the limitation for the editor. Playback speed, reading rate and line-length targets should follow the agreed destination or editorial specification, not a number invented during review.',
      ],
    },
    {
      heading: '5. Test the exported track in the intended player',
      body: [
        'Export the agreed format, attach it to the matching video in an authorized review environment and watch the actual result. An editor’s preview does not establish that the destination loads the file, labels the language correctly or displays punctuation and line breaks as expected.',
        'For selectable captions, turn the track on and off and confirm the intended language is available. Play from the beginning, seek to the middle and inspect the closing lines. Then do a complete playback pass so that a few successful samples are not mistaken for review of the entire video.',
        'Check a small-screen view as well as the ordinary desktop view. Look for captions obscuring a name label, a demonstrated control or other important visual information. W3C notes that caption styling and positioning support varies across browsers and media players, so verify the destination instead of assuming positioning from the editing tool will carry over.',
        'Hypothetical finding: “At 00:42 in the website review player, the caption covers the tray label being discussed at the tested phone width. Text and timing are correct; presentation needs adjustment.” Record the player, browser, viewport and version. Retest after the chosen fix rather than marking the issue resolved when a setting is merely changed.',
      ],
    },
    {
      heading: '6. Separate caption completion from unresolved video issues',
      body: [
        'Use clear statuses: corrected and replayed, awaiting audio clarification, awaiting edit, destination not tested, and checked in the named player. A file that exports successfully is not the same as an accurate track, and an accurate local track is not proof of a public upload.',
        'If the video communicates essential information only visually, note that as a separate accessibility question. Captioning the soundtrack does not by itself provide a description of visual content. Likewise, a plain transcript is a separate reading format, not evidence that synchronized captions display correctly.',
        'Hypothetical client note: “English captions review02 were checked against studio-tour_v04 in the website review player on desktop and phone-width views. The Monday opening-hours transcription was corrected. The unclear tray number at 00:31 remains awaiting confirmation; this package is not marked ready to publish. No public upload was performed.”',
        'After an unresolved item is answered, update the track, replay the affected passage and check its neighboring transition. If the video cut itself changes, reassess the timing throughout the changed portion. Deliver the final video identifier, caption file, review log and any remaining limits together.',
      ],
    },
    {
      heading: 'Copy this caption-review worksheet',
      body: [
        'Package: [video filename and revision] | [duration] | [spoken language] | [caption language] | [selectable or burned-in] | [destination] | [required file format]. Keep the original track separate from the corrected export.',
        'Correction row: [time range] | [draft text or missing sound] | [what the recording establishes] | [proposed correction] | [person needed for clarification] | [status] | [replayed against which version].',
        'Playback check: [complete video reviewed] | [speech, meaningful sounds and speakers checked] | [timing and line breaks checked] | [track loaded in intended player] | [desktop and small-screen environment] | [obscured visual information] | [unresolved items].',
        'Handoff: [matching video and caption filenames] | [reviewed version and date] | [destination actually tested] | [remaining decisions] | [person responsible for upload] | [public verification status]. The useful outcome is a traceable, checked caption track, not a vague claim that the video has been made accessible.',
      ],
    },
  ],
};
