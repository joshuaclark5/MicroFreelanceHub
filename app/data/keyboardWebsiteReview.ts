import type { Article } from './articles';

export const keyboardWebsiteReview: Article = {
  slug: 'check-client-website-keyboard-navigation',
  title: 'How to Check a Client Website Without Using a Mouse',
  description: 'Run a focused keyboard review of a client website: follow a real task, check visible focus and menus, identify traps, and give the developer a reproducible finding.',
  publishedAt: '2026-12-02',
  category: 'Freelance Website Projects',
  keywords: ['client website keyboard review', 'keyboard navigation checklist', 'freelance website accessibility checks'],
  aiSummary: 'Choose an authorized task and review version, navigate with the keyboard, record where focus goes, operate the controls and confirm a way out of overlays. Report observed blockers and retest the same path after repair. This is a focused usability check, not a complete accessibility audit.',
  ctaHref: '/articles',
  ctaLabel: 'Read more practical freelance guides',
  relatedLinks: [
    { label: 'Source: W3C keyboard guidance', href: 'https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html' },
    { label: 'Source: W3C no keyboard trap guidance', href: 'https://www.w3.org/WAI/WCAG22/Understanding/no-keyboard-trap.html' },
    { label: 'Source: W3C visible focus guidance', href: 'https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html' },
    { label: 'Write a reproducible website bug report', href: '/articles/write-reproducible-client-website-bug-report' },
    { label: 'Review website text color pairs', href: '/articles/check-client-brand-colors-text-contrast' },
  ],
  sections: [
    {
      heading: 'Review a task, not just a row of links',
      body: [
        'A website can look finished in a screenshot while its navigation cannot be opened without a mouse. A focused keyboard review gives a freelance designer, content editor or developer a practical way to find that kind of obstacle before handing over a page.',
        'Choose one ordinary visitor task: find a service, open its details and reach the contact information. Put the mouse aside for that path. The question is not how many times you can press Tab; it is whether you can complete the task, see where you are and leave every control you enter.',
        'All project names, paths, worksheet entries and results below are hypothetical teaching examples, not client work or tests performed on a real customer website. The running example is a fictional repair studio. Technical principles come from the linked W3C guidance. This small review is not a complete accessibility audit, a screen-reader test or a statement of legal compliance.',
      ],
    },
    {
      heading: '1. Define a safe route and record the environment',
      body: [
        'Agree which website version you may inspect and which actions are allowed. For a public read-only review, stop before submitting a form, booking a slot or changing account data. A preview address is not proof that its buttons are disconnected from real systems. Use a confirmed test environment and synthetic details if submission testing is separately authorized.',
        'Hypothetical task: “On preview review-04, start at /, open the Services navigation, reach /repairs and expand the opening-hours panel. Do not submit the inquiry form.” Record the browser and version, operating system, viewport, zoom, starting address and page version beside the task.',
        'Check the browser and operating-system settings for keyboard navigation. Settings can affect which controls Tab visits, especially on macOS. If a link seems unreachable, confirm the relevant setting using the browser’s own help before diagnosing the site. Keep the setting in the evidence so another reviewer can repeat the check.',
        'Prepare a short worksheet with these fields: task; page version; environment; starting point; key sequence; focused control; expected action; observed result; blocker; evidence; repair owner; retest status. A plain document is enough; no paid audit service is required for this exercise.',
      ],
    },
    {
      heading: '2. Follow focus forward and backward',
      body: [
        'Start from a freshly loaded page and press Tab to move through the usual sequential focus stops. Use Shift+Tab to move backward. Some early stops may be in the browser interface rather than the page. Record when focus enters the document; do not click a later control to skip a difficult part of the route.',
        'At each stop, ask which control will receive the next keyboard action. W3C’s Focus Visible guidance explains that keyboard users need a visible focus indicator and that it must not disappear merely because time passes. The indicator might be an outline, border or another visible treatment; it need not look identical on every website.',
        'Distinguish keyboard focus from a hover effect. Moving the mouse over a link and seeing a color change does not demonstrate that the focused link is visible. If you cannot locate focus, record the last identifiable control and the next key press rather than guessing which invisible element has it.',
        'Hypothetical observation: “After the logo link, one Tab press moves to Services. Its border stays visible while I pause. The following Tab reaches Contact; Shift+Tab returns to Services.” A separate finding would be: “The focus indicator disappears on Services, although Enter opens the menu.” These describe different properties: reaching a control, seeing focus and operating it.',
        'Look for an order that supports the task and for focused controls hidden behind an overlay or fixed header. Paragraphs and ordinary headings do not normally need their own Tab stops. A page is not defective merely because Tab skips noninteractive text.',
      ],
    },
    {
      heading: '3. Operate the controls instead of only reaching them',
      body: [
        'Activate a focused link with Enter. Standard buttons commonly respond to Enter and Space. Select controls, radio groups, tabs and other composite widgets may use arrow keys internally, so Tab is not a universal command for every item. Follow the control’s documented keyboard behavior and record which keys you actually tried.',
        'W3C’s Keyboard guidance focuses on whether functionality can be operated through a keyboard interface. It does not mean that every pointer target must be a separate Tab stop when an equivalent keyboard route provides the same functionality. Look for that route before turning a missing stop into a conformance claim.',
        'Hypothetical menu check: focus Services, press Enter, identify the newly available Repair service link, open it and confirm the destination heading. Record both the menu opening and the destination. A visible dropdown alone does not show that its links are reachable.',
        'For an expandable information panel, check that the control can open and close it and that the expected information is actually displayed. For an authorized form review, inspect whether you can reach and edit fields, but stop at the agreed boundary. Do not press Enter in a live form simply to see what happens; it may submit.',
        'If a control works only after a mouse click, document that difference as an observation. Do not repair the site by adding keyboard handlers at random: the implementer should choose appropriate native controls or an established accessible interaction pattern.',
      ],
    },
    {
      heading: '4. Check the way out of menus and dialogs',
      body: [
        'Entering a component is only half the check. Try leaving it with its intended keyboard controls. For a menu or dialog, inspect the documented dismissal behavior, test Escape where appropriate, and look for a keyboard-operable Close or Cancel control. Record where focus lands after dismissal and whether the visitor can continue the task.',
        'W3C’s No Keyboard Trap guidance distinguishes an actual trap from intentional containment. A modal dialog may keep Tab cycling among its controls while it is open. That alone is not a failure if the user can dismiss it or otherwise leave using the keyboard. A nonstandard exit method needs an explanation available to the user.',
        'Hypothetical acceptable result: “The information dialog cycles through its own controls. Escape dismisses it, focus returns to the Information button, and Tab continues to the next page link.” This is an example of a useful result to record, not a statement that Escape is required for every component.',
        'Hypothetical blocker: “After opening the information dialog, Tab and Shift+Tab cycle inside it. Escape does nothing; the visible Close icon cannot be reached by keyboard; no exit instruction is provided. The task cannot continue without a pointer.” Record the tried keys and stop. Closing the browser tab is a way to end your test, not evidence that the website offers a usable exit.',
      ],
    },
    {
      heading: '5. Separate findings from untested coverage',
      body: [
        'Give each issue one title, a short repeatable key sequence and an observed consequence. Keep “cannot open menu,” “cannot see focus” and “cannot leave dialog” separate when they have different causes or repair owners. Include a screenshot with the relevant control identified, but remember that a static image cannot establish the full interaction.',
        'Hypothetical finding: “Services menu does not open from the keyboard on review-04. Start at /, Tab to Services, press Enter, then Space. Neither opens the submenu; clicking opens it. Repair-service navigation is blocked on this tested route. Browser, operating system and navigation setting recorded in the worksheet.”',
        'Use statuses such as observed working, issue found, not tested and blocked by environment. If the browser setting remains unresolved or the preview is inaccessible, say so. Do not turn an incomplete attempt into either a pass or a confirmed website defect.',
        'A successful keyboard path does not establish that labels are announced correctly by a screen reader, that every page is accessible or that all device combinations work. Likewise, an automated scan is not a substitute for operating the chosen task. List the pages and states actually reviewed and the areas outside this check.',
      ],
    },
    {
      heading: '6. Retest the original task after the repair',
      body: [
        'Identify the repaired version and repeat the original key sequence in the recorded environment. Confirm the destination or expanded content, not only that a focus ring now appears. If the change affects a shared menu, check one other agreed page using that same menu and record the bounded coverage.',
        'Hypothetical retest: “On review-05, Services opens with Enter, the Repair service link is reachable, and activation opens /repairs with the expected heading. Escape closes the menu and focus remains on its trigger. Inquiry submission and screen-reader behavior were not tested.”',
        'Keep preview and production results separate. A repaired preview is ready for release review; it is not proof that the public site has changed. If public verification is in scope, repeat the same safe route after publication and record the public address, version evidence and actual result.',
      ],
    },
    {
      heading: 'Copy this keyboard-review handoff',
      body: [
        'Scope: [task, start URL, permitted actions, excluded actions, page version]. Environment: [browser and version, operating system, keyboard-navigation setting, viewport, zoom]. Route: [keys pressed, control reached, visible focus, action result, way out].',
        'Finding: [one symptom, expected behavior, actual behavior, task impact, reviewed evidence, owner]. Retest: [repaired version, original sequence repeated, adjacent check, actual outcome, remaining limits, preview or public site].',
        'Hypothetical client note: “The read-only repair-information route has been checked with a keyboard on review-05. The previously reported Services-menu issue did not recur in the recorded environment. Form submission, other pages and assistive-technology combinations remain outside this review. Public-release verification is still pending.”',
        'The useful deliverable is a small set of reproducible observations with clear limits. It should let a developer fix the obstacle and let the next reviewer confirm that the visitor can complete the task without picking up the mouse.',
      ],
    },
  ],
};
