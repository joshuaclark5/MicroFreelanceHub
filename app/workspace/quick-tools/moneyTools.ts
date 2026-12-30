import { type Tool, money } from './kit';

const cents = (s: string) => Math.round(Number(s) * 100);
const usd = (n: number) => money(n / 100);
const percent = (base: number, p: string) => Math.round(base * Math.round(Number(p) * 100) / 10000);

export const moneyTools: Tool[] = [
  {
    id: 11, title: 'Invoice breakdown', hint: 'Calculate a proposed invoice total from a price and tax rate.',
    fields: [['job', 'Project', 'text'], ['amount', 'Project price USD', 'money'], ['moneyToolsTax', 'Tax rate percent', 'percent']],
    make: v => { const base = cents(v.amount), tax = percent(base, v.moneyToolsTax); return `Invoice estimate for ${v.job.trim()}\nPrice: ${usd(base)}\nTax at ${v.moneyToolsTax}%: ${usd(tax)}\nTotal: ${usd(base + tax)}\nTax is calculated on the full entered price.`; },
  },
  {
    id: 12, title: 'Deposit split', hint: 'Split a proposed project price into deposit and remainder.',
    fields: [['amount', 'Project price USD', 'money'], ['moneyToolsDeposit', 'Deposit percent', 'percent']],
    make: v => { const total = cents(v.amount), deposit = percent(total, v.moneyToolsDeposit); return `Proposed price: ${usd(total)}\nDeposit at ${v.moneyToolsDeposit}%: ${usd(deposit)}\nRemaining after deposit: ${usd(total - deposit)}\nThis is a proposed split, not a record of payment.`; },
  },
  {
    id: 13, title: 'Recurring projection', hint: 'Project a fixed amount across a chosen number of periods.',
    fields: [['moneyToolsPeriodPrice', 'Price per period USD', 'money'], ['moneyToolsPeriods', 'Number of periods', 'integer']],
    make: v => { const price = cents(v.moneyToolsPeriodPrice), count = Number(v.moneyToolsPeriods); return `Price per period: ${usd(price)}\nPeriods: ${count}\nProjected total: ${usd(price * count)}\nAssumes the same price each period; excludes fees and tax.`; },
  },
  {
    id: 14, title: 'Net after fees', hint: 'Estimate proceeds after a percentage fee and fixed fee.',
    fields: [['amount', 'Project price USD', 'money'], ['moneyToolsFeePercent', 'Fee percent', 'percent'], ['moneyToolsFixedFee', 'Fixed fee USD', 'money']],
    make: v => { const gross = cents(v.amount), fee = percent(gross, v.moneyToolsFeePercent) + cents(v.moneyToolsFixedFee); return `Gross: ${usd(gross)}\nEstimated fees: ${usd(fee)}\nNet after fees: ${usd(gross - fee)}\nA negative net means fees exceed the entered gross.`; },
  },
  {
    id: 15, title: 'Hours and costs', hint: 'Compare project price with labor and entered expenses.',
    fields: [['amount', 'Project price USD', 'money'], ['hours', 'Hours', 'decimal'], ['rate', 'Hourly rate USD', 'money'], ['costs', 'Expenses USD', 'money']],
    make: v => { const gross = cents(v.amount), labor = Math.round(cents(v.rate) * cents(v.hours) / 100), expenses = cents(v.costs); return `Project price: ${usd(gross)}\nLabor at ${v.hours} hours: ${usd(labor)}\nExpenses: ${usd(expenses)}\nAfter labor and expenses: ${usd(gross - labor - expenses)}\nExcludes taxes and other costs.`; },
  },
  {
    id: 16, title: 'Cash forecast', hint: 'Estimate a closing balance from opening cash and planned flows.',
    fields: [['moneyToolsOpening', 'Opening cash USD', 'money'], ['moneyToolsInflow', 'Expected inflows USD', 'money'], ['moneyToolsOutflow', 'Expected outflows USD', 'money']],
    make: v => { const opening = cents(v.moneyToolsOpening), incoming = cents(v.moneyToolsInflow), outgoing = cents(v.moneyToolsOutflow); return `Opening cash: ${usd(opening)}\nExpected inflows: ${usd(incoming)}\nExpected outflows: ${usd(outgoing)}\nProjected closing cash: ${usd(opening + incoming - outgoing)}\nForecast only; actual timing and amounts may differ.`; },
  },
  {
    id: 17, title: 'Subscription comparison', hint: 'Compare two entered monthly prices over a chosen period.',
    fields: [['moneyToolsPlanA', 'Plan A monthly price USD', 'money'], ['moneyToolsPlanB', 'Plan B monthly price USD', 'money'], ['moneyToolsMonths', 'Number of months', 'integer']],
    make: v => { const a = cents(v.moneyToolsPlanA) * Number(v.moneyToolsMonths), b = cents(v.moneyToolsPlanB) * Number(v.moneyToolsMonths); return `Over ${v.moneyToolsMonths} months\nPlan A: ${usd(a)}\nPlan B: ${usd(b)}\nDifference: ${usd(Math.abs(a - b))}${a === b ? ' (equal)' : a < b ? ' (A costs less)' : ' (B costs less)'}\nAssumes unchanged monthly prices; excludes tax and other fees.`; },
  },
  {
    id: 18, title: 'Partner fee comparison', hint: 'Compare two entered percentage and fixed fee combinations.',
    fields: [['amount', 'Project price USD', 'money'], ['moneyToolsPartnerAPct', 'Option A fee percent', 'percent'], ['moneyToolsPartnerAFixed', 'Option A fixed fee USD', 'money'], ['moneyToolsPartnerBPct', 'Option B fee percent', 'percent'], ['moneyToolsPartnerBFixed', 'Option B fixed fee USD', 'money']],
    make: v => { const gross = cents(v.amount), a = percent(gross, v.moneyToolsPartnerAPct) + cents(v.moneyToolsPartnerAFixed), b = percent(gross, v.moneyToolsPartnerBPct) + cents(v.moneyToolsPartnerBFixed); return `Entered amount: ${usd(gross)}\nOption A fee: ${usd(a)}; net: ${usd(gross - a)}\nOption B fee: ${usd(b)}; net: ${usd(gross - b)}\nFee difference: ${usd(Math.abs(a - b))}${a === b ? ' (equal)' : a < b ? ' (A is lower)' : ' (B is lower)'}\nEstimates use only the entered fees.`; },
  },
];
