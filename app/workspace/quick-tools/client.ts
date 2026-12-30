import { type Tool, money } from './kit';

const cents = (s: string) => Math.round(Number(s) * 100);
const dollars = (n: number) => money(n / 100);

export const client: Tool[] = [
  { id: 1, title: 'Kickoff plan', hint: 'Outline the work, target and first milestone.', fields: [
    ['job', 'Project', 'text'], ['scope', 'Work description', 'lines'], ['date', 'Target date', 'date'], ['clientFirst', 'First milestone', 'text'],
  ], make: v => `Kickoff: ${v.job}\nWork: ${v.scope}\nFirst milestone: ${v.clientFirst}\nTarget date: ${v.date}` },
  { id: 2, title: 'Client brief', hint: 'Summarize the goal, audience and deliverables.', fields: [
    ['job', 'Project', 'text'], ['clientGoal', 'Goal', 'lines'], ['clientAudience', 'Audience', 'text'], ['scope', 'Work description', 'lines'],
  ], make: v => `Brief: ${v.job}\nGoal: ${v.clientGoal}\nAudience: ${v.clientAudience}\nWork: ${v.scope}` },
  { id: 3, title: 'Weighted opportunity', hint: 'Estimate a probability-weighted project value.', fields: [
    ['job', 'Project', 'text'], ['amount', 'Project price USD', 'money'], ['clientProbability', 'Estimated probability %', 'percent'],
  ], make: v => `Opportunity: ${v.job}\nQuoted price: ${money(Number(v.amount))}\nEstimated probability: ${v.clientProbability}%\nWeighted estimate: ${dollars(Math.round(cents(v.amount) * cents(v.clientProbability) / 10000))}\nThis is an uncertain estimate, not revenue.` },
  { id: 4, title: 'Intake questions', hint: 'Prepare questions tailored to the proposed work.', fields: [
    ['job', 'Project', 'text'], ['scope', 'Work description', 'lines'], ['clientConstraint', 'Known constraint', 'text'],
  ], make: v => `Intake for ${v.job}\nProposed work: ${v.scope}\nWhat outcome would make this work successful?\nHow does this constraint affect the work: ${v.clientConstraint}?\nWhat materials and decisions are needed before work starts?\nWhat timing and budget should be discussed?` },
  { id: 5, title: 'Task list', hint: 'Turn separate lines into a numbered task list.', fields: [
    ['job', 'Project', 'text'], ['clientTasks', 'Tasks, one per line', 'lines'],
  ], make: v => { const tasks = v.clientTasks.split(/\r?\n/).map(s => s.trim()).filter(Boolean); if (!tasks.length) throw new Error('Enter at least one task.'); return `Tasks for ${v.job}\n${tasks.map((s, i) => `${i + 1}. ${s}`).join('\n')}`; } },
  { id: 6, title: 'Progress update', hint: 'Organize progress, remaining work and the target date.', fields: [
    ['job', 'Project', 'text'], ['clientDone', 'Completed work', 'lines'], ['clientRemaining', 'Remaining work', 'lines'], ['date', 'Target date', 'date'],
  ], make: v => `Progress update: ${v.job}\nCompleted: ${v.clientDone}\nRemaining: ${v.clientRemaining}\nTarget date: ${v.date}` },
  { id: 7, title: 'Service pricing', hint: 'Calculate labor and expenses for a service estimate.', fields: [
    ['job', 'Project', 'text'], ['hours', 'Hours', 'decimal'], ['rate', 'Hourly rate USD', 'money'], ['costs', 'Expenses USD', 'money'],
  ], make: v => { const labor = Math.round(cents(v.hours) * cents(v.rate) / 100); return `Service estimate: ${v.job}\nLabor: ${v.hours} hours × ${money(Number(v.rate))} = ${dollars(labor)}\nExpenses: ${money(Number(v.costs))}\nEstimated total: ${dollars(labor + cents(v.costs))}`; } },
  { id: 8, title: 'Proposal outline', hint: 'Prepare a concise scope, price and target outline.', fields: [
    ['business', 'Business', 'text'], ['job', 'Project', 'text'], ['scope', 'Work description', 'lines'], ['amount', 'Project price USD', 'money'], ['date', 'Target date', 'date'],
  ], make: v => `Proposal outline from ${v.business}\nProject: ${v.job}\nProposed work: ${v.scope}\nProposed price: ${money(Number(v.amount))}\nTarget date: ${v.date}` },
  { id: 9, title: 'Agreement discussion', hint: 'Summarize proposed points for discussion.', fields: [
    ['job', 'Project', 'text'], ['scope', 'Work description', 'lines'], ['amount', 'Project price USD', 'money'], ['clientPayment', 'Proposed payment timing', 'text'], ['date', 'Target date', 'date'],
  ], make: v => `Discussion summary: ${v.job}\nProposed work: ${v.scope}\nProposed price: ${money(Number(v.amount))}\nPayment timing to discuss: ${v.clientPayment}\nTarget date: ${v.date}\nThese points are a discussion outline, not a record of acceptance.` },
  { id: 10, title: 'Scope change cost', hint: 'Calculate an estimated revised project price.', fields: [
    ['job', 'Project', 'text'], ['amount', 'Project price USD', 'money'], ['clientChange', 'Proposed change', 'lines'], ['extraHours', 'Extra hours', 'decimal'], ['rate', 'Hourly rate USD', 'money'], ['extraCosts', 'Extra expenses USD', 'money'],
  ], make: v => { const labor = Math.round(cents(v.extraHours) * cents(v.rate) / 100); const extra = labor + cents(v.extraCosts); return `Proposed change: ${v.job}\nChange: ${v.clientChange}\nOriginal price: ${money(Number(v.amount))}\nAdditional labor: ${dollars(labor)}\nAdditional expenses: ${money(Number(v.extraCosts))}\nEstimated change: ${dollars(extra)}\nEstimated revised price: ${dollars(cents(v.amount) + extra)}\nFor discussion; not a record of approval.`; } },
];