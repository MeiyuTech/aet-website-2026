import gpa from '@/components/crm/gpa-calculator.module.css';
import s from '@/components/crm/loading.module.css';

export default function LoadingCalculator() {
  return (
    <div className={gpa.page} role="status">
      <span className={s.srOnly}>Loading GPA calculator</span>
      <header className={gpa.header} aria-hidden="true">
        <img src="/brand/aet-logo-header.svg" width="230" height="53" alt="" />
        <i className={s.block} style={{ width: 72 }} />
      </header>
      <main className={gpa.main} aria-hidden="true">
        <div className={gpa.heading}>
          <i className={s.block + ' ' + s.gpaTitle} /><i className={s.block + ' ' + s.caption} />
        </div>
        <div className={gpa.grid}>
          <div className={gpa.card}>
            <i className={s.block + ' ' + s.formHeading} /><i className={s.block + ' ' + s.caption} />
            <i className={s.block + ' ' + s.field} /><i className={s.block + ' ' + s.action} />
          </div>
          <div className={gpa.card}>
            <i className={s.block + ' ' + s.formHeading} /><i className={s.block + ' ' + s.result} />
          </div>
        </div>
      </main>
    </div>
  );
}
