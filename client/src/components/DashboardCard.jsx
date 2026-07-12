export default function DashboardCard({ label, value, icon: Icon, tone = 'accent', suffix = '' }) {
  return (
    <div className="dcard">
      <div className={`dcard-icon dcard-icon-${tone}`}>
        {Icon && <Icon size={18} strokeWidth={2.2} />}
      </div>
      <div className="dcard-value">{value}{suffix}</div>
      <div className="dcard-label">{label}</div>

      <style>{`
        .dcard {
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          padding: 18px;
          position: relative;
          overflow: hidden;
        }
        .dcard-icon {
          width: 34px; height: 34px;
          border-radius: 8px;
          display: flex; align-items: center; justify-content: center;
          margin-bottom: 14px;
        }
        .dcard-icon-accent { background: var(--accent-glow); color: var(--accent); }
        .dcard-icon-blue { background: rgba(79,143,247,0.12); color: var(--blue); }
        .dcard-icon-green { background: rgba(53,201,143,0.12); color: var(--green); }
        .dcard-icon-yellow { background: rgba(240,180,41,0.12); color: var(--yellow); }
        .dcard-icon-red { background: rgba(242,84,91,0.12); color: var(--red); }
        .dcard-icon-purple { background: rgba(157,123,245,0.12); color: var(--purple); }
        .dcard-value { font-family: var(--font-display); font-size: 26px; font-weight: 700; line-height: 1.1; }
        .dcard-label { font-size: 12.5px; color: var(--text-faint); margin-top: 6px; }
      `}</style>
    </div>
  );
}
