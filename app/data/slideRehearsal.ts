import type { Article } from './articles';

export const slideRehearsal: Article = {
  slug: 'rehearse-client-slide-deck',
  title: 'How to Rehearse a Client Slide Deck Before Handoff',
  description: 'Run a practical slide-deck rehearsal: time the talk, check the audience view, test media and recovery, and leave the presenter a usable cue sheet.',
  publishedAt: '2026-12-10',
  category: 'Freelance Delivery',
  keywords: ['client slide deck rehearsal', 'presentation handoff checklist', 'freelance presentation designer', 'presentation run sheet'],
  aiSummary: 'Rehearse the delivered slide deck as a live talk, not just a sequence of attractive slides. Agree on the viewing setup, test audience and presenter views separately, time complete sections, practice a media fallback, and record exactly what was tested and what remains open.',
  ctaHref: '/articles',
  ctaLabel: 'Read more practical freelance guides',
  relatedLinks: [
    { label: 'Source: Google Slides presentation controls', href: 'https://support.google.com/docs/answer/1696787?hl=en' },
    { label: 'Write a usable client handoff guide', href: '/articles/freelance-client-handoff-guide-template' },
    { label: 'Check percentages in a client report', href: '/articles/check-percentages-client-report' },
    { label: 'Review captions for client video', href: '/articles/review-captions-client-video' },
  ],
  sections: [
    {
      heading: 'A finished deck still needs a rehearsal',
      body: [
        'The slide looks right in the editor. Then the presenter opens the slideshow, a video needs another sign-in, the speaker notes appear on the shared screen, and the final recommendation arrives after the allotted time. A rehearsal gives you a chance to find those problems while there is still time to change the delivery.',
        'This guide is for freelancers designing or assembling a presentation that someone else will give. The output is a tested deck and a short run sheet, not a new presentation platform. Use the client-approved tools already available. A rehearsal is not a substitute for fact-checking, accessibility review or permission to distribute the material.',
        'Every project, timing, filename, message and scenario below is hypothetical. The running example is a fictional community-garden briefing: eight slides, a short demonstration clip and a request for a decision about the next volunteer session. These are teaching examples, not a customer story or evidence of business results.',
      ],
    },
    {
      heading: '1. Define the actual presenting setup',
      body: [
        'Ask who will speak, who will advance the slides, how much time is available, and whether questions are included in that time. Record the presentation application, browser if relevant, computer, display arrangement and meeting platform. A deck that opens on your laptop has not yet been tested in the presenter’s setup.',
        'Hypothetical brief: “Ten minutes total: eight minutes for the briefing and two for questions. The coordinator speaks and advances slides on their laptop. Attendees see a shared slideshow window. A second display is available during rehearsal; the venue projector has not yet been tested.” This separates known conditions from assumptions.',
        'Confirm which file or link is the delivery version. Give the rehearsal a stable version name and record the review date. If someone edits the deck afterward, list the affected slides and repeat their checks. Do not quietly replace the rehearsed file with a different export.',
        'Agree on a small test scope before opening the call: complete spoken run, audience-view check, clip playback, return from a question and fallback. Do not broaden a design handoff into live event support without discussing who owns that work. If the actual presenter or equipment is unavailable, report a designer-only check and keep the missing rehearsal visible.',
      ],
    },
    {
      heading: '2. Check what the audience sees, not just your editor',
      body: [
        'Open the actual slideshow and inspect it from the audience’s side. In a remote rehearsal, ask an authorized colleague or the client to confirm the shared view, or use a client-approved second device. Check the first slide, a dense slide, the video slide and the closing slide. Do not expose unrelated windows, notifications or private project material during screen sharing.',
        'Check that speaker notes, upcoming slides and editing controls stay out of the audience view. Notes are a working aid, not a security boundary: also review what is included in the file you deliver. Put confidential internal discussion somewhere appropriate rather than relying on a presentation window to conceal it.',
        'Google’s presentation documentation distinguishes slideshow and presenter controls. It also says its multi-monitor presentation options require a computer, Chrome and at least one extra monitor; those display options clear when the presentation reloads. If this is the client’s setup, repeat the display selection after a reload instead of assuming the previous choice persisted. Other applications need their own verified workflow.',
        'Hypothetical check record: “Laptop plus external monitor; slideshow shared, notes visible only to presenter; opening and closing slides checked from attendee view. After reload, display selection repeated and checked again.” If you can only inspect your own screen, write that limitation rather than recording an audience-view pass.',
      ],
    },
    {
      heading: '3. Turn speaker notes into cues',
      body: [
        'Ask the presenter what they need to remember at each transition. Useful notes can state the slide’s purpose, one verified point, an action cue and the bridge to the next slide. A pasted essay may be harder to use than a short sequence of reminders, especially when the presenter needs to watch the audience.',
        'Hypothetical notes for slide four: “Purpose: explain the two session options. Point: both options use the same volunteer group. Action: pause while attendees compare the dates. Transition: next, show the equipment each option needs.” These are invented project details and must not be reused as facts about a real event.',
        'Keep spoken claims aligned with the visible slide. If a chart shows a limited period, put that qualification in the cue rather than letting the speaker imply a general trend. Label provisional figures and unresolved facts. A smooth rehearsal does not make an unsupported claim accurate.',
        'Use explicit action cues such as “play clip,” “pause for question” or “advance after comparison.” Review the cues with the actual speaker. Do not add elaborate instructions they have never agreed to follow, and do not treat your silent read-through as their spoken rehearsal.',
      ],
    },
    {
      heading: '4. Time the complete talk and choose cuts deliberately',
      body: [
        'Start a timer and speak the talk aloud at a comfortable pace. Include transitions, clip playback, pauses and the closing request. Record elapsed time at section boundaries rather than estimating the whole presentation from slide count. Different slides can require very different amounts of explanation.',
        'Hypothetical eight-minute speaking plan: opening, 45 seconds; context, 90 seconds; options, 120 seconds; demonstration, 75 seconds including the clip; recommendation, 90 seconds; closing request, 60 seconds. The total is 480 seconds, or eight minutes, leaving the separately planned two minutes for questions.',
        'Suppose the hypothetical spoken run takes nine minutes and fifteen seconds. That is 75 seconds over the speaking allocation. Do not simply tell the presenter to speak faster. Decide which explanation can be shortened, which detail belongs in an appendix and whether the demonstration can be simplified. Preserve the qualifications needed to understand the recommendation.',
        'Rehearse the revised sequence again. A planned cut of 75 seconds is not evidence that the next run fits. Record both actual timings and the file version. If the talk still runs long, ask the meeting owner to choose between less content and more time; do not hide the mismatch by excluding pauses from the stopwatch.',
      ],
    },
    {
      heading: '5. Test media, then practice without it',
      body: [
        'Play every required clip or audio segment in the presenting setup, from the beginning to the intended stopping point. Confirm that the audience can hear what they need, that captions or other agreed alternatives are available, and that the presenter knows how to stop playback and return to the slides. A thumbnail is not a playback test.',
        'Record dependencies: a network connection, a particular account, a linked file or permission to access an external service. Have the authorized presenter check access themselves; do not request their password or copy private material to a public link to make the rehearsal easier.',
        'Prepare a fallback the presenter can actually deliver. Hypothetical fallback: “If the 30-second equipment demonstration does not play, show the approved still image and explain the three steps from the notes.” Use an image and wording you are allowed to share. Test that the alternative conveys the essential information rather than merely filling the silence.',
        'A PDF can be a useful static backup, but do not assume it preserves playback, animation or all presentation behavior. Open the exported file and inspect the relevant pages. If the demonstration depends on motion that the still image cannot explain, record that limitation and agree on another plan before delivery.',
        'Practice the failure path once: skip the clip, give the fallback explanation, then continue to the recommendation. Note the resulting duration. This is a rehearsal of the alternative, not proof that the real venue’s connection or sound system will work.',
      ],
    },
    {
      heading: '6. Rehearse interruptions and the final decision',
      body: [
        'Ask a deliberate question midway through the run: “Can we return to the options slide?” Have the presenter navigate back, answer and resume the intended sequence. Check the route to any appendix and the route back. The useful test is whether the speaker can recover without searching through the whole deck.',
        'Google documents a slide-number shortcut in presentation mode: type the slide number and press Enter. For example, 7 followed by Enter goes to slide seven. Verify the shortcut in the actual application and input context before putting it on the run sheet; do not assume every presentation tool handles keys the same way.',
        'End with the actual request, not only a decorative thank-you slide. Hypothetical closing cue: “Which session date should we prepare for, and who will confirm the equipment list?” Make the owner and next action clear without suggesting that silence counts as agreement.',
        'Ask the presenter to explain the closing request without reading it verbatim. If they cannot tell what response they need, revise the slide or cue together. Separate a presentation-design issue from a decision the client still needs to make.',
      ],
    },
    {
      heading: 'Copy this rehearsal run sheet',
      body: [
        'Use these fields in a plain document: deck filename or approved link; version and review date; presenter and slide operator; application and device; audience-view method; speaking allocation and question allocation; section targets and actual elapsed times; media dependencies; fallback instructions; navigation cues; unresolved items; owner and next check.',
        'Hypothetical completed row: “Slide five — equipment demonstration; start near 4:15; allow 75 seconds including a 30-second clip; operator is the presenter; if playback fails, use the approved still and three-step explanation; then continue to the recommendation. Clip checked in the rehearsal call; venue audio not checked.”',
        'Hypothetical delivery note: “Version v04 completed an eight-minute spoken rehearsal in the agreed laptop and meeting setup. Audience view, notes separation and the no-video fallback were checked. The venue projector and room audio remain untested; the event coordinator owns that check. If the clip or slide order changes, repeat the affected rehearsal steps.”',
        'Keep “checked,” “not checked” and “needs a decision” distinct. Deliver the deck, the tested static backup if one was agreed, and the run sheet through the approved project location. A helpful handoff tells the presenter how to use the work and where uncertainty remains, without pretending a rehearsal can predict every live-event problem.',
      ],
    },
  ],
};
