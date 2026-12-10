import s from './loading.module.css';

export default function RecordsSkeleton({ label = 'Loading applications' }: { label?: string }) {
  return (
    <div role="status" className={s.records}>
      <span className={s.srOnly}>{label}</span>
      <div aria-hidden="true">
        <div className={s.columns}>{Array.from({ length: 7 }, (_, i) => <i key={i} />)}</div>
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className={s.record}>
            <i className={s.number} /><i className={s.date} />
            <div className={s.identity}><i /><i /></div>
            <div className={s.education}><i /><i /></div>
            <div className={s.service}><i /><i /></div>
            <i className={s.amount} /><i className={s.status} />
          </div>
        ))}
      </div>
    </div>
  );
}
