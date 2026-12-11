import {label} from '@/lib/crm/contracts';
import {ApplicationActions} from './application-actions';
import {Badge,OfficeBadge} from './ui';
import { CaseDetailTabs } from './case-navigation';
import s from './crm.module.css';

export function CaseIdentity({id, name, office, statusHref}: {
  id: string; name: string; office: string | null; statusHref?: string;
}) {
  return <header className={s.caseIdentity}>
    <OfficeBadge office={office} large />
    <div className={s.identityText}>
      <h2>{name}</h2>
      <p><span>{id}</span><span>{office || 'Unassigned'}</span></p>
    </div>
    <ApplicationActions id={id} statusHref={statusHref} />
  </header>;
}

/** Shared presentation for live records and isolated test records. */
export function CaseDetailHeader({id,name,office,service,status,paymentStatus,caption,tabs,tab,onTab,statusHref}:{
 id:string;name:string;office:string|null;service:string;status:string;paymentStatus:string;caption:string;
 statusHref?:string;tabs:readonly string[];tab:string;onTab:(value:string)=>void;
}) {
 return <>
  <CaseIdentity id={id} name={name} office={office} statusHref={statusHref} />
  <div className={s.detailBadges}><Badge tone="blue">{service}</Badge><Badge>{label(status)}</Badge><Badge>{label(paymentStatus)}</Badge></div>
  <p className={s.helperText}>{caption}</p>
  <CaseDetailTabs tabs={tabs} tab={tab} onTab={onTab} />
 </>;
}
