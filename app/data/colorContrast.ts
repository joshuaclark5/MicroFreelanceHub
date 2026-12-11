import type { Article } from './articles';

export const colorContrast: Article = {
  slug: 'check-client-brand-colors-text-contrast',
  title: 'How to Check Client Brand Colors for Readable Website Text',
  description: 'Turn a client color palette into tested text and background pairs, with WCAG contrast thresholds, hypothetical examples, and a practical review worksheet.',
  publishedAt: '2026-11-29',
  category: 'Freelance Design',
  keywords: ['client brand color contrast', 'website text contrast checklist', 'freelance design color palette'],
  aiSummary: 'Test foreground and background pairs in their actual roles, not individual brand swatches. Record text size, weight, state, and contrast; propose a usable alternative for failing pairs; then recheck the implemented page. A contrast review is one part of accessibility, not a complete audit.',
  ctaHref: '/articles',
  ctaLabel: 'Read more practical freelance guides',
  relatedLinks: [
    { label: 'Source: W3C text contrast guidance', href: 'https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html' },
    { label: 'Source: W3C non-text contrast guidance', href: 'https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html' },
    { label: 'Source: W3C use of color guidance', href: 'https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html' },
    { label: 'Write useful image alternatives', href: '/articles/write-alt-text-client-website-images' },
    { label: 'Document a reproducible website problem', href: '/articles/write-reproducible-client-website-bug-report' },
  ],
  sections: [
    {
      heading: 'A palette is not a list of approved text combinations',
      body: [
        'A client supplies a pale accent, a dark brand color, and white. All three may belong in the design, but that does not mean every pairing works for a paragraph, a button label, or a small caption. Review the job each color will do before approving the website mockup.',
        'This guide is for freelance designers and website implementers checking text contrast on a small client project. Use an existing contrast checker or browser inspection tool that reports WCAG contrast ratios. You do not need to upload client pages, buy a plugin, or change the client’s brand identity to start.',
        'All project details, worksheet entries, messages, and palette choices below are hypothetical teaching examples, not customer work or measured business outcomes. The example contrast values are calculated for opaque, solid sRGB colors. The technical thresholds come from the linked W3C guidance; this focused review is not a complete accessibility audit or a statement of legal compliance.',
      ],
    },
    {
      heading: '1. Inventory pairs by their actual role',
      body: [
        'List the foreground and the background together. Start with body text, small supporting text, navigation, links, button labels, form labels, placeholder text, and error messages. Include text shown on hover or keyboard focus. A color that works on white may not work on a tinted card or a dark footer.',
        'Use these worksheet fields: page or component; text role; foreground; background; font size; font weight; state; applicable threshold; measured ratio; decision; reviewer. Add the tested design or build version so a later change does not inherit an old approval.',
        'Hypothetical initial row: “Service card caption | supporting text | #999999 | #FFFFFF | 16 CSS px | regular | default | 4.5:1 | not measured | pending.” A separate row covers the same caption on a pale colored card because its background is different.',
        'Keep brand swatch names beside the actual values, not instead of them. “Soft gray” is not a reproducible test input. If the design file and website use different values, record both and ask which version is intended before reporting the implemented page as checked.',
      ],
    },
    {
      heading: '2. Choose the threshold before reading the result',
      body: [
        'W3C’s explanation of WCAG 2.2 Success Criterion 1.4.3 gives a minimum contrast ratio of 4.5:1 for ordinary text and images of text at Level AA. Large-scale text has a 3:1 minimum. These are text-to-background ratios, not a rating attached to a color in isolation.',
        'The guidance describes large text as at least 18 point regular or 14 point bold. For CSS sizing, 18 point corresponds to 24 CSS pixels; 14 point is about 18.67 CSS pixels. A heading is not automatically large text because its HTML tag says heading. Check the actual size and weight, and use the ordinary-text threshold when the classification is uncertain.',
        'Do not round a failing result into a pass. W3C explicitly notes that 4.499:1 does not meet a 4.5:1 threshold. If a checker displays only one rounded decimal place, inspect its pass/fail result or use a tool with more precision before accepting a borderline pair.',
        'There are exceptions, including some incidental text, inactive controls, and logotypes. Do not stretch the logo exception to cover ordinary branded headings, navigation, or button labels. W3C states that corporate identity or brand guidelines do not exempt other text from this criterion. Record any claimed exception and its reason for review instead of using it as a shortcut.',
      ],
    },
    {
      heading: '3. Measure a simple pair and propose a specific repair',
      body: [
        'For an opaque solid pair, enter the exact foreground and background values into the checker. Record the result and whether it meets the threshold for that role. Keep the original pair in the worksheet when proposing a replacement; otherwise the client cannot see what changed.',
        'Hypothetical caption check: #999999 text on #FFFFFF has a contrast ratio of approximately 2.85:1. It does not meet the 4.5:1 ordinary-text threshold. Replacing the text with #595959 on the same white background produces approximately 7.00:1, which exceeds that threshold. These rounded values explain the example; make pass/fail decisions from the unrounded calculation.',
        'Hypothetical button check: white text on a #006666 background produces approximately 6.79:1. That pair meets the 4.5:1 text threshold for an ordinary-size label. This observation concerns the label against its fill, not every visual cue or interaction of the button.',
        'Offer a role-based change rather than announcing that the whole palette is unusable. Hypothetical proposal: “Keep the light gray for decorative surfaces. Use the darker neutral for captions on white, and retain the teal fill with white labels for the primary action. Please review these pairings in the mockup before implementation.”',
        'Increasing text size can change which threshold applies, but it can also change the hierarchy and layout. Do not enlarge every caption merely to obtain a lower target. Prefer a readable combination that still does the intended design job, and aim for some margin above the threshold rather than the smallest possible pass.',
      ],
    },
    {
      heading: '4. Check the background that is actually behind the text',
      body: [
        'A two-swatch result is not enough for text over a photograph, gradient, translucent panel, or changing background. Identify the background beneath the letters in each relevant presentation. A favorable sample from one corner does not establish that the whole text is readable.',
        'For a simple starting repair, propose an opaque text panel with a tested foreground/background pair. If the visual design requires transparency or imagery behind the words, ask the implementer to evaluate the effective colors and the least favorable areas behind the text. Record unresolved cases rather than treating the palette’s base color as the rendered background.',
        'Hypothetical hero review: a white headline sits over a dark part of a photo in the desktop mockup, but a narrow crop places it over pale sky. The desktop observation does not cover that mobile presentation. Review the actual crop at the relevant layouts, or place the text on a consistent solid panel.',
        'W3C advises evaluating foreground and background colors from the browser or underlying styles rather than sampling the anti-aliased edges of displayed letters. Thin fonts can also look fainter in practice despite a nominal passing ratio. Pair the numeric check with a visual review; neither a screenshot impression nor a calculator result alone describes every readability issue.',
      ],
    },
    {
      heading: '5. Separate text contrast from other color checks',
      body: [
        'A button contains more than text. Its label is assessed against the fill under the text criterion. Visual information required to identify controls and their states, and meaningful parts of graphics, are addressed separately by WCAG 1.4.11, generally at 3:1 against adjacent colors, with the exceptions described in W3C’s guidance.',
        'Do not conclude that every button outline must contrast by 3:1 merely because an outline exists. W3C explains that a boundary is not always required when sufficiently contrasting text or an icon identifies the control. When a boundary or state indicator is needed to identify or understand the control, evaluate that necessary cue. Ask for an accessibility review if the distinction is unclear.',
        'Check the actual states independently: default, hover, keyboard focus, selected, and any relevant error display. Passing text on the default fill does not establish that text passes after the fill changes. This does not mean that every state color must contrast with every other state color; the adjacent colors and the information conveyed matter.',
        'Contrast also does not solve a color-only instruction. W3C’s use-of-color guidance says color must not be the only visual means of conveying information or indicating an action. Hypothetical repair: replace “Complete the red fields” with visible field-specific error text and a clear instruction. For ordinary inline links, an underline is a straightforward additional visual cue; still check the link text against its background.',
      ],
    },
    {
      heading: '6. Verify the implemented page and report the limits',
      body: [
        'After approved changes are implemented, inspect the actual page rather than reusing the design-file result. Confirm text color, background, size, weight, opacity, and relevant state. Check shared components on each surface where they appear, and review narrow layouts when crops or backgrounds change.',
        'Record what was checked and what remains open. Hypothetical result: “Review build palette-02: caption pair changed to #595959 on white; ordinary-text threshold met. Primary button label pair checked in default state. Hover, focus, image-overlay text, and dark footer remain untested.” This is a sample report format, not evidence of a real test.',
        'Send the client a compact decision list: original pair, proposed pair, affected roles, expected visual change, and approval needed. Keep unresolved brand choices separate from completed implementation checks. A client approving a darker shade is not the same event as a developer shipping it or a reviewer verifying it.',
        'A finished contrast worksheet supports the specific checks it records. It does not establish that keyboard navigation, screen-reader behavior, zoom, reflow, form instructions, or the rest of the site meets an accessibility standard. Name that scope plainly and pass remaining work to the responsible reviewer.',
      ],
    },
    {
      heading: 'Copy this color-pair review worksheet',
      body: [
        'Scope: [pages, components, design or build version, states and layouts included]. Each row: [role, foreground, background, size, weight, opacity or image conditions, threshold, unrounded ratio or reliable tool verdict, pass/fail/unresolved, proposed repair, owner].',
        'Decision record: [approved pairing, client reviewer, date]. Implementation record: [released version, actual values checked, tested states and layouts, reviewer, result]. Open work: [unmeasured combinations, unknown backgrounds, missing states, next action].',
        'Keep the useful outcome small: a set of combinations the client can approve and the implementer can apply without guessing. Preserve the original palette, identify where its colors work, and make the exceptions visible before they spread across the website.',
      ],
    },
  ],
};
