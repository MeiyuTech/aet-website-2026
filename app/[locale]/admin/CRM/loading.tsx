import RecordsSkeleton from '@/components/crm/records-skeleton';
import crm from '@/components/crm/crm.module.css';
import s from '@/components/crm/loading.module.css';

export default function LoadingWorkspace() {
  return (
    <div className={crm.workspace}>
      <div className={crm.sidebar + ' ' + s.rail} aria-hidden="true">
        <i className={s.block + ' ' + s.brand} />
        <i className={s.block + ' ' + s.navLine} />
        <i className={s.block + ' ' + s.navLine} />
      </div>
      <div className={crm.mainShell}>
        <main className={crm.main + ' ' + crm.listMain}>
          <div className={s.shellHeading} aria-hidden="true"><i className={s.block} /></div>
          <div className={crm.tablePanel}><RecordsSkeleton label="Loading workspace" /></div>
        </main>
      </div>
    </div>
  );
}
