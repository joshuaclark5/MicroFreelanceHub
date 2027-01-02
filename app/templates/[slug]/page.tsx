import { MOBILE_MECHANIC_TEMPLATE_SLUG, mobileMechanicTemplateEditorial } from '../../lib/mobileMechanicTemplateEditorial';
import { WEB_DEVELOPMENT_TEMPLATE_SLUG, webDevelopmentTemplateEditorial } from '../../lib/webDevelopmentTemplateEditorial';
import { UPHOLSTERY_TEMPLATE_SLUG, upholsteryTemplateEditorial } from '../../lib/upholsteryTemplateEditorial';
import { CABINET_TEMPLATE_SLUG, cabinetTemplateEditorial } from '../../lib/cabinetTemplateEditorial';
import { SEPTIC_TEMPLATE_SLUG, septicTemplateEditorial } from '../../lib/septicTemplateEditorial';
import DesignerAgreementChoice from '../../components/DesignerAgreementChoice';
import Brand from '../../components/Brand';
import { adLandingCopy } from '../../lib/adLandingCopy';
import { planMonthly } from '../../lib/planPricing';
import { templatePublicCopy } from '../../lib/templatePublicCopy';
import { createClient } from '@supabase/supabase-js';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Metadata } from 'next';
import {
  Shield, FileText, Receipt, Mail, Lock, Ghost, Ban,
  Clock, AlertTriangle, Zap, TrendingUp, Award, Scale,
  Briefcase, Wrench, UserCheck, ClipboardCheck
} from 'lucide-react';
import RelatedRoles from '../../components/seo/RelatedRoles';
import { isEmailTemplate, isChecklistTemplate, templateBadge } from '../../lib/templateType';
import { tradeWorkflows } from '../../lib/tradeWorkflows';

export const revalidate = 86400;

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

async function findDoc(slug: string) {
  const { data: sowDoc } = await supabase.from('sow_documents').select('*').eq('slug', slug).single();
  if (sowDoc) return { doc: sowDoc, source: 'sow' };

  let { data: exactDoc } = await supabase.from('seo_pages').select('*').eq('slug', slug).single();
  if (exactDoc) return { doc: exactDoc, source: 'seo' };

  let baseSlug = slug.replace(/-invoice-template$/, '').replace(/-contract-template$/, '');
  if (baseSlug !== slug) {
      const { data: baseDoc } = await supabase.from('seo_pages').select('*').eq('slug', baseSlug).single();
      if (baseDoc) return { doc: baseDoc, source: 'seo' };
  }

  const oldHireSlug = `hire-${baseSlug}`;
  const { data: hireDoc } = await supabase.from('seo_pages').select('*').eq('slug', oldHireSlug).single();
  if (hireDoc) return { doc: hireDoc, source: 'seo' };

  const manualOverrides: Record<string, string> = {
    'graphic-design-contract': 'freelance-logo-designer',
    'video-editor-contract': 'freelance-videographer',
    'event-photographer-contract': 'hire-event-photographer',
    'web-development-contract': 'hire-wordpress-developer',
    'social-media-manager-contract': 'hire-twitter-manager',
    'seo-specialist-contract': 'hire-local-seo-expert',
    'copywriting-contract': 'case-study-copywriter',
    'freelance-grant-writer-contract-template': 'hire-freelance-grant-writer',
    'graphic-designer-contract-template': 'hire-freelance-graphic-designer',
    'commercial-photographer-contract-template': 'commercial-photography-rates',
    'game-developer-contract-template': 'game-developer-rates',
  };

  if (manualOverrides[slug]) {
    const overrideSlug = manualOverrides[slug];
    const { data: seoDocOverride } = await supabase.from('seo_pages').select('*').eq('slug', overrideSlug).single();
    if (seoDocOverride) return { doc: seoDocOverride, source: 'seo' };
  }

  return null;
}

function toTitleCase(str: string | null) {
  if (!str) return '';
  return str.replace(/\w\S*/g, (txt) => {
    return txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase();
  });
}

function pluralize(word: string | null) {
  if (!word) return '';
  const trimmed = word.trim();
  if (trimmed.endsWith('y') && !/[aeiou]y$/i.test(trimmed)) {
    return trimmed.slice(0, -1) + 'ies';
  }
  if (trimmed.endsWith('s') || trimmed.endsWith('x') || trimmed.endsWith('z') || trimmed.endsWith('ch') || trimmed.endsWith('sh')) {
    return trimmed + 'es';
  }
  return trimmed + 's';
}

const softenLegalClaims = templatePublicCopy;

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const result = await findDoc(params.slug);
  if (!result) return { title: 'Template Not Found' };
  
  const { doc } = result;
  const title = templatePublicCopy(toTitleCase(doc.job_title || doc.keyword), 'Business project');
  const isEmail = isEmailTemplate(doc.document_type, params.slug);
  const documentType = templatePublicCopy(doc.document_type, 'Contract');
  const label = isEmail ? 'Email' : documentType;
  const labeledTitle = title.toLowerCase().endsWith(label.toLowerCase()) ? title : `${title} ${label}`;
  const pageTitle = (templatePublicCopy(doc.seo_title, `${labeledTitle} Template (2026)`)).replace(/\bemail\s+email\b/gi, 'Email');
  
  const metaDescription = `Start with a free, professional ${labeledTitle} template to outline scope, deliverables, approvals, and payment steps.`;

  return {
    // Stored SEO titles may already include the brand supplied by the root layout.
    title: /\|\s*MicroFreelanceHub\s*$/i.test(pageTitle) ? { absolute: pageTitle } : pageTitle,
    description: metaDescription,
    keywords: [`${title} ${label}`, `Free ${title} template`, 'MicroFreelanceHub'],
    alternates: { canonical: `https://www.microfreelancehub.com/templates/${params.slug}` },
    openGraph: { title: pageTitle, description: metaDescription, type: 'website' }
  };
}

export default async function TemplatePage({ params }: { params: { slug: string } }) {
  const result = await findDoc(params.slug);
  if (!result) return notFound();

  const isSepticEditorial = params.slug === SEPTIC_TEMPLATE_SLUG;
  const isCabinetEditorial = params.slug === CABINET_TEMPLATE_SLUG;
  const isUpholsteryEditorial = params.slug === UPHOLSTERY_TEMPLATE_SLUG;
  const isWebDevelopmentEditorial = params.slug === WEB_DEVELOPMENT_TEMPLATE_SLUG;
  const isMobileMechanicEditorial = params.slug === MOBILE_MECHANIC_TEMPLATE_SLUG;
  const isReviewedEditorial = isSepticEditorial || isCabinetEditorial || isUpholsteryEditorial || isWebDevelopmentEditorial || isMobileMechanicEditorial;
  const doc = isSepticEditorial ? { ...result.doc, ...septicTemplateEditorial } : isCabinetEditorial ? { ...result.doc, ...cabinetTemplateEditorial } : isUpholsteryEditorial ? { ...result.doc, ...upholsteryTemplateEditorial } : isWebDevelopmentEditorial ? { ...result.doc, ...webDevelopmentTemplateEditorial } : isMobileMechanicEditorial ? { ...result.doc, ...mobileMechanicTemplateEditorial } : result.doc;

  if (doc.document_type === 'Comparison') {
      redirect(`/alternatives/${params.slug}`);
  }
  
  const title = templatePublicCopy(doc.job_title || toTitleCase(doc.keyword), 'Business project');
  const isEmail = isEmailTemplate(doc.document_type, params.slug);
  const isChecklist = isChecklistTemplate(doc.document_type, params.slug);
  const isReference = isEmail || isChecklist;
  const docType = isEmail ? 'Email' : isChecklist ? 'Checklist' : templatePublicCopy(doc.document_type, 'Contract');
  
  let professionSlug = params.slug;
  const suffixes = [
    '-invoice-template', '-invoice', '-contract-template', '-contract', '-estimate-template', '-estimate', 
    '-quote-template', '-quote', '-retainer-agreement', '-retainer', '-change-order-template', '-change-order',
    '-scope-of-work-template', '-scope-of-work', '-work-order-template', '-work-order', '-subcontractor-agreement', 
    '-subcontractor', '-non-disclosure-agreement', '-nda', '-late-payment-demand-letter', '-cease-and-desist-letter',
    '-service-agreement-template', '-service-agreement', '-maintenance-agreement-template', '-maintenance-agreement',
    '-independent-contractor-agreement', '-project-sign-off-form', '-deposit-agreement', '-template'
  ];
  for (const suffix of suffixes) {
    if (professionSlug.endsWith(suffix)) {
      professionSlug = professionSlug.slice(0, -suffix.length);
      break; 
    }
  }
  professionSlug = professionSlug.replace(/^late-payment-email-/, '').replace(/^hire-/, '');

  const isInvoice = !isEmail && docType === 'Invoice';
  const isEstimate = !isEmail && docType === 'Estimate';
  const isQuote = !isEmail && docType === 'Quote';
  const isRetainer = !isEmail && docType === 'Retainer';
  const isChangeOrder = !isEmail && docType === 'Change Order';
  const isScopeOfWork = !isEmail && docType === 'Scope of Work';
  const isWorkOrder = !isEmail && docType === 'Work Order';
  const isSubcontractor = !isEmail && docType === 'Subcontractor Agreement';
  const isNDA = !isEmail && (docType === 'Non-Disclosure Agreement' || docType === 'NDA');
  const isDemandLetter = !isEmail && docType === 'Late Payment Demand Letter';
  const isCeaseAndDesist = !isEmail && docType === 'Cease and Desist Letter';
  const isServiceAgreement = !isEmail && docType === 'Service Agreement';
  const isMaintenance = !isEmail && docType === 'Maintenance Agreement';
  const isContractor = !isEmail && docType === 'Independent Contractor Agreement';
  const isSignOff = !isEmail && docType === 'Project Sign-Off Form';
  const isDepositAgreement = !isEmail && docType === 'Deposit Agreement';
  const isProposal = isEstimate || isQuote;
  const trade = tradeWorkflows[params.slug];
  const designerPilot = params.slug === 'graphic-designer-service-agreement';
  const landing = adLandingCopy(params.slug);
  const ctaHref = isReference ? '#template-content' : `/create?template=${params.slug}${trade ? '&source=trade-workflow' : ''}`;
  const primaryCta = isReference
    ? isChecklist ? 'Read the Checklist' : 'View Email Template'
    : isInvoice
      ? 'Customize this invoice'
      : landing ? 'Start my free draft' : 'Customize this template';
  const secondaryCta = isReference
    ? 'Review and customize for your client'
    : isInvoice
      ? 'Turn this into a secure payment link'
      : 'Turn this into a client-ready agreement and deposit link';

  const badgeText = templateBadge(docType);
  
  const themeColors = isEmail ? 'bg-indigo-600' 
    : isInvoice ? 'bg-emerald-600' : isProposal ? 'bg-amber-600' : isRetainer ? 'bg-violet-600'
    : isChangeOrder ? 'bg-rose-600' : isScopeOfWork ? 'bg-cyan-600' : isWorkOrder ? 'bg-orange-600'
    : isSubcontractor ? 'bg-teal-600' : isNDA ? 'bg-zinc-800' : isDemandLetter ? 'bg-red-600'
    : isCeaseAndDesist ? 'bg-stone-800' : isServiceAgreement ? 'bg-fuchsia-600' : isMaintenance ? 'bg-lime-600'
    : isContractor ? 'bg-sky-600' : isSignOff ? 'bg-pink-600' : isDepositAgreement ? 'bg-emerald-700' : 'bg-blue-600';

  const textColors = isEmail ? 'text-indigo-400' 
    : isInvoice ? 'text-emerald-400' : isProposal ? 'text-amber-400' : isRetainer ? 'text-violet-400'
    : isChangeOrder ? 'text-rose-400' : isScopeOfWork ? 'text-cyan-600' : isWorkOrder ? 'text-orange-600'
    : isSubcontractor ? 'text-teal-600' : isNDA ? 'text-zinc-600' : isDemandLetter ? 'text-red-500'
    : isCeaseAndDesist ? 'text-stone-400' : isServiceAgreement ? 'text-fuchsia-500' : isMaintenance ? 'text-lime-600'
    : isContractor ? 'text-sky-500' : isSignOff ? 'text-pink-500' : isDepositAgreement ? 'text-emerald-500' : 'text-blue-400';

  const safeParse = (data: any, fallback: any) => {
    if (!data) return fallback;
    if (typeof data === 'string') {
        try { return JSON.parse(data); } catch { return fallback; }
    }
    return data;
  };

  const parsedDeliverables = safeParse(doc.deliverables, ["Deliverable Phase 1", "Deliverable Phase 2", "Deliverable Phase 3"]);
  const listItems: string[] = Array.isArray(parsedDeliverables) ? parsedDeliverables : ["Deliverable Phase 1", "Deliverable Phase 2", "Deliverable Phase 3"];

  const parsedFaqs = safeParse(doc.faqs, [{ q: `What is a ${title} ${docType}?`, a: `A business document that helps clarify project expectations, scope, approvals, and payment terms.` }]);
  const faqs: any[] = Array.isArray(parsedFaqs) ? parsedFaqs : [{ q: `What is a ${title} ${docType}?`, a: `A business document that helps clarify project expectations, scope, approvals, and payment terms.` }];

  const parsedRisks = safeParse(doc.unique_risks, null);
  const displayRisks: any[] = Array.isArray(parsedRisks) ? parsedRisks : [
    { title: "Client Ghosting", description: "Without upfront financial commitment, clients can disappear mid-project.", icon: Ghost, color: "text-red-500", bg: "bg-red-50" },
    { title: "Infinite Revisions", description: "Without a documented scope of work, you risk doing unpaid tweaks forever.", icon: Ban, color: "text-orange-500", bg: "bg-orange-50" },
    { title: "Chasing Checks", description: "Waiting 30 days for a paper check severely impacts freelance cash flow.", icon: Clock, color: "text-amber-500", bg: "bg-amber-50" }
  ];

  const bestPractices = safeParse(doc.best_practices, null);
  const scopeCreep = safeParse(doc.scope_creep_examples, null);

  const dynamicRiskIcons = [Ghost, Ban, Clock];
  const dynamicRiskColors = ["text-red-500", "text-orange-500", "text-amber-500"];
  const dynamicRiskBgs = ["bg-red-50", "bg-orange-50", "bg-amber-50"];

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq: any) => ({
      '@type': 'Question', name: templatePublicCopy(faq.q, 'What should both sides review?'), acceptedAnswer: { '@type': 'Answer', text: softenLegalClaims(faq.a) }
    }))
  };

  const howToJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: `How to create a ${title} ${docType}`,
    description: `A step-by-step guide to generating and sending a professional ${title} ${docType.toLowerCase()}.`,
    step: [
      { '@type': 'HowToStep', name: 'Select the Template', text: `Click the CTA button to open the generator.` },
      { '@type': 'HowToStep', name: 'Customize Deliverables', text: 'Add your specific project milestones and pricing.' },
      { '@type': 'HowToStep', name: 'Enable Payments', text: 'Connect Stripe to accept deposits or full payments.' },
      { '@type': 'HowToStep', name: 'Send to Client', text: 'Generate a secure link and send it for e-signature.' }
    ]
  };

  return (
    <div className="public-design public-template d4-template min-h-screen bg-white font-sans text-slate-900 pb-20">
      
      <nav aria-label="Site navigation" className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 py-4">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold"><Brand/></Link>
        <div className="flex flex-wrap items-center gap-4 text-sm"><Link href="/templates">Templates</Link><Link href="/pricing">Pricing</Link><a href="mailto:admin@microfreelancehub.com">Help</a><Link href="/login?mode=signin">Sign in</Link></div>
      </nav>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, '\\u003c') }} />
      {!isReference && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(howToJsonLd).replace(/</g, '\\u003c') }} />}

      {/* 🚀 ICEBERG LAYOUT: Hero + Preview side-by-side above the fold */}
      <div className="bg-gray-50 text-gray-950 py-16 px-5 relative overflow-hidden border-b border-gray-200">
        
        <div className="absolute top-4 left-4 md:top-8 md:left-8 z-50">
           <Link href="/templates" className="text-gray-600 hover:text-gray-950 text-sm font-semibold transition-all flex items-center gap-2">
              ← {title} Templates
           </Link>
        </div>

        <div className="d4-template-top max-w-6xl mx-auto relative z-10 mt-8">
          
          {/* LEFT SIDE: Copy & CTA */}
          <div className="d4-template-heading">
            <div className="flex items-center gap-3 mb-6">
              <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider text-white ${themeColors}`}>
                {isEmail ? <Mail className="w-3.5 h-3.5" /> : isInvoice || isDepositAgreement ? <Receipt className="w-3.5 h-3.5" /> : isDemandLetter || isCeaseAndDesist ? <Scale className="w-3.5 h-3.5" /> : isServiceAgreement ? <Briefcase className="w-3.5 h-3.5" /> : isMaintenance ? <Wrench className="w-3.5 h-3.5" /> : isContractor ? <UserCheck className="w-3.5 h-3.5" /> : isSignOff ? <ClipboardCheck className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
                {badgeText}
              </div>
            </div>

            {/* 🚀 FIXED: Removed hard break, added text-balance for perfect responsive wrapping */}
            {landing && <p className="text-xs font-semibold tracking-widest text-gray-600 mb-3">{landing.audience}</p>}
            <h1 className="text-3xl sm:text-4xl font-semibold mb-5 leading-tight break-words">
              {landing ? landing.headline : <>{title}{/template$/i.test(title.trim()) ? '' : ' template'}</>}
            </h1>
            
            <p className="text-lg text-gray-600 mb-7 leading-relaxed max-w-3xl">
              {landing ? landing.intro : <>{isReference ? 'Review this free template and adapt it to your project. ' : 'Start with a draft, then review the terms and payment settings. '}{softenLegalClaims(doc.pain_point_hook) || 'Keep client expectations and next steps clear.'}</>}
            </p>

            {landing && <ul className="mb-6 space-y-2 text-sm text-gray-700">{landing.benefits.map(benefit => <li key={benefit} className="flex items-start gap-2"><ClipboardCheck className="h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true"/>{benefit}</li>)}</ul>}

            {designerPilot ? <DesignerAgreementChoice editor={ctaHref} /> : <Link href={ctaHref} className={`w-full sm:w-fit font-semibold px-6 py-3 rounded-md text-base text-white flex items-center justify-center gap-2 ${themeColors} hover:opacity-90`}>
                 {primaryCta} -&gt;
            </Link>}
            <p className="text-sm text-gray-500 mt-4 flex items-center gap-2">
              <Shield className="w-4 h-4" /> No credit card required to get started.
            </p>
            {landing && <div className="mt-4 max-w-xl text-sm text-gray-700 space-y-3">
              <p><strong>Try drafting before signup.</strong> Create a free account when you are ready to save. Free includes up to three saved agreements; drafts and archived agreements count toward that limit.</p>
              <p>Need more? Starter is ${planMonthly('starter')} USD/month{designerPilot ? '' : ' for one active client project'}. Professional is ${planMonthly('pro')} USD/month for unlimited active projects. Paid plans renew until canceled. <Link href="/pricing" className="underline">Compare plans and current offers</Link>.</p>
              <p>No Stripe connection is needed to draft. Client payment collection is optional, requires an eligible connected Stripe account and has separate fees; review payment settings before using it.</p>
              <p><a href="mailto:admin@microfreelancehub.com" className="underline">Questions? Contact support</a>.</p>
            </div>}
            {!isReference && (
              <p className="text-sm text-gray-600 mt-3 max-w-xl">
                Build the agreement and review your payment terms before sharing. Payment collection requires an eligible Stripe account; plan limits apply.
              </p>
            )}
          </div>

          {landing && <section aria-label="Example project scope" className="d4-trade border-y border-gray-300 py-7">
            <p className="text-xs font-semibold tracking-widest text-gray-600">FICTIONAL EXAMPLE — EDIT FOR YOUR OWN WORK</p>
            <h2 className="mt-3 text-xl font-semibold">See what a clearer scope looks like</h2>
            <p className="mt-3 max-w-3xl text-gray-700 leading-relaxed">{landing.example}</p>
            <p className="mt-3 text-sm text-gray-600">Add your own price, dates and payment terms in the editor. Review the full {title.toLowerCase()} template below before sharing.</p>
          </section>}
          {trade && (
            <section aria-label={`${trade.name} project details`} className="d4-trade border-y border-gray-300 py-7">
              <h2 className="text-xl font-semibold text-gray-950">From job details to an approved scope</h2>
              <p className="mt-3 max-w-3xl text-gray-700 leading-relaxed">{trade.intro}</p>
              <ul className="mt-5 grid gap-4 sm:grid-cols-3">
                {trade.checks.map(check => <li key={check} className="flex items-start gap-2 text-sm text-gray-800"><ClipboardCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />{check}</li>)}
              </ul>
              <p className="mt-5 max-w-3xl text-sm text-gray-600 leading-relaxed">{trade.change}</p>
              <Link href={ctaHref} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg border border-blue-700 bg-white px-4 py-3 text-sm font-semibold text-blue-800 hover:bg-blue-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"><FileText size={18} /> Start my {trade.name.toLowerCase()} agreement</Link>
            </section>
          )}

          <nav className="d4-reading-tabs" aria-label="Template sections"><a href="#template-document">Document preview</a><a href="#template-guidance">What to include</a><a href="#template-questions">Common questions</a></nav>
          {/* Document preview */}
          <div id="template-document" className="d4-template-preview relative group">
            
            {/* 🚀 FIXED: Height adjusted for mobile, added select-none */}
            <div className="relative bg-white text-gray-900 border border-gray-200 rounded-lg overflow-hidden flex flex-col h-[540px] md:h-[680px]">
              
              <div className="d4-paper-caption"><span>Document preview</span><span>Template / Edit before sharing</span></div>
              {/* The Document Area - SCROLL LOCKED (overflow-hidden) */}
              <div tabIndex={0} role={isReviewedEditorial ? "region" : undefined} aria-label="Template preview" className="p-6 md:p-10 text-sm leading-7 overflow-auto min-h-0 flex-1 max-w-none text-gray-700 whitespace-pre-wrap relative">
                 
                 {/* 🚀 FIXED: Professional Header without liability */}
                 <div className="text-center mb-8 border-b-2 border-slate-800 pb-6">
                    <h2 className="text-2xl md:text-3xl font-serif font-bold uppercase tracking-widest text-slate-900 mb-2">
                        {isReference ? `${docType} Preview` : isInvoice ? 'Invoice' : isEstimate ? 'Estimate' : isQuote ? 'Quote' : isRetainer ? 'Retainer Agreement' : isChangeOrder ? 'Change Order' : isScopeOfWork ? 'Scope of Work' : isWorkOrder ? 'Work Order' : isSubcontractor ? 'Subcontractor Agreement' : isNDA ? 'Non-Disclosure Agreement' : isDemandLetter ? 'Demand Letter' : isCeaseAndDesist ? 'Cease & Desist' : isServiceAgreement ? 'Service Agreement' : isMaintenance ? 'Maintenance Agreement' : isContractor ? 'Contractor Agreement' : isSignOff ? 'Project Sign-Off' : isDepositAgreement ? 'Deposit Agreement' : 'Statement of Work'}
                    </h2>
                    <p className="text-[10px] uppercase tracking-widest text-slate-600">Ref: {new Date().getFullYear()}-001 • Standard Business Template</p>
                 </div>

                {isEmail ? (
                  <div>{templatePublicCopy(doc.content)}</div>
                ) : (
                  <div>
                    {doc.content ? (
                      <div className="opacity-90">{templatePublicCopy(doc.content)}</div>
                    ) : (
                      <div className="space-y-4">
                        <p className="font-bold text-slate-900">1. Covered Provisions</p>
                        <p>This document officially outlines the following parameters:</p>
                        <ul className="list-disc pl-5 space-y-2">
                          {listItems.map((item: string, i: number) => (
                            <li key={i}>{templatePublicCopy(item)}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 🚀 FIXED: Shorter blur gradient to reveal more initial text */}
              <div className="shrink-0 border-t border-gray-200 bg-gray-50 px-5 py-4">
                <div className="flex flex-col items-center text-center max-w-md mx-auto">
                   <Lock className={`w-6 h-6 md:w-8 md:h-8 mb-2 md:mb-3 ${textColors}`} />
                   <h3 className="font-bold text-slate-900 text-sm md:text-base mb-1">Client-ready workflow</h3>
                   <p className="text-[10px] md:text-xs text-slate-500 mb-3 md:mb-4 px-2">{secondaryCta}.</p>
                   <Link href={ctaHref} className={`w-full py-3 rounded-md font-semibold text-white text-sm transition-colors ${themeColors}`}>
                       {primaryCta}
                   </Link>
                </div>
              </div>

            </div>
          </div>
          <aside id="template-guidance" className="d4-template-guide">
            <h2 className="text-lg font-semibold">Make it yours.</h2>
            <p className="mt-3 text-sm text-slate-600">Review the full template and adapt it to the work you actually agreed.</p>
            <ul className="mt-5 divide-y divide-slate-200">{listItems.slice(0, 6).map((item: string, index: number) => <li key={index} className="py-3 text-sm text-slate-700">{templatePublicCopy(item)}</li>)}</ul>
            <h3 className="mt-6 font-semibold">Before you send</h3><p className="mt-2 text-sm leading-6 text-slate-600">Check names, deliverables, dates and payment terms with your client. A business-document starting point, not legal advice.</p>
            <Link className="d4-primary mt-5" href={ctaHref}>{primaryCta}</Link>
          </aside>
        </div>
      </div>

      {/* 🚀 RISK CARDS (Slightly overlapping the hero) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative z-20 mb-16">
         <div className="grid md:grid-cols-3 gap-6">
            {displayRisks.slice(0,3).map((risk: any, i: number) => {
                const Icon = risk.icon || dynamicRiskIcons[i];
                return (
                  <div key={i} className="bg-white rounded-2xl p-6 shadow-lg border border-slate-100 flex flex-col items-center text-center">
                     <div className={`w-12 h-12 ${risk.bg || dynamicRiskBgs[i]} rounded-full flex items-center justify-center mb-4`}>
                        <Icon className={`w-6 h-6 ${risk.color || dynamicRiskColors[i]}`} />
                     </div>
                     <h3 className="font-bold text-slate-900 mb-2">{softenLegalClaims(risk.title)}</h3>
                     <p className="text-sm text-slate-600">{softenLegalClaims(risk.description)}</p>
                  </div>
                )
            })}
         </div>
      </div>

      {/* 🚀 SEO CONTENT WALL (Below the fold, centered layout) */}
      {!isReference && (
        <div className="max-w-5xl mx-auto px-4 mb-16">
          <div className="bg-slate-950 text-white rounded-2xl p-6 md:p-8 shadow-xl border border-slate-800 grid md:grid-cols-[1fr_360px] gap-8 items-center">
            <div>
              <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${themeColors} text-white mb-4`}>
                <Zap className="w-3.5 h-3.5" />
                Client link builder
              </div>
              <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight mb-3">
                Turn this {docType.toLowerCase()} into a signed, paid client link.
              </h2>
              <p className="text-slate-300 leading-relaxed mb-6">
                Start with this template, add the project scope and deposit amount, then send one link your client can review, sign, and pay through Stripe.
              </p>
              {isReviewedEditorial ? (
                <Link href={ctaHref} className={`inline-flex w-full sm:w-auto justify-center font-bold px-6 py-3 rounded-xl text-white shadow-lg ${themeColors}`}>
                  {primaryCta}
                </Link>
              ) : <Link href={ctaHref}>
                <button className={`w-full sm:w-auto font-bold px-6 py-3 rounded-xl text-white shadow-lg ${themeColors}`}>
                  {primaryCta}
                </button>
              </Link>}
            </div>

            <div className="bg-white text-slate-900 rounded-2xl p-5 shadow-lg border border-white/10">
              {isReviewedEditorial && <p className="mb-3 text-sm text-slate-600">Fictional workflow amounts — not a quote or deposit recommendation.</p>}
              <div className="space-y-3">
                <label className="block">
                  <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Scope of work</span>
                  <div className="mt-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700">
                    {title} project details
                  </div>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Project total</span>
                    <div className="mt-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700">
                      $5,000
                    </div>
                  </label>
                  <label className="block">
                    <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Deposit</span>
                    <div className="mt-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-emerald-700">
                      $2,500
                    </div>
                  </label>
                </div>
                <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3 text-sm font-semibold text-emerald-800">
                  Ready to send for e-signature and upfront payment.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-3xl mx-auto px-4 py-8">
        {isReference && <section id="template-content" className="mb-12 scroll-mt-8">
          <h2 className="mb-6 text-2xl font-bold">{docType} Template</h2>
          <div className="prose max-w-none whitespace-pre-wrap">{templatePublicCopy(doc.content)}</div>
        </section>}
        
        {doc.snippet_answer && (
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-bold text-slate-900 mb-4 flex items-center justify-center gap-2">
              <Zap className={`w-6 h-6 ${textColors}`} />
              What is a {title} {docType}?
            </h2>
            <p className="text-slate-600 text-lg leading-relaxed">{softenLegalClaims(doc.snippet_answer)}</p>
          </div>
        )}

        <section className="mb-12 bg-slate-50 border border-slate-200 rounded-2xl p-8 relative overflow-hidden">
           <div className={`absolute top-0 left-0 w-1 h-full ${themeColors}`}></div>
           <h3 className="text-xl font-bold text-slate-900 mb-3 flex items-center gap-2">
             <Award className={`w-6 h-6 ${textColors}`} /> A starting point for your project
           </h3>
           <p className="text-slate-600 leading-relaxed">
             Use this template to organize scope, approvals, timing and payment expectations. Review the details with the other party and adapt the draft to the work you actually agreed.
           </p>
        </section>

        {doc.why_it_matters && (
          <section className="mb-12">
            <h2 className="text-2xl font-bold text-slate-900 mb-4">
              Why {pluralize(title)} need a clear {docType.toLowerCase()}
            </h2>
            <p className="text-slate-600 leading-relaxed text-lg">
              {softenLegalClaims(doc.why_it_matters)}
            </p>
          </section>
        )}

        {doc.real_world_scenario && (
          <section className="mb-12 bg-slate-900 text-white rounded-2xl p-8 shadow-lg">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
               <Shield className="w-6 h-6 text-emerald-400" />
               {isReviewedEditorial ? 'Hypothetical change-scope example' : 'Real-world scenario'}
            </h2>
            <p className="text-slate-300 leading-relaxed text-lg">
              {softenLegalClaims(doc.real_world_scenario)}
            </p>
          </section>
        )}
        
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-8 mb-12">
          <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
            <span className={textColors}>{isEmail ? '📬' : isInvoice ? '💸' : isProposal ? '📈' : '🛡️'}</span> {isReviewedEditorial ? 'What to review and include in your draft:' : <>What this {docType.toLowerCase()} covers:</>}
          </h3>
          <ul className="space-y-4">
             {listItems.map((item: string, i: number) => (
                <li key={i} className="flex gap-4 items-start">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 font-bold text-sm bg-slate-200 ${textColors}`}>✓</div>
                  <span className="font-bold text-slate-900 text-lg">{templatePublicCopy(item)}</span>
                </li>
             ))}
          </ul>
        </div>

        {Array.isArray(bestPractices) && (
          <section className="mb-12">
            <h2 className="text-2xl font-bold text-slate-900 mb-6">
              Best practices for {pluralize(title)}
            </h2>
            <div className="space-y-4">
              {bestPractices.map((item: any, i: number) => (
                <div key={i} className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
                  <h3 className="font-bold text-slate-900 mb-2 text-lg">{softenLegalClaims(item.title)}</h3>
                  <p className="text-slate-600 leading-relaxed">{softenLegalClaims(item.description)}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {isSepticEditorial && <section className="mb-12 rounded-xl border border-slate-200 p-6" aria-label="Sources and project scope worksheet">
          <h2 className="text-xl font-bold text-slate-900">Copy this scope review record</h2>
          <p className="mt-3 text-slate-700">Item / plan reference / included or excluded / price basis / responsible person / open question / review date. Use one line per task; keep unconfirmed details visible.</p>
          <p className="mt-3 text-slate-700">Hypothetical entry: final lawn seeding / restoration quote R1 / not included in installation price / separate quote pending / customer to review supplier quote / confirm area and timing / review before scheduling.</p>
          <h3 className="mt-5 font-semibold">Source and limits</h3>
          <p className="mt-2 text-sm text-slate-600">Permit and record-drawing information: <a className="underline" href="https://www.epa.gov/septic/frequent-questions-septic-systems">EPA: Frequent Questions on Septic Systems</a>, reviewed December 29, 2026. Local requirements control; the worksheet and examples are editorial planning aids, not engineering instructions or jurisdiction-specific terms.</p>
          <Link className="mt-5 inline-block font-semibold text-blue-700 underline" href={ctaHref}>Customize the septic installation draft</Link>
          <p className="mt-2 text-sm text-slate-600">Transfer the confirmed details into the editor and review the resulting draft before saving or sharing. This page does not change an existing agreement.</p>
        </section>}


        {isCabinetEditorial && <section className="mb-12 rounded-xl border border-slate-200 p-6" aria-label="Cabinet selection and scope worksheet">
          <h2 className="text-xl font-bold text-slate-900">Copy this cabinet decision record</h2>
          <p className="mt-3 text-slate-700">Cabinet or room / drawing revision / material and finish reference / hardware reference / included work / pending decision / responsible person / review date. Keep one line per item and leave unknowns visibly pending.</p>
          <p className="mt-3 text-slate-700">Hypothetical entry: bathroom vanity / V2 / oak sample F1, finish pending / slide H2 / fabrication and delivery, installation excluded / confirm plumbing position / customer to coordinate with plumber / review before fabrication.</p>
          <h3 className="mt-5 font-semibold">Source and limits</h3>
          <p className="mt-2 text-sm text-slate-600">Drawing and sample coordination reference: <a className="underline" href="https://awinet.org/standards/submittals/1-0-2-0-submittals/">AWI 100 — Submittals, purpose and scope</a>, reviewed December 30, 2026. The worksheet is our planning aid, not an AWI form, technical specification or certification. Confirm project requirements separately.</p>
          <Link className="mt-5 inline-block font-semibold text-blue-700 underline" href={ctaHref}>Customize the cabinet project draft</Link>
          <p className="mt-2 text-sm text-slate-600">Transfer confirmed details into the editor and review the draft before saving or sharing. This page does not modify a saved agreement.</p>
        </section>}


        {isUpholsteryEditorial && <section className="mb-12 rounded-xl border border-slate-200 p-6" aria-label="Upholstery material and scope worksheet">
          <h2 className="text-xl font-bold text-slate-900">Copy this upholstery decision record</h2>
          <p className="mt-3 text-slate-700">Item ID / visible condition / fabric and sample reference / pattern direction / quantity confirmed by / included work / pending inspection or selection / responsible person / review date. Keep a separate line for each piece.</p>
          <p className="mt-3 text-slate-700">Hypothetical entry: chair C1 / worn seat cover, underside not inspected / supplier fabric F3, sample S2 / direction pending / quantity awaiting upholsterer review / recover seat only / inspect frame after stripping, quote any additional work separately / customer to review proposal / before extra work begins.</p>
          <h3 className="mt-5 font-semibold">Source and limits</h3>
          <p className="mt-2 text-sm text-slate-600">Fabric-performance reference: <a className="underline" href="https://contracttextiles.org/performance-guidelines/abrasion-disclaimer/">Association for Contract Textiles — Abrasion Disclaimer</a>, reviewed December 31, 2026. ACT explains why abrasion results alone do not predict fabric lifespan. This is our planning worksheet, not an ACT form, test result or certification. Confirm material and project requirements separately.</p>
          <Link className="mt-5 inline-block font-semibold text-blue-700 underline" href={ctaHref}>Customize the upholstery project draft</Link>
          <p className="mt-2 text-sm text-slate-600">Transfer confirmed details into the editor and review the draft before saving or sharing. This page does not modify a saved agreement.</p>
        </section>}


        {isWebDevelopmentEditorial && <section className="mb-12 rounded-xl border border-slate-200 p-6" aria-label="Website scope and review worksheet">
          <h2 className="text-xl font-bold text-slate-900">Copy this website scope decision record</h2>
          <p className="mt-3 text-slate-700">Page or feature / included user task / content owner / dependency / test environment / expected result / reviewer / pending decision / launch or handoff owner. Use one line per feature rather than hiding several tasks inside a page count.</p>
          <p className="mt-3 text-slate-700">Hypothetical entry: enquiry form / submit name, email and message / studio supplies field labels / approved test mailbox / agreed desktop and phone test environments / invalid email prompts a correction and a valid sample reaches the test mailbox / studio reviewer / booking integration excluded pending discovery / developer demonstrates handoff.</p>
          <h3 className="mt-5 font-semibold">Source and limits</h3>
          <p className="mt-2 text-sm text-slate-600">Testing reference: <a className="underline" href="https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Testing/Introduction">MDN — Introduction to cross-browser testing</a>, reviewed January 1, 2027. MDN explains why browser, device and accessibility coverage should be planned with the site owner. This is our project-planning worksheet, not an MDN contract, certification or completed test report.</p>
          <Link className="mt-5 inline-block font-semibold text-blue-700 underline" href={ctaHref}>Customize the website project draft</Link>
          <p className="mt-2 text-sm text-slate-600">Transfer confirmed details into the editor and review the draft before saving or sharing. No saved agreement is changed by reading this page.</p>
        </section>}


        {isMobileMechanicEditorial && <section className="mb-12 rounded-xl border border-slate-200 p-6" aria-label="Mobile mechanic visit and approval worksheet">
          <h2 className="text-xl font-bold text-slate-900">Copy this mobile visit decision record</h2>
          <p className="mt-3 text-slate-700">Vehicle / reported symptom / location / decision-maker and contact method / agreed visit task / call-out and diagnostic charges / findings / proposed additional parts and labor / revised estimate / customer decision and date / completion record.</p>
          <p className="mt-3 text-slate-700">Hypothetical entry: customer reports a starting problem / visit covers the agreed diagnostic task only / findings discussed with the named customer / further testing proposed with a separate estimate / decision pending / no parts ordered or extra repair recorded as approved. Fill in actual vehicle details, amounts and decisions for the job rather than copying this example as a diagnosis.</p>
          <h3 className="mt-5 font-semibold">Source and limits</h3>
          <p className="mt-2 text-sm text-slate-600">Consumer reference: <a className="underline" href="https://consumer.ftc.gov/articles/0211-auto-repair-basics">FTC — Auto Repair Basics</a>, reviewed January 2, 2027. The FTC discusses written estimates, approval for additional work, completion records and repair warranties. This is our planning worksheet, not an FTC form, a repair instruction or confirmation that local requirements have been met.</p>
          <Link className="mt-5 inline-block font-semibold text-blue-700 underline" href={ctaHref}>Customize the mobile mechanic draft</Link>
          <p className="mt-2 text-sm text-slate-600">Transfer confirmed details into the editor and review the draft before saving or sharing. No saved agreement is changed by reading this page.</p>
        </section>}

        <div className="mt-8 bg-slate-50 border border-slate-200 rounded-xl p-4 flex gap-3 text-left">
          <AlertTriangle className="w-5 h-5 text-slate-600 shrink-0" />
          <p className="text-xs text-slate-500 leading-relaxed">
            <strong>Legal Disclaimer:</strong> MicroFreelanceHub is a software workflow tool, not a law firm. The templates and information provided on this website are for general informational purposes only and do not constitute legal advice.
          </p>
        </div>

      </div>

      {/* 🚀 FAQS */}
      <div className="max-w-4xl mx-auto px-4 py-16 border-t border-slate-100">
        <h2 id="template-questions" className="text-3xl font-bold text-slate-900 mb-8 text-center">Frequently Asked Questions</h2>
        <div className="space-y-6">
          {faqs.map((faq: any, index: number) => (
            <div key={index} className="bg-slate-50 rounded-xl p-6 md:p-8 border border-slate-100">
              <h3 className="font-bold text-slate-900 text-lg md:text-xl mb-3">{templatePublicCopy(faq.q, 'What should both sides review?')}</h3>
              <p className="text-slate-600 leading-relaxed text-lg">{softenLegalClaims(faq.a)}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 pb-20">
          {/parking.*(strip|mark)|strip.*parking/i.test(`${params.slug} ${doc.job_title || ''}`) && <aside className="mb-8 rounded-xl border border-slate-200 p-6"><h2 className="text-xl font-bold text-slate-900">Following up on an unanswered estimate?</h2><p className="my-3 text-slate-700">Organize your open estimates, prepare a follow-up and record the customer’s response.</p><Link href="/quote-follow-up" className="font-semibold text-blue-700 underline">Try the free estimate follow-up tool →</Link></aside>}
          <RelatedRoles currentSlug={params.slug} jobTitle={title} />
      </div>

      {!isReference && (
        <div className="border-y border-gray-200 bg-gray-50 px-4 py-6 print:hidden">
          <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="text-sm font-extrabold text-slate-900">Ready to turn this into a paid client link?</p>
              <p className="text-xs text-slate-500">Add scope, deposit, e-signature, and Stripe payment in one flow.</p>
            </div>
            <Link href={ctaHref} className={`inline-flex min-h-11 items-center justify-center px-5 py-3 rounded-lg text-sm font-semibold text-white ${themeColors}`}>
                {primaryCta}
            </Link>
          </div>
        </div>
      )}

    </div>
  );
}
