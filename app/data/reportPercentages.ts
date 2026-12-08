import type { Article } from './articles';

export const reportPercentages: Article = {
  slug: 'check-percentages-client-report',
  title: 'How to Check Percentages Before Sending a Client Report',
  description: 'Check denominators, percentage-point changes, combined rates and rounding in a client report. Includes worked hypothetical examples and a reusable calculation log.',
  publishedAt: '2026-12-08',
  category: 'Freelance Reporting',
  keywords: ['client report percentage checklist', 'percentage points vs percent change', 'freelance reporting calculations'],
  aiSummary: 'Tie each percentage to a defined numerator, denominator and time period. Calculate relative change separately from percentage-point change, combine counts rather than averaging unequal groups, and keep a calculation log beside the draft.',
  ctaHref: '/articles',
  ctaLabel: 'Read more practical freelance guides',
  relatedLinks: [
    { label: 'Source: ONS percentages and percentage points', href: 'https://service-manual.ons.gov.uk/content/numbers/percentages' },
    { label: 'Check a client CSV before importing it', href: '/articles/check-client-csv-before-import' },
    { label: 'Turn client interview notes into a service page outline', href: '/articles/turn-client-interview-notes-into-service-page-outline' },
  ],
  sections: [
    {
      heading: 'Start with the counts behind the sentence',
      body: [
        'A polished monthly report can still confuse two different questions: how large a share is, and how much that share changed. A freelance marketer, writer or virtual assistant can catch many of these problems with a small calculation log before the client reviews the draft. You do not need another paid reporting tool; a calculator and the existing source export are enough for this workflow.',
        'All organizations, counts, dates, messages and results below are hypothetical teaching examples. They are not customer data, benchmarks or evidence of a campaign outcome. The running example is a fictional workshop inquiry report. This is an arithmetic and wording check, not an audit of the client’s analytics setup or a statistical assessment of whether a change is meaningful.',
        'Keep the original export unchanged. Work on a copy, and note its filename, export time, reporting timezone and filters. If you cannot establish how a metric was collected, label that uncertainty instead of turning an unexplained dashboard number into a confident claim. Do not upload private exports to a public calculator or share raw personal records with the report.',
      ],
    },
    {
      heading: '1. Define exactly what belongs in the numerator and denominator',
      body: [
        'For a share expressed as a percentage, divide the part by the relevant whole, then multiply by 100. Write both definitions beside the formula. “Completed inquiry forms divided by eligible website sessions” is more useful than “conversion rate,” but only if those are the actual quantities the source records. Keep event counts, unique people and sessions distinct.',
        'Hypothetical calculation: an export shows 24 completed inquiry forms and 800 eligible sessions during November. The calculation is 24 ÷ 800 × 100 = 3%. The safe draft is: “There were 24 completed inquiry forms across 800 eligible sessions, a form-completion rate of 3% under this report’s definition.” It is not “3% of people became customers.” Neither unique people nor customers were measured in those counts.',
        'Ask whether repeated submissions, internal visits and excluded traffic are handled consistently. Do not silently remove rows because they look inconvenient, and do not change a provider’s metric definition to match your preferred calculation. If one person can contribute multiple completions, record that detail; an event-per-session ratio is not automatically a share of unique visitors.',
        'Copyable log fields: metric name; numerator definition and count; denominator definition and count; period and timezone; filters; source export or report location; formula; unrounded result; displayed result; unresolved questions. A missing denominator is a reason to ask for the underlying count, not a reason to infer it from a rounded percentage.',
      ],
    },
    {
      heading: '2. Separate percentage-point change from relative percent change',
      body: [
        'The Office for National Statistics defines a percentage point as the difference between percentages. Its guidance distinguishes a fall from 10% to 9%, which is 1 percentage point, from a fall of 1% of the original value. Use the source linked below when checking that distinction; do not shorten “percentage points” to a percent symbol.',
        'Hypothetical comparison: October had 20 forms across 1,000 eligible sessions, or 2%. November had 24 across 800, or 3%. Subtracting the rates gives 3% − 2% = 1 percentage point. Relative to the October rate, the increase is (3 − 2) ÷ 2 × 100 = 50%. Both descriptions concern the same rate change, but they are not interchangeable.',
        'The number of forms increased by a different amount: (24 − 20) ÷ 20 × 100 = 20%. Sessions fell by (800 − 1,000) ÷ 1,000 × 100 = −20%. A headline saying “inquiries rose 50%” would misdescribe these counts. A clearer sentence is: “The form-completion rate rose from 2% to 3%, an increase of 1 percentage point; completed forms rose from 20 to 24.”',
        'If the earlier value is zero, the usual relative-change formula divides by zero. Do not label a move from zero forms to four forms as a 400% increase. State the counts instead: “Four forms were completed this period, compared with none in the previous period.” If the earlier value is unavailable rather than zero, say that a comparison is unavailable.',
      ],
    },
    {
      heading: '3. Combine the counts instead of averaging unequal groups',
      body: [
        'A simple average of two percentages can answer the wrong question when their denominators differ. To describe the overall share across non-overlapping groups with the same metric definition, add the numerators, add the denominators, and divide those totals. Keep the group breakdown available so the overall result does not hide useful detail.',
        'Hypothetical example: channel A has 10 completed forms across 100 eligible sessions, giving 10%. Channel B has 9 across 900, giving 1%. The simple average of 10% and 1% is 5.5%, but the combined rate is (10 + 9) ÷ (100 + 900) × 100 = 1.9%. Reporting 5.5% as the overall session-based rate would give the smaller channel too much weight.',
        'Before combining, check whether the groups overlap and whether the underlying counts are additive. Do not add monthly unique-person totals and call the result unique people for a quarter if someone may appear in more than one month. Do not combine rates based on sessions with rates based on recipients. Ask for a correctly scoped total or keep the results separate.',
        'An unweighted average may be appropriate if the question deliberately gives each group equal importance. If that is what the client wants, label it as the average of group rates and explain the weighting. Do not substitute it for an overall rate merely because the spreadsheet’s AVERAGE function is convenient.',
      ],
    },
    {
      heading: '4. Check comparability before explaining the movement',
      body: [
        'Put the periods, filters and definitions side by side before writing a trend sentence. Confirm whether both periods are complete, whether they cover comparable activity, and whether collection rules changed. A partial month and a complete month can be described, but the report should not present them as an uncomplicated like-for-like comparison.',
        'Hypothetical finding: the November export excludes internal sessions, while the October export includes them. Record the mismatch and ask the data owner whether a comparable October export is available. If not, show the separate counts with the limitation. Do not quietly treat the mismatch as a campaign improvement or repair production tracking while preparing a report.',
        'Separate an observed movement from an explanation. “The rate rose from 2% to 3%” describes the supplied numbers. “The new headline caused the increase” needs evidence beyond those two totals. Other changes, traffic composition and measurement differences may matter. Record a proposed explanation as a question for further investigation rather than upgrading it into a finding.',
        'Do not use this arithmetic checklist to claim statistical significance. Small counts can produce large relative changes: a hypothetical increase from one form to two forms is 100%, but still only one additional form. Show the counts and ask for appropriate analysis when the client needs a decision that depends on uncertainty, experiment design or representativeness.',
      ],
    },
    {
      heading: '5. Round for reading only after completing the calculation',
      body: [
        'Keep the source counts and unrounded calculation in the working file. Choose display precision for the report, then use it consistently for comparable values. The ONS style guide recommends the same number of decimal places for a sequence of percentages. Avoid giving a tiny or uncertain dataset an appearance of precision with a long decimal tail.',
        'Hypothetical rounding example: 2 forms across 63 sessions gives approximately 3.174603%. Displaying 3.2% to one decimal place is different from changing the stored rate to 3.2% before later calculations. Compute subsequent comparisons from the underlying counts or unrounded values, then round the final result.',
        'For a spreadsheet cell formatted as a percentage, enter a ratio such as =24/800 and let the percentage format display 3%. Multiplying that ratio by 100 and also applying percentage formatting can display 300%. Check the application’s formatting behavior with a known example before copying a formula down a whole report. Inspect the displayed value and the formula, not just one of them.',
        'If rounded category shares total 99.9% or 100.1%, inspect the unrounded total and category definitions before changing any value. Rounding may explain the difference, but overlapping or omitted categories may also be responsible. Do not alter a category’s percentage merely to force a neat total; add a rounding note when it accurately describes the cause.',
      ],
    },
    {
      heading: '6. Review the headline, chart and summary against one calculation log',
      body: [
        'Search the draft for every occurrence of each headline metric, including chart labels, captions, summary bullets and presentation notes. Compare each one with the calculation log. A corrected table does not fix an old headline pasted into a slide. Keep the name of the measured quantity next to the number wherever the surrounding context could be lost.',
        'Hypothetical review message: “I checked the supplied counts and changed ‘inquiries up 50%’ to ‘completion rate up 1 percentage point, from 2% to 3%.’ Completed forms increased from 20 to 24. Please confirm that the eligible-session definition and internal-traffic filter were the same in both exports before I mark the comparison ready.”',
        'Classify each finding as an arithmetic correction, a wording correction or a source question. You can correct a demonstrable arithmetic error in the working copy, but the client’s data owner should resolve missing definitions or contradictory exports. Keep unresolved items visible rather than burying them in a confident executive summary.',
        'Before delivery, record the exact report version, the checks completed and the checks not performed. “Arithmetic and wording checked against the supplied exports” is a narrower and more useful statement than “data verified.” Retain only the working evidence the project actually needs, in its approved location.',
      ],
    },
    {
      heading: 'Copy this percentage-review record',
      body: [
        'Report and version: [filename]. Source: [export identifier and date]. Metric: [plain-language definition]. Numerator: [definition and count]. Denominator: [definition and count]. Period, timezone and filters: [details]. Calculation: [formula]. Unrounded result: [value]. Displayed result: [value and precision].',
        'Comparison: [earlier and later counts]. Change in counts: [absolute and relative change, if defined]. Change in rates: [percentage points; relative rate change only if useful and defined]. Combined groups: [overlap and weighting checks]. Comparability limits: [missing data, changed filters or partial periods].',
        'Draft locations checked: [headline, chart, table and summary]. Corrections: [old wording, replacement and reason]. Source questions: [question and owner]. Status: [ready for review or awaiting a named answer]. Scope of check: [arithmetic and wording, with analytics collection and statistical analysis listed separately if not assessed].',
      ],
    },
  ],
};
