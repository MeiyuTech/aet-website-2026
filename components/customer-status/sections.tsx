"use client";
import {useState} from 'react';
import {useTranslations} from 'next-intl';
import {FileManager} from '@/components/documents/file-manager';
import {Upload,CreditCard,Landmark,ArrowRight,Info,CheckCircle2} from 'lucide-react';
import type {Locale} from '@/i18n/routing';
import type {CustomerStatus} from '@/lib/customer-status/model';
import {sectionsCopy} from '@/lib/customer-status/sections-copy';
import { GlassNotices } from '@/components/liquid-glass/glass-notices';
import { StatusSection } from './status-section';
import s from './status.module.css';
import { FormalWorkflow } from './formal-workflow';
import { SavedServiceDetails, ConfirmationEmail } from './saved-details';
import { ApplicationReviewTemplate } from '@/components/application/review-template';
import { FeeTotal } from '@/components/application/review-fees';
import { DeliveryReview } from '@/components/application/report-delivery';
import { applicationCopy } from '@/lib/application/copy';
import { countryLabel } from '@/lib/legacy-application/countries';
export function StatusSections({record,locale,onBusyChange,onRefreshPayment}:{record:CustomerStatus;locale:Locale;onRefreshPayment:()=>Promise<void>;onBusyChange?:(busy:boolean)=>void}) {
 const t=sectionsCopy[locale];
 const documents=useTranslations('documents');
 const [method,setMethod]=useState('zelle'),[showZelle,setShowZelle]=useState(false);
 const portal=record.portalUrl;
 const money=record.amount===null?t.unknown:new Intl.NumberFormat(locale,{style:'currency',currency:'USD'}).format(record.amount/100);
 const openPortal=(label: string=t.portal)=>portal?<a className={s.portal} href={portal} target="_blank" rel="noreferrer">{label}<ArrowRight size={17}/></a>:null;
 const c = applicationCopy[locale];
 const missing = {en:'Not provided',zh:'未提供',es:'No proporcionado'}[locale];
 const emptyEducation = {en:'No education information provided.',zh:'未提供教育信息。',es:'No se proporcionó información académica.'}[locale];
 const purposeLabels: Record<string, string> = { other: c.purposeOther, education: c.purposeEducation, employment: c.purposeEmployment, uscis: c.purposeUscis };
 const pronounLabels: Record<string, string> = { mr: c.pronounsMr, ms: c.pronounsMs, mx: c.pronounsMx };
 const { client, evaluee } = record;
 const legacyContact: [string, string][] = [
   [t.clientFields[1], countryLabel(client.country.toUpperCase(), locale)], [t.clientFields[2], client.street],
   [t.clientFields[3], client.city], [t.clientFields[5], client.fax],
 ];
 return <>
  {record.workflow?.report && <FormalWorkflow record={record} locale={locale} part="report"/>}
  <StatusSection aria-labelledby="documents-heading">
   <div className={s.sectionHeading}><Upload size={24}/><h2 id="documents-heading">{t.upload}{record.office&&<> · {record.office}</>}</h2></div>
   <p>{t.intro}</p><div className={s.requirements}><strong>{t.requirements}</strong><ul><li>{t.degrees}</li><li>{t.translations}</li></ul></div>
   <div data-status-glass="" className={s.requirementsDisclosure}>
    <GlassNotices items={[{ value: 'official-records', label: t.requirementsLabel, title: t.licensure, body: t.licensureNote, closeLabel: t.closeRequirements }]} />
   </div>
   {record.documents?.state==='ready'
    ? <FileManager embedded uploadPanelId="status-upload" key={record.documents.token} token={record.documents.token} canUpload={record.documents.canUpload} onBusyChange={onBusyChange}/>
    : <p className={s.sectionNotice} role="status">{documents('errors.unavailable')}</p>}

  </StatusSection>
  {record.workflow?<FormalWorkflow record={record} locale={locale} part="payment" onRefreshPayment={onRefreshPayment}/>:<StatusSection aria-labelledby="payment-heading"><div className={s.sectionHeading}><CreditCard size={24}/><h2 id="payment-heading">{t.payment}</h2>{record.payment!=='paid'&&<span className={s.previewBadge}>{t.soon}</span>}</div>
   {record.payment==='paid'?<div className={s.paidState}><CheckCircle2 size={26}/><div><strong>{t.paid}</strong><p>{t.paidNote}</p></div></div>:<>
    <p className={s.sectionNotice}><Info size={17}/>{portal?t.paymentNotice:({en:'Payment is not connected for this application. No payment is requested here.',zh:'此申请尚未接通付款，此处无需支付。',es:'El pago no está conectado para esta solicitud. No se solicita ningún pago aquí.'}[locale])}</p>
    {showZelle?<div className={s.zellePanel}><h3>{t.zelleDetails}</h3><p>{t.zelleHelp}</p>{openPortal()}<button className={s.backButton} type="button" onClick={()=>setShowZelle(false)}>{t.back}</button></div>:<>
     <fieldset className={s.paymentMethods} disabled={!portal}><legend>{t.paymentIntro}</legend>{(['zelle','online'] as const).map(value=><label key={value} data-selected={method===value}><input type="radio" name="status-payment-method" value={value} checked={method===value} onChange={()=>setMethod(value)}/>{value==='zelle'?<Landmark size={22}/>:<CreditCard size={22}/>}<span><strong>{value==='zelle'?t.zelle:t.online}</strong><small>{value==='zelle'?t.zelleNote:t.onlineNote}</small></span></label>)}</fieldset>
     <div className={s.amountRow}><span>{t.total}</span><strong>{money}</strong></div>
     {record.amount===null&&<p>{t.pendingQuote}</p>}
     {!portal?<button type="button" className={s.unavailable} disabled>{t.soon}</button>:method==='zelle'?<button type="button" className={s.portal} onClick={()=>setShowZelle(true)}>{t.continueZelle}<ArrowRight size={17}/></button>:openPortal(t.continueOnline)}
    </>}
   </>}
  </StatusSection>}
  {!record.workflow?.report && <FormalWorkflow record={record} locale={locale} part="report"/>}
  {record.email&&<ConfirmationEmail key={record.id+record.email.state} id={record.id} email={record.email} locale={locale}/>}
  <ApplicationReviewTemplate locale={locale}
    contact={{ name: client.name, email: client.email, phone: client.phone, office: record.office }}
    extraContact={legacyContact.filter(([, value]) => value)}
    service={[
      [c.serviceLabel, record.details ? c.evaluation : record.services],
      [c.pronouns, pronounLabels[evaluee.pronouns] || evaluee.pronouns],
      [c.personHeading, [evaluee.first, evaluee.middle, evaluee.last].filter(Boolean).join(' ')],
      [c.dateOfBirth, evaluee.birth], [c.purpose, purposeLabels[client.purpose.replace(/^evaluation-/, '')] || client.purpose],
    ]}
    education={record.educations} emptyEducation={emptyEducation} notes={client.notes}
    delivery={record.details
      ? <DeliveryReview locale={locale} value={record.details.delivery} email={client.email || missing} />
      : <p>{t.delivery} · {missing}</p>}
    fees={<>
      {record.details ? <SavedServiceDetails record={record} locale={locale} />
        : <FeeTotal label={t.total} amount={money} />}
      {!record.workflow?.confirmedQuote && <p>{t.quote}</p>}
    </>}
  />
 </>;
}
