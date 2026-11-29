'use client';

import { CARD_SURCHARGE_AVAILABLE, TRANSACTION_COST_GUIDANCE, SURCHARGE_REVIEW_MESSAGE, hasUnverifiedCardSurcharge } from '../../lib/transactionCosts';

import {BrandMark} from '../../components/Brand';
import { useState, useEffect, Suspense } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { useRouter, useParams } from 'next/navigation';
import { refineSOW } from '../../actions/generateSOW'; 
import Link from 'next/link';
import {
  ArrowLeft, Sparkles, Trash2, Repeat, CreditCard, Wand2,
  AlertTriangle, Plus, X, Undo2, Loader2, AlertCircle,
  Briefcase, DollarSign, CalendarClock, CalendarDays, FileSignature, Lock,
  Mail, Clock, CheckCircle, Ban, ChevronDown // Added for timeline
} from 'lucide-react';
import ChangeOrderStarter from '../../components/ChangeOrderStarter';
import PricingModal from '../../components/PricingModal';
import { AuthRequiredModal } from '../../components/modals/AuthRequiredModal';

// Interface for Line Items
interface LineItem {
  id: string;
  description: string;
  quantity: number;
  amount: number;
}

function EditProjectContent() {
  const [formData, setFormData] = useState({
    clientName: '',
    clientEmail: '',
    projectTitle: '',
    taxRate: '',
    deliverables: '',
    description: '',
    dueDate: ''
  });

  // 🆕 Line Items State
  const [lineItems, setLineItems] = useState<LineItem[]>([]);
  const [newItem, setNewItem] = useState({ description: '', quantity: 1, amount: '' });
  const [manualPriceOverride, setManualPriceOverride] = useState(''); // Legacy support

  // Financial Settings
  const [includeFee, setIncludeFee] = useState(false);
  const [depositType, setDepositType] = useState<'none' | '50' | 'fixed'>('none');
  const [fixedDepositAmount, setFixedDepositAmount] = useState('');
  const [paymentTerms, setPaymentTerms] = useState<'immediate' | 'completion' | 'net15' | 'net30' | 'net60'>('immediate');
  
  // Split Payment State
  const [isSplit, setIsSplit] = useState(false);
  const [splitCount, setSplitCount] = useState('2');
  const [splitFrequency, setSplitFrequency] = useState('30'); 

  const [loading, setLoading] = useState(true); 
  const [saving, setSaving] = useState(false);
  // 🆕 PAYMENT TYPE (Now includes 'none')
  const [paymentType, setPaymentType] = useState<'one_time' | 'monthly' | 'none'>('one_time');
  
  // 🛡️ Signature State
  const [original, setOriginal] = useState<any>(null);
  const [saveError, setSaveError] = useState('');
  const [hasSignatures, setHasSignatures] = useState(false);
  const [confirmUpdate, setConfirmUpdate] = useState(false); // Smart Button State
  const [dunningEnabled, setDunningEnabled] = useState(true);

  // Timeline State
  const [projectStatus, setProjectStatus] = useState('Draft');
  const [expandedEmail, setExpandedEmail] = useState<number | null>(null);

  // UI States
  const [showAiRefiner, setShowAiRefiner] = useState(false);
  const [refineText, setRefineText] = useState('');
  const [isRefining, setIsRefining] = useState(false);
  const [undoText, setUndoText] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  
  // Pro & Modal State
  const [isPro, setIsPro] = useState(false);
  const [showPricingModal, setShowPricingModal] = useState(false);
  const [userId, setUserId] = useState('');

  const supabase = createClientComponentClient();
  const router = useRouter();
  const params = useParams();
  const projectId = params.id as string;

  // --- 🧮 CALCULATORS ---
  const calculateFinancials = () => {
    // 1. Line Items Subtotal
    let subtotal = 0;
    
    if (lineItems.length > 0) {
        subtotal = lineItems.reduce((acc, item) => acc + (item.quantity * item.amount), 0);
    } else {
        subtotal = parseFloat(manualPriceOverride) || 0;
    }

    // 2. Tax & Fee
    const taxRate = parseFloat(formData.taxRate) || 0;
    const feeAmount = includeFee ? subtotal * 0.039 : 0;
    const taxAmount = subtotal * (taxRate / 100);
    const grandTotal = subtotal + taxAmount + feeAmount;

    // 3. Deposit Calculation
    let depositAmount = 0;
    if (depositType === '50') {
        depositAmount = grandTotal / 2;
    } else if (depositType === 'fixed') {
        depositAmount = parseFloat(fixedDepositAmount) || 0;
        if (depositAmount > grandTotal) depositAmount = grandTotal;
    } else {
        depositAmount = grandTotal;
    }

    // 4. Split Calculation
    const splits = parseInt(splitCount) || 1;
    const splitAmount = grandTotal / splits;

    return { subtotal, taxAmount, feeAmount, grandTotal, depositAmount, splitAmount };
  };

  const financials = calculateFinancials();

  // --- DYNAMIC CONTENT GENERATORS ---
  const getPaymentTermsText = () => {
    // 🆕 Agreement Only Clause
    if (paymentType === 'none') {
        return `1. PAYMENT TERMS\nThis agreement outlines the scope of work and legal terms. Payment handling is separate from this document and shall be arranged directly between Client and Contractor.`;
    }

    const { depositAmount, grandTotal, splitAmount } = financials;
    const formattedDeposit = depositAmount.toFixed(2);
    const formattedTotal = grandTotal.toFixed(2);
    const remaining = (grandTotal - depositAmount).toFixed(2);

    let termsLabel = "Due upon receipt";
    if (paymentTerms === 'completion') termsLabel = "Due upon completion of services";
    if (paymentTerms === 'net15') termsLabel = "Net 15 (due 15 days after completion)";
    if (paymentTerms === 'net30') termsLabel = "Net 30 (due 30 days after completion)";
    if (paymentTerms === 'net60') termsLabel = "Net 60 (due 60 days after completion)";

    if (paymentType === 'monthly') {
        return `1. PAYMENT TERMS\nServices will be billed monthly at a rate of $${formattedTotal}. Payment is due upon receipt of invoice.`;
    }
    if (isSplit) {
        return `1. PAYMENT TERMS\nThe Total Contract Value of $${formattedTotal} shall be paid in ${splitCount} installments of $${splitAmount.toFixed(2)}. The first installment is due immediately. Subsequent payments are due every ${splitFrequency} days.`;
    }
    if (depositType !== 'none') {
        return `1. PAYMENT TERMS\nA deposit of $${formattedDeposit} is required to begin work. The remaining balance ($${remaining}) is ${termsLabel}.`;
    }
    return `1. PAYMENT TERMS\nFull payment of $${formattedTotal} is required. Terms: ${termsLabel}.`;
  };

  // 1. Fetch Data
  useEffect(() => {
    const fetchData = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) { router.push('/login?mode=signin'); return; }
        setUserId(user.id);

        const { data: profile } = await supabase.from('profiles').select('is_pro').eq('id', user.id).single();
        if (profile) setIsPro(profile.is_pro);

        const { data: project, error } = await supabase.from('sow_documents').select('*').eq('id', projectId).single();

        if (error || !project || project.user_id !== user.id) {
            alert('Project not found');
            router.push('/dashboard');
            return;
        }

        if (project.signed_by || project.provider_sign) {
            setHasSignatures(true);
        }

        setProjectStatus(project.status || 'Draft');

        setFormData({
            clientName: project.client_name || '',
            clientEmail: project.client_data?.email || '',
            projectTitle: project.title || '',
            taxRate: project.tax_rate?.toString() || '',
            deliverables: project.deliverables || '',
            description: '',
            dueDate: project.due_date ? new Date(project.due_date).toISOString().split('T')[0] : ''
        });
        setOriginal(project);
        setDunningEnabled(project.dunning_enabled !== false);
        setPaymentType(project.payment_type || 'one_time');

        // Load Line Items
        if (project.line_items && Array.isArray(project.line_items) && project.line_items.length > 0) {
            const cleanItems: LineItem[] = [];
            let foundFee = false;
            project.line_items.forEach((item: any) => {
                if (hasUnverifiedCardSurcharge([item])) {
                    foundFee = true;
                } else {
                    cleanItems.push({
                        id: item.id || Math.random().toString(36).substr(2, 9),
                        description: item.description,
                        quantity: parseFloat(item.quantity) || 1,
                        amount: parseFloat(item.amount) || 0
                    });
                }
            });
            setLineItems(cleanItems);
            setIncludeFee(foundFee);
        } else {
            // Legacy Support: No items? Set manual price.
            setManualPriceOverride(project.price?.toString() || '');
            setLineItems([]);
        }

        // Load Payment Schedule
        if (project.payment_schedule_structured) {
            const sched = project.payment_schedule_structured;
            if (sched.type === 'split') {
                setIsSplit(true);
                setSplitCount(sched.splitCount?.toString() || '2');
                setSplitFrequency(sched.splitFrequency?.toString() || '30');
            } else {
                setDepositType(sched.type || 'none');
                if (sched.depositAmount) setFixedDepositAmount(sched.depositAmount.toString());
            }
            if (sched.paymentTerms) setPaymentTerms(sched.paymentTerms);
        }

        setLoading(false);
    };
    fetchData();
  }, [supabase, router, projectId]);

  // Update Contract Text (Sync with Settings)
  useEffect(() => {
    if (!loading && formData.deliverables) {
        const fullText = formData.deliverables;
        const termsStartMarker = "1. PAYMENT TERMS";
        const termsEndMarker = "2. OWNERSHIP & RIGHTS";
        const startIndex = fullText.indexOf(termsStartMarker);
        const endIndex = fullText.indexOf(termsEndMarker);

        if (startIndex !== -1 && endIndex !== -1) {
            const beforeTerms = fullText.substring(0, startIndex);
            const afterTerms = fullText.substring(endIndex);
            const newTerms = getPaymentTermsText();
            const currentTermsSection = fullText.substring(startIndex, endIndex);
            // Loose check to prevent loops
            if (!currentTermsSection.includes(newTerms.split('\n')[1])) { 
                  setFormData(prev => ({ ...prev, deliverables: beforeTerms + newTerms + "\n\n" + afterTerms }));
            }
        }
    }
  }, [depositType, fixedDepositAmount, paymentType, paymentTerms, includeFee, formData.taxRate, lineItems, loading, isSplit, splitCount, splitFrequency, manualPriceOverride]);

  // --- HANDLERS ---
  const handleAddItem = () => {
    if (!newItem.description || !newItem.amount) return;
    setLineItems([...lineItems, { 
        id: Math.random().toString(36).substr(2, 9),
        description: newItem.description, 
        quantity: newItem.quantity, 
        amount: parseFloat(newItem.amount) 
    }]);
    setNewItem({ description: '', quantity: 1, amount: '' });
  };

  const handleRemoveItem = (id: string) => {
    const updated = lineItems.filter(item => item.id !== id);
    setLineItems(updated);
    if (updated.length === 0 && manualPriceOverride === '') setManualPriceOverride(''); 
  };

  const handleClearContent = () => {
    if (confirmClear) {
        setFormData(prev => ({ ...prev, deliverables: '' }));
        setUndoText('');
        setConfirmClear(false);
    } else {
        setConfirmClear(true);
        setTimeout(() => setConfirmClear(false), 3000);
    }
  };

  const handleUndo = () => {
    if (undoText) {
      setFormData(prev => ({ ...prev, deliverables: undoText }));
      setUndoText(''); 
    }
  };

  const handleRefine = async () => {
    if (!refineText) return;
    setIsRefining(true);
    setUndoText(formData.deliverables);
    const fullText = formData.deliverables;
    
    const scopeStartMarker = "2. SCOPE OF SERVICES";
    const nextSectionMarker = "3. "; 

    const startIndex = fullText.indexOf(scopeStartMarker);
    const endIndex = fullText.indexOf(nextSectionMarker, startIndex + scopeStartMarker.length);

    if (startIndex === -1 || endIndex === -1) {
        const result = await refineSOW(fullText, financials.subtotal, refineText);
        if (result) setFormData(prev => ({ ...prev, deliverables: result.deliverables }));
    } else {
        const headerPart = fullText.substring(0, startIndex);
        const scopePart = fullText.substring(startIndex, endIndex);
        const footerPart = fullText.substring(endIndex);

        const safeInstruction = `${refineText} (INSTRUCTION: Rewrite this scope section professionally. Keep the header '2. SCOPE OF SERVICES'.)`;
        const result = await refineSOW(scopePart, financials.subtotal, safeInstruction);

        if (result) {
            const newDoc = headerPart + result.deliverables + "\n\n" + footerPart;
            setFormData(prev => ({ ...prev, deliverables: newDoc }));
        }
    }

    setRefineText(""); 
    setIsRefining(false);
    setShowAiRefiner(false); 
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (paymentType !== 'none' && (includeFee || hasUnverifiedCardSurcharge(lineItems))) { setSaveError(SURCHARGE_REVIEW_MESSAGE); return; }

    
    // 🚩 SMART SIGNATURE WARNING
    if(hasSignatures){setSaveError('Signed terms cannot be replaced. Use the separate change order.');return;}

    setSaving(true);
    setSaveError('');
    
    // Prepare Line Items
    let finalLineItems = [...lineItems];
    // If no items, assume manual price override is a single item
    if (finalLineItems.length === 0 && financials.subtotal > 0 && paymentType !== 'none') {
        finalLineItems.push({
            id: 'auto-generated',
            description: 'Project Service Fee',
            quantity: 1,
            amount: financials.subtotal
        });
    }

    if (includeFee && paymentType !== 'none') {
        finalLineItems.push({
            id: 'fee-auto',
            description: `Payment Processing Fee (3.9%)`, 
            quantity: 1,
            amount: financials.feeAmount
        });
    }

    // ⚡ FIX: Force Update the Financial Summary Section
    let finalDeliv = formData.deliverables;
    const summaryMarker = "--------------------------------------------------\nFINANCIAL SUMMARY";
    
    // If it exists, cut it off so we can regenerate it fresh
    if (finalDeliv.includes(summaryMarker)) {
        finalDeliv = finalDeliv.split(summaryMarker)[0].trim();
    }

    // Append fresh summary ONLY if payment involved
    if (paymentType !== 'none') {
        finalDeliv += `\n\n${summaryMarker}\n`;
        if(lineItems.length > 0) {
            lineItems.forEach(item => {
                finalDeliv += `${item.description} (x${item.quantity}): $${(item.amount * item.quantity).toFixed(2)}\n`;
            });
        } else {
            finalDeliv += `Service Fee: $${financials.subtotal.toFixed(2)}\n`;
        }
        
        finalDeliv += `--------------------------------------------------\n`;
        finalDeliv += `Subtotal: $${financials.subtotal.toFixed(2)}\n`;
        
        if (parseFloat(formData.taxRate) > 0) {
            finalDeliv += `Tax (${formData.taxRate}%): $${financials.taxAmount.toFixed(2)}\n`;
        }
        if (includeFee) {
            finalDeliv += `Processing Fee (3.9%): $${financials.feeAmount.toFixed(2)}\n`; 
        }
        
        finalDeliv += `\nTOTAL CONTRACT VALUE: $${financials.grandTotal.toFixed(2)}\n`;
        
        if (isSplit) {
            finalDeliv += `\n*** SPLIT PAYMENT PLAN ***\n`;
            finalDeliv += `${splitCount} payments of $${financials.splitAmount.toFixed(2)} (Every ${splitFrequency} days)`;
        } else if (depositType !== 'none') {
            finalDeliv += `\n*** REQUIRED DEPOSIT: $${financials.depositAmount.toFixed(2)} ***\n`;
            finalDeliv += `(Remaining $${(financials.grandTotal - financials.depositAmount).toFixed(2)} due upon completion)`;
        }
    }

    const { data: saved, error } = await supabase
        .from('sow_documents')
        .update({
            client_name: formData.clientName,
            client_data: {
                name: formData.clientName,
                email: formData.clientEmail
            },
            title: formData.projectTitle,
            price: paymentType === 'none' ? 0 : financials.grandTotal, // Zero price if agreement only
            line_items: finalLineItems,
            deliverables: finalDeliv,
            due_date: formData.dueDate || null,
            dunning_enabled: dunningEnabled,
            payment_type: paymentType,
            payment_schedule_structured: {
                type: isSplit ? 'split' : depositType,
                depositAmount: isSplit ? financials.splitAmount : financials.depositAmount,
                remainingAmount: financials.grandTotal - (isSplit ? financials.splitAmount : financials.depositAmount),
                paymentTerms: paymentTerms,
                splitCount: isSplit ? splitCount : null,
                splitFrequency: isSplit ? splitFrequency : null
            },
            // 🧹 RESET SIGNATURES
            status: 'Draft',
            signed_by: null,
            provider_sign: null
        })
        .eq('id', projectId)
        .eq('user_id', userId)
        .eq('document_version',original.document_version).select('id').maybeSingle();

    if (!error && saved) router.push('/dashboard');
    else setSaveError('Your changes were not saved. This agreement may have changed or been signed. Keep your draft and reload the saved agreement before retrying.');
    setSaving(false);
  };

  const renderHeader = () => (
    <div className="bg-white border-b border-gray-200 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/dashboard" aria-label="Back to agreements" className="text-gray-600 hover:text-gray-900 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <span className="d4-change-header-label text-sm text-slate-600">Agreement editor</span>
        </div>
        <div className="flex items-center gap-3">
            <BrandMark/>
            <span className="text-sm font-bold text-gray-900">MicroFreelanceHub</span>
        </div>
      </div>
    </div>
  );

  // Helper: Calculate scheduled date for dunning stage
  const calculateScheduledDate = (daysFromDue: number): string => {
    if (!formData.dueDate) return 'N/A';
    const dueDate = new Date(formData.dueDate);
    const scheduledDate = new Date(dueDate.getTime() + daysFromDue * 24 * 60 * 60 * 1000);
    return scheduledDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  // Helper: Get timeline node status & label
  const getTimelineStatus = (daysFromDue: number): { label: string; color: string; icon: any; bgColor: string } => {
    if (projectStatus === 'paid') {
      return {
        label: 'Canceled - Invoice Paid',
        color: 'text-green-700',
        bgColor: 'bg-green-50 border-green-200',
        icon: CheckCircle
      };
    }
    if (!dunningEnabled) {
      return {
        label: 'Paused',
        color: 'text-gray-600',
        bgColor: 'bg-gray-100 border-gray-200',
        icon: Ban
      };
    }
    return {
      label: `Scheduled for ${calculateScheduledDate(daysFromDue)}`,
      color: 'text-blue-700',
      bgColor: 'bg-blue-50 border-blue-200',
      icon: Clock
    };
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center text-gray-500 font-medium">Loading project...</div>;

  if(hasSignatures&&original)return <main className="min-h-screen bg-slate-50 p-6"><section className="mx-auto max-w-4xl"><Link href={"/sow/"+projectId} className="underline">View retained signed agreement</Link><h1 className="mt-6 text-3xl font-semibold">Keep the signed terms. Describe the addition separately.</h1><p className="my-4">Existing text, signatures and payment history cannot be replaced here. This change order creates a separate draft referencing the original.</p><ChangeOrderStarter original={original}/></section></main>;

  return (
    <div className="d4-change min-h-screen bg-[#f6f8f7]">
      <div className="absolute inset-0 h-full w-full bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none z-0"></div>

      {renderHeader()}
      <nav aria-label="Breadcrumb" className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 text-sm"><ol className="flex flex-wrap gap-2"><li><Link href="/workspace">Overview</Link></li><li><span aria-hidden="true"> / </span><Link href="/dashboard">Agreements</Link></li><li><span aria-hidden="true"> / </span><span aria-current="page">{hasSignatures ? 'Prepare change order' : 'Edit agreement'}</span></li></ol></nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10">
        
        <p className="d4-eyebrow">Scope changes / Agreement review</p>
        <h1 className="mt-3 text-3xl font-semibold">{hasSignatures ? 'Extra work deserves a clear agreement.' : 'Review your agreement.'}</h1>
        <p className="mt-3 mb-6 text-sm text-slate-600">Keep scope, price and timing together. Approval and payment are separate steps.</p>
        {original && hasSignatures && <ChangeOrderStarter original={original} />}
        <h2 className="mt-8 text-xl font-semibold">{hasSignatures ? 'Or revise the existing agreement' : 'Edit your saved draft'}</h2>
        <p className="mt-2 text-sm text-slate-600">{hasSignatures ? 'The editor below replaces this saved document after confirmation. Use the separate change order above to leave it unchanged.' : 'Review the scope, client details and payment settings before saving.'}</p>
        {original && <section className="d4-change-comparison" aria-label="Original and revised agreement">
          <article className="d4-surface"><p className="d4-eyebrow">Currently saved agreement</p><h2 className="mt-3 text-xl font-semibold">{original.title}</h2><p className="d4-status mt-3">{original.status || 'Draft'}{hasSignatures ? ' · Signatures on file' : ''}</p>
            <dl className="d4-review-list"><div><dt>Saved total</dt><dd>${Number(original.price || 0).toFixed(2)}</dd></div><div><dt>Payment due date</dt><dd>{original.due_date || 'Not set'}</dd></div></dl>
            <details className="mt-4"><summary className="text-sm text-blue-700 cursor-pointer">Read saved scope</summary><p className="mt-3 text-sm whitespace-pre-wrap break-words">{original.deliverables}</p></details>
          </article>
          <article className="d4-surface"><p className="d4-eyebrow">Proposed revision / Not saved</p><h2 className="mt-3 text-xl font-semibold">{formData.projectTitle || 'Untitled agreement'}</h2>
            <dl className="d4-review-list"><div><dt>Revised total</dt><dd>${(paymentType === 'none' ? 0 : financials.grandTotal).toFixed(2)}</dd></div><div><dt>Change in total</dt><dd>${((paymentType === 'none' ? 0 : financials.grandTotal) - Number(original.price || 0)).toFixed(2)}</dd></div><div><dt>Revised payment due date</dt><dd>{formData.dueDate || 'Not set'}</dd></div></dl>
            <p className="mt-4 text-sm leading-6 text-slate-600">Describe timeline changes in the scope below. Updating revises this agreement; it does not create a separately approved add-on or take payment.</p>
          </article>
        </section>}
        {saveError && <div role="alert" className="d4-recovery mb-6">{saveError}</div>}
        {/* ⚠️ SIGNATURE WARNING BANNER */}
        {hasSignatures && (
            <div className="mb-6 bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-3 items-start animate-in slide-in-from-top-2">
                <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                    <h3 className="text-sm font-bold text-amber-800">Explicit re-approval required.</h3><Link href={`/sow/${projectId}`} target="_blank" className="text-sm text-amber-900 underline">Open current agreement to download (new tab)</Link>
                    <p className="text-sm text-amber-700 mt-1">Updating replaces the saved terms, removes all signatures and resets this agreement to "Draft". Download the current agreement before proceeding if you need a copy. The client must review and sign again; existing payment receipts are not changed.</p>
                </div>
            </div>
        )}

        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="d4-direct-editor flex flex-col lg:flex-row h-full">
              
              {/* MAIN EDITOR COLUMN */}
              <div className="flex-1 p-8 md:p-10 border-r border-gray-200">
                <form onSubmit={handleSubmit} className="space-y-6 h-full flex flex-col">
                  <div>
                    <input type="text" required className="w-full px-0 py-2 text-3xl font-bold text-gray-900 border-none focus:ring-0 placeholder-gray-300" value={formData.projectTitle} onChange={(e) => setFormData({ ...formData, projectTitle: e.target.value })} aria-label="Agreement title" placeholder="Untitled Agreement" />
                  </div>

                  <div className="flex items-center justify-between border-b border-gray-200 pb-4">
                    <div className="flex items-center gap-4">
                        <span className="text-xs font-bold text-gray-600 uppercase tracking-wider">EDIT MODE</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <button type="button" onClick={() => isPro ? setShowAiRefiner(!showAiRefiner) : setShowPricingModal(true)} className={`text-sm font-bold flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${isPro ? 'text-indigo-600 hover:bg-indigo-50' : 'text-gray-500 hover:text-gray-900'}`}><Wand2 className="w-4 h-4" /> {isPro ? (showAiRefiner ? 'Close AI' : 'Use AI Assistant') : 'Unlock AI'}</button>
                        <div className="h-4 w-px bg-gray-200"></div>
                        <button type="button" onClick={handleUndo} disabled={!undoText} className={`text-sm font-bold flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${!undoText ? 'text-gray-300 cursor-not-allowed' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'}`}><Undo2 className="w-4 h-4" /> Undo</button>
                        <div className="h-4 w-px bg-gray-200"></div>
                        <button type="button" onClick={handleClearContent} className={`text-sm font-bold flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${confirmClear ? 'bg-red-50 text-red-600 border border-red-200' : 'text-gray-500 hover:text-red-600 hover:bg-gray-50'}`}>{confirmClear ? <><AlertCircle className="w-4 h-4" /> Are you sure?</> : <><Trash2 className="w-4 h-4" /> Clear</>}</button>
                    </div>
                  </div>

                  {showAiRefiner && (
                      <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-100 animate-in slide-in-from-top-2 flex gap-3 items-center">
                        <input type="text" aria-label="AI editing instructions" value={refineText} onChange={(e) => setRefineText(e.target.value)} placeholder="e.g. 'Add a $500 rush fee to the pricing section'" className="flex-1 px-4 py-2 rounded-lg border border-indigo-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm" onKeyDown={(e) => e.key === 'Enter' && handleRefine()} />
                        <button type="button" onClick={handleRefine} disabled={isRefining || !refineText} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-bold text-sm transition-colors shadow-sm flex items-center gap-2">
                          {isRefining ? <><Loader2 className="w-4 h-4 animate-spin" /> Refining...</> : <><Sparkles className="w-4 h-4" /> Update</>}
                        </button>
                      </div>
                    )}

                  <textarea aria-label="Agreement text" required className="w-full flex-1 resize-none font-sans text-base leading-7 focus:outline-none text-gray-800 p-6 bg-gray-50 rounded-lg border border-gray-200 focus:bg-white focus:ring-2 focus:ring-indigo-500 transition-all min-h-[400px] md:min-h-0" value={formData.deliverables} onChange={(e) => setFormData({ ...formData, deliverables: e.target.value })} placeholder="Start typing your agreement here..." />
                </form>
              </div>

              {/* SIDEBAR */}
              <div className="w-full lg:w-[450px] bg-gray-50/50 p-8 md:p-10 flex flex-col h-full overflow-y-auto">
                  <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2"><CreditCard className="w-5 h-5"/> Contract Details</h3>
                  <div className="space-y-6 flex-1">
                    <div><label className="block text-sm font-bold text-gray-700 mb-2">Client Name</label><input required type="text" className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-white" value={formData.clientName} onChange={(e) => setFormData({...formData, clientName: e.target.value})} aria-label="Client name" placeholder="e.g. John Smith" /></div>

                    <div><label className="block text-sm font-bold text-gray-700 mb-2">Client Email</label><input required type="email" className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-white" value={formData.clientEmail} onChange={(e) => setFormData({...formData, clientEmail: e.target.value})} aria-label="Client email" placeholder="e.g. john@example.com" /></div>

                    <div><label className="block text-sm font-bold text-gray-700 mb-2">Payment Due Date</label><input aria-label="Payment due date" type="date" className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-white" value={formData.dueDate} onChange={(e) => setFormData({...formData, dueDate: e.target.value})} /></div>

                    <div className="flex items-center justify-between bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
                      <div><label htmlFor="dunning-toggle" className="text-sm font-bold text-gray-700 cursor-pointer">Automated Late Reminders</label><p className="text-xs text-gray-500 mt-1">Send dunning emails if invoice is unpaid</p></div>
                      <button
                        id="dunning-toggle"
                        role="switch" aria-checked={dunningEnabled}
                        type="button"
                        onClick={() => setDunningEnabled(!dunningEnabled)}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${dunningEnabled ? 'bg-green-600' : 'bg-gray-300'}`}
                      >
                        <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${dunningEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
                      </button>
                    </div>

                    {/* 🆕 PAYMENT STRUCTURE SELECTOR */}
                    <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                       <label className="block text-xs font-bold text-gray-500 uppercase mb-3">Structure</label>
                       <div className="flex gap-2">
                          <button 
                             onClick={() => setPaymentType('one_time')}
                             className={`flex-1 py-2 rounded-lg text-xs font-bold border transition-all flex items-center justify-center gap-2 ${paymentType === 'one_time' ? 'bg-black text-white border-black' : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'}`}
                          >
                             <Briefcase className="hidden sm:block w-4 h-4" aria-hidden="true" /> <span>One-Time</span>
                          </button>
                          <button 
                             onClick={() => setPaymentType('monthly')}
                             className={`flex-1 py-2 rounded-lg text-xs font-bold border transition-all flex items-center justify-center gap-2 ${paymentType === 'monthly' ? 'bg-black text-white border-black' : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'}`}
                          >
                             <CalendarDays className="hidden sm:block w-4 h-4" aria-hidden="true" /> <span>Monthly</span>
                          </button>
                          
                          {/* 🆕 AGREEMENT ONLY (PRO FEATURE) - FIXED ALIGNMENT */}
                          <button 
                             onClick={() => {
                                 if (!isPro) {
                                     setShowPricingModal(true);
                                 } else {
                                     setPaymentType('none');
                                     setLineItems([]); // Clear money items
                                     setManualPriceOverride('0'); // Free
                                 }
                             }}
                             className={`flex-1 py-2 px-2 rounded-lg text-xs font-bold border transition-all flex flex-col sm:flex-row items-center justify-center gap-1.5 ${paymentType === 'none' ? 'bg-black text-white border-black' : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'}`}
                          >
                             {isPro ? <FileSignature className="w-4 h-4 flex-shrink-0" /> : <Lock className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />}
                             <span className="leading-tight text-center">Agreement Only</span>
                          </button>
                       </div>
                    </div>

                    {/* 🆕 HIDE MONEY SECTIONS IF AGREEMENT ONLY */}
                    {paymentType !== 'none' && (
                        <>
                            {/* 🆕 INVOICE BUILDER (Trades Upgrade) */}
                            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm animate-in fade-in slide-in-from-top-2">
                               <label className="block text-xs font-bold text-gray-500 uppercase mb-3">Itemized Invoice</label>
                               
                               {/* Add Item Row */}
                               <div className="flex gap-2 items-end mb-4">
                                  <div className="flex-1">
                                     <input className="w-full p-2 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:bg-white transition-colors" placeholder="Item (e.g. Labor)" value={newItem.description} onChange={(e) => setNewItem({ ...newItem, description: e.target.value })} />
                                  </div>
                                  <div className="w-16">
                                     <input type="number" className="w-full p-2 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:bg-white text-center" placeholder="Qty" value={newItem.quantity} onChange={(e) => setNewItem({ ...newItem, quantity: parseInt(e.target.value) || 1 })} />
                                  </div>
                                  <div className="w-20">
                                     <input type="number" className="w-full p-2 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:bg-white" placeholder="Price" value={newItem.amount} onChange={(e) => setNewItem({ ...newItem, amount: e.target.value })} />
                                  </div>
                                  <button aria-label="Add invoice item" onClick={handleAddItem} className="p-2 bg-black text-white rounded-lg hover:bg-gray-800"><Plus className="w-4 h-4" /></button>
                               </div>

                               {/* Items List */}
                               {lineItems.length > 0 ? (
                                   <div className="space-y-2 mb-4">
                                       {lineItems.map((item) => (
                                           <div key={item.id} className="flex justify-between items-center text-sm bg-gray-50 p-2 rounded-lg border border-gray-100 group">
                                                   <div className="flex-1"><span className="font-medium text-gray-900">{item.description}</span> <span className="text-gray-600 text-xs">x{item.quantity}</span></div>
                                                   <div className="flex items-center gap-3">
                                                       <span className="font-mono font-bold">${(item.amount * item.quantity).toFixed(2)}</span>
                                                       <button aria-label={`Remove ${item.description || 'invoice item'}`} onClick={() => handleRemoveItem(item.id)} className="text-gray-300 hover:text-red-500"><X className="w-3 h-3" /></button>
                                                   </div>
                                           </div>
                                       ))}
                                   </div>
                               ) : (
                                   <div className="mb-4">
                                       <label className="block text-[10px] font-bold text-gray-600 uppercase mb-1">Manual Total Price</label>
                                       <div className="relative">
                                           <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-bold">$</span>
                                           <input type="number" className="w-full pl-7 p-2 border border-gray-200 rounded-lg font-bold text-gray-900" placeholder="0.00" aria-label="Manual Total Price" value={manualPriceOverride} onChange={(e) => setManualPriceOverride(e.target.value)} />
                                       </div>
                                   </div>
                               )}
                            </div>

                            <div className="animate-in fade-in slide-in-from-top-3">
                                <label className="block text-sm font-bold text-gray-700 mb-2">Tax Rate (%)</label>
                                <div className="relative"><input type="number" placeholder="0" className="w-full pl-4 pr-8 py-3 rounded-xl border border-gray-200 bg-white" aria-label="Tax rate" value={formData.taxRate} onChange={(e) => setFormData({ ...formData, taxRate: e.target.value })} /><span className="absolute right-4 top-3.5 text-gray-500 font-bold">%</span></div>
                                
                                <div className="flex items-center gap-2 mt-4 select-none">
                                    <input type="checkbox" id="fee-toggle" checked={includeFee} disabled={!includeFee && !CARD_SURCHARGE_AVAILABLE} onChange={(e) => setIncludeFee(e.target.checked && CARD_SURCHARGE_AVAILABLE)} className="w-4 h-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500 cursor-pointer"/>
                                    <label htmlFor="fee-toggle" className="text-sm font-bold text-gray-700 cursor-pointer">Separate credit-card surcharge — not yet available <span className="block text-xs font-normal text-gray-500">{TRANSACTION_COST_GUIDANCE}</span></label>
                                </div>
                            </div>

                            {/* Deposit & Terms Section */}
                            {paymentType === 'one_time' && (
                                <div className="pt-6 border-t border-gray-200 space-y-4 animate-in fade-in slide-in-from-top-4">
                                    {/* Split Payment Toggle */}
                                    <div className="flex justify-between items-center mb-1">
                                        <label className="block text-sm font-bold text-gray-700">Split into Installments?</label>
                                        <button 
                                            aria-label="Split into installments" role="switch" aria-checked={isSplit}
                                            onClick={() => { setIsSplit(!isSplit); setDepositType('none'); }}
                                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${isSplit ? 'bg-black' : 'bg-gray-200'}`}
                                        >
                                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${isSplit ? 'translate-x-6' : 'translate-x-1'}`} />
                                        </button>
                                    </div>

                                    {isSplit ? (
                                        <div className="space-y-3 bg-gray-50 p-4 rounded-xl border border-gray-200 animate-in fade-in slide-in-from-top-1">
                                            <div className="flex gap-4">
                                                <div className="flex-1">
                                                    <label className="text-xs font-bold text-gray-500 uppercase">Payments</label>
                                                    <input type="number" aria-label="Number of payments" value={splitCount} onChange={(e) => setSplitCount(e.target.value)} className="w-full mt-1 px-3 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-black text-center" />
                                                </div>
                                                <div className="flex-1">
                                                    <label className="text-xs font-bold text-gray-500 uppercase">Every (Days)</label>
                                                    <input type="number" aria-label="Days between payments" value={splitFrequency} onChange={(e) => setSplitFrequency(e.target.value)} className="w-full mt-1 px-3 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-black text-center" />
                                                </div>
                                            </div>
                                            <div className="text-xs text-center text-gray-500 font-medium">
                                                {splitCount} payments of ${financials.splitAmount.toFixed(2)}
                                            </div>
                                        </div>
                                    ) : (
                                        <div>
                                            <label className="block text-sm font-bold text-gray-700 mb-2">Require Deposit?</label>
                                            <div className="flex gap-2">
                                                <button type="button" onClick={() => setDepositType('none')} className={`px-4 py-2 rounded-lg text-sm font-bold border transition-all ${depositType === 'none' ? 'bg-black text-white border-black' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}>None</button>
                                                <button type="button" onClick={() => setDepositType('50')} className={`px-4 py-2 rounded-lg text-sm font-bold border transition-all ${depositType === '50' ? 'bg-black text-white border-black' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}>50%</button>
                                                <button type="button" onClick={() => setDepositType('fixed')} className={`px-4 py-2 rounded-lg text-sm font-bold border transition-all ${depositType === 'fixed' ? 'bg-black text-white border-black' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}>Fixed $</button>
                                            </div>
                                            {depositType === 'fixed' && (
                                                <div className="mt-2 relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-bold">$</span><input type="number" placeholder="500.00" className="w-full pl-7 px-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-black" aria-label="Fixed deposit amount" value={fixedDepositAmount} onChange={(e) => setFixedDepositAmount(e.target.value)} /></div>
                                            )}
                                        </div>
                                    )}

                                    {!isSplit && (
                                        <div>
                                            <label className="block text-sm font-bold text-gray-700 mb-2">Balance Due Date</label>
                                            <div className="relative">
                                                <select aria-label="Balance due terms"
                                                    className="w-full appearance-none px-4 py-3 rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-black cursor-pointer text-sm font-medium"
                                                    value={paymentTerms}
                                                    onChange={(e) => setPaymentTerms(e.target.value as any)}
                                                >
                                                    <option value="immediate">Due Upon Receipt</option>
                                                    <option value="completion">Due Upon Completion</option>
                                                    <option value="net15">Net 15 (15 Days Later)</option>
                                                    <option value="net30">Net 30 (30 Days Later)</option>
                                                    <option value="net60">Net 60 (60 Days Later)</option>
                                                </select>
                                                <CalendarClock className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600 pointer-events-none" />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </>
                    )}
                  </div>

                  <div className="mt-8">
                      {paymentType === 'none' ? (
                          <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-lg mb-6 flex flex-col items-center justify-center text-center animate-in zoom-in-95">
                              <div className="bg-slate-800 p-3 rounded-full mb-3"><FileSignature className="w-8 h-8 text-indigo-400" /></div>
                              <h3 className="text-lg font-bold text-white">Agreement Only</h3>
                              <p className="text-slate-400 text-xs mt-1 max-w-[200px]">This contract collects signatures but requires no payment through MicroFreelance.</p>
                          </div>
                      ) : (
                          <div className="d4-money-summary bg-slate-900 text-white p-6 rounded-2xl shadow-lg mb-6 animate-in zoom-in-95">
                            <div className="flex justify-between items-center mb-1"><span className="text-slate-400 text-sm font-medium">Subtotal</span><span className="text-slate-300 font-bold">${financials.subtotal.toFixed(2)}</span></div>
                            
                            {parseFloat(formData.taxRate) > 0 && (<div className="flex justify-between items-center mb-1 pb-1 border-b border-slate-800/50"><span className="text-slate-400 text-sm font-medium">Tax ({formData.taxRate}%)</span><span className="text-slate-300 font-bold">+${financials.taxAmount.toFixed(2)}</span></div>)}
                            {includeFee && (<div className="flex justify-between items-center mb-3 pb-3 border-b border-slate-800"><span className="text-slate-400 text-sm font-medium">Processing Fee (3.9%)</span><span className="text-slate-300 font-bold">+${financials.feeAmount.toFixed(2)}</span></div>)}

                            <div className="flex justify-between items-end mb-4"><span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Total Contract Value</span><div className="text-right leading-none"><span className="text-3xl font-bold">${financials.grandTotal.toFixed(2)}</span></div></div>
                            
                            {/* DEPOSIT DISPLAY */}
                            {!isSplit && depositType !== 'none' && paymentType === 'one_time' && (
                                <div className="bg-emerald-900/50 border border-emerald-800 rounded-lg p-3 flex justify-between items-center animate-in fade-in slide-in-from-bottom-2">
                                    <span className="text-emerald-400 text-sm font-bold uppercase tracking-wider">Due Now (Deposit)</span>
                                    <span className="text-xl font-bold text-white">${financials.depositAmount.toFixed(2)}</span>
                                </div>
                            )}

                            {/* SPLIT DISPLAY */}
                            {isSplit && (
                                <div className="bg-indigo-900/50 border border-indigo-800 rounded-lg p-3 flex justify-between items-center animate-in fade-in slide-in-from-bottom-2">
                                    <span className="text-indigo-300 text-sm font-bold uppercase tracking-wider">Per Payment</span>
                                    <span className="text-xl font-bold text-white">${financials.splitAmount.toFixed(2)}</span>
                                </div>
                            )}

                             {/* MONTHLY RETAINER DISPLAY */}
                             {paymentType === 'monthly' && (
                                <div className="bg-blue-900/50 border border-blue-800 rounded-lg p-3 flex justify-between items-center animate-in fade-in slide-in-from-bottom-2">
                                    <span className="text-blue-300 text-sm font-bold uppercase tracking-wider">Billed Monthly</span>
                                    <span className="text-xl font-bold text-white">${financials.grandTotal.toFixed(2)}</span>
                                </div>
                            )}
                          </div>
                      )}
                      
                      {/* ⚡ SMART BUTTON: Changes if Signatures Exist */}
                        <button 
                          onClick={handleSubmit} 
                          disabled={saving} 
                          className={`w-full font-bold py-4 rounded-xl transition-all shadow-md hover:shadow-lg text-lg transform hover:-translate-y-0.5 ${confirmUpdate ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-black text-white hover:bg-gray-900'}`}
                        >
                          {saving ? <><Loader2 className="w-5 h-5 animate-spin inline-block mr-2"/>Updating...</> : (confirmUpdate ? '⚠️ Reset Signatures & Update?' : 'Update Contract')}
                        </button>
                      <p className="text-center text-xs text-gray-600 mt-4 leading-relaxed max-w-sm mx-auto">By clicking Update, you agree to the <Link href="/terms-of-service" className="underline hover:text-gray-600">Terms</Link>. You acknowledge that editing this document will require re-signing by all parties.</p>
                  </div>
              </div>
            </div>
        </div>
      </div>

      {/* AUTOMATED COLLECTIONS TIMELINE */}
      <div className="mt-8 bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-8 md:p-10">
          {/* Header */}
          <div className="mb-8">
            <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <Mail className="w-5 h-5 text-blue-600" />
              Automated Collections
            </h3>
            <p className="text-sm text-gray-600 mt-2">
              Our system automatically sends reminder emails if this invoice remains unpaid after the due date. You can disable this feature using the toggle in the Contract Details panel.
            </p>
          </div>

          {/* Timeline */}
          <div className="relative space-y-4">
            {[
              { day: 3, title: 'Day 3 Gentle Reminder', color: 'blue', snippet: 'A friendly reminder that your invoice is now a few days overdue. Please prioritize payment.' },
              { day: 5, title: 'Day 5 Second Notice', color: 'blue', snippet: 'A follow-up reminder with invoice details. If you\'ve already paid, please disregard.' },
              { day: 10, title: 'Day 10 Overdue Warning', color: 'amber', snippet: 'Your account is now significantly overdue. Prompt payment is required to avoid service interruption.' },
              { day: 15, title: 'Day 15 Firm Notice', color: 'amber', snippet: 'Final reminder before escalation. Please remit payment immediately to resolve this matter.' },
              { day: 30, title: 'Day 30 Final Legal Demand', color: 'red', snippet: 'Final notice. Failure to pay may result in legal action, suspension of services, or collection proceedings.' }
            ].map((stage, idx) => {
              const status = getTimelineStatus(stage.day);
              const StatusIcon = status.icon;

              return (
                <div key={idx} className={`border rounded-xl p-5 transition-all ${status.bgColor}`}>
                  {/* Timeline Item Header */}
                  <div className="flex items-start gap-4">
                    <div className={`mt-1 p-2 rounded-full ${stage.color === 'red' ? 'bg-red-100' : stage.color === 'amber' ? 'bg-amber-100' : 'bg-blue-100'}`}>
                      <StatusIcon className={`w-5 h-5 ${status.color}`} />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-bold text-gray-900">{stage.title}</h4>
                      <p className={`text-sm font-medium mt-1 ${status.color}`}>
                        {status.label}
                      </p>
                    </div>

                    {/* Preview Email Button */}
                    <button
                      type="button"
                      onClick={() => setExpandedEmail(expandedEmail === idx ? null : idx)}
                      className="flex-shrink-0 px-3 py-2 rounded-lg border border-gray-300 hover:border-gray-400 bg-white text-gray-700 text-sm font-medium transition-colors flex items-center gap-2"
                    >
                      Preview <ChevronDown className={`w-4 h-4 transition-transform ${expandedEmail === idx ? 'rotate-180' : ''}`} />
                    </button>
                  </div>

                  {/* Email Preview Accordion */}
                  {expandedEmail === idx && (
                    <div className="mt-4 pt-4 border-t border-gray-300/50 animate-in fade-in slide-in-from-top-2">
                      <div className="bg-white rounded-lg p-4 border border-gray-200">
                        <h5 className="text-xs font-bold text-gray-500 uppercase mb-2">Email Preview</h5>
                        <div className="space-y-2 text-sm text-gray-700 leading-relaxed">
                          <p><span className="font-bold">From:</span> MicroFreelanceHub &lt;support@microfreelancehub.com&gt;</p>
                          <p><span className="font-bold">Subject:</span> {`Invoice Reminder - ${stage.title}`}</p>
                          <div className="bg-gray-50 rounded p-3 mt-3 border border-gray-200">
                            <p className="text-gray-700">{stage.snippet}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Status Indicator */}
          <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-xl">
            <p className="text-sm text-blue-800">
              <span className="font-bold">Current Status:</span> {projectStatus === 'paid' ? '✓ Invoice Paid - No emails will be sent' : dunningEnabled ? '⏱ Active - Emails will be sent on schedule' : '⏸ Paused - Dunning is disabled'}
            </p>
          </div>
        </div>
      </div>

      <PricingModal isOpen={showPricingModal} onClose={() => setShowPricingModal(false)} userId={userId} />
    </div>
  );
}

export default function EditProject() {

  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-gray-500 font-medium">Loading editor...</div>}>
      <EditProjectContent />
    </Suspense>
  );
}
