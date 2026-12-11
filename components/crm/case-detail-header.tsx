import { GlassButton } from '@/components/liquid-glass/glass-button';
import { label } from '@/lib/crm/contracts';
import { CopyApplicationId } from './application-actions';
import { CaseDetailTabs } from './case-navigation';
import { NewWindowIcon } from './new-window-icon';
import { OfficeBadge } from './ui';
import s from './crm.module.css';

type CaseDetailHeaderProps = {
  id: string;
  name: string;
  office: string | null;
  service: string;
  status: string;
  paymentStatus: string;
  caption?: string;
  statusHref?: string;
  tabs: readonly string[];
  tab: string;
  onTab: (value: string) => void;
};

export function CaseDetailHeader({
  id, name, office, service, status, paymentStatus, caption, statusHref, tabs, tab, onTab,
}: CaseDetailHeaderProps) {
  return <>
    <header className={s.caseIdentity} data-crm-glass-ui="">
      <OfficeBadge office={office} large />
      <div className={s.identityText}>
        <h2>{name}</h2>
        <p>{office || 'Unassigned'}</p>
      </div>
      {statusHref && (
        <GlassButton asChild size="sm" icon={<NewWindowIcon />} iconPosition="start" pull={false} className={s.statusShortcut}>
          <a href={statusHref} target="_blank" rel="noopener noreferrer">Status<span className={s.srOnly}> (opens in a new tab)</span></a>
        </GlassButton>
      )}
      <CopyApplicationId id={id} />
      <div className={s.caseStates}>
        <strong>{service}</strong>
        <span data-state={status}>{label(status)}</span>
        <span data-state={paymentStatus}>{label(paymentStatus)}</span>
      </div>
      {caption && <p className={s.caseCaption}>{caption}</p>}
    </header>
    <CaseDetailTabs tabs={tabs} tab={tab} onTab={onTab} />
  </>;
}
