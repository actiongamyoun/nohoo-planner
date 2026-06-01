import './UI.css';

export function Button({ children, variant = 'primary', size = 'md', icon, ...props }) {
  return (
    <button className={`btn btn-${variant} btn-${size}`} {...props}>
      {icon && <span className="btn-icon">{icon}</span>}
      {children}
    </button>
  );
}

export function NumberInput({ label, unit, value, onChange, suffix, hint, min, max, step }) {
  return (
    <div className="ipt">
      <div className="ipt-head">
        <label className="ipt-lbl">{label}</label>
        {unit && <span className="ipt-unit">{unit}</span>}
      </div>
      <div className="ipt-row">
        <input
          type="number"
          value={value}
          onChange={(e) => onChange(e.target.value === '' ? 0 : Number(e.target.value))}
          min={min}
          max={max}
          step={step || 1}
          inputMode="numeric"
        />
        {suffix && <span className="ipt-suffix">{suffix}</span>}
      </div>
      {hint && <div className="ipt-hint">{hint}</div>}
    </div>
  );
}

export function Slider({ label, value, min, max, step, onChange, format, unit }) {
  return (
    <div className="slider-card">
      <div className="slider-head">
        <span className="slider-name">{label}</span>
        <span className="slider-val">
          {format ? format(value) : value}
          {unit && <span className="slider-unit">{unit}</span>}
        </span>
      </div>
      <input
        type="range"
        value={value}
        min={min}
        max={max}
        step={step || 1}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

export function Toggle({ label, description, checked, onChange }) {
  return (
    <label className="toggle-row">
      <div className="toggle-text">
        <div className="toggle-label">{label}</div>
        {description && <div className="toggle-desc">{description}</div>}
      </div>
      <span className={`switch ${checked ? 'on' : ''}`}>
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className="switch-thumb" />
      </span>
    </label>
  );
}

export function ProgressBar({ value, max = 100, color, height = 8 }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="progress-bar" style={{ height }}>
      <div
        className="progress-fill"
        style={{
          width: `${pct}%`,
          background: color || 'var(--accent)',
        }}
      />
    </div>
  );
}

export function Badge({ children, variant = 'default' }) {
  return <span className={`badge badge-${variant}`}>{children}</span>;
}

export function StatCard({ label, value, unit, hint, emphasis }) {
  return (
    <div className={`stat-card ${emphasis ? 'emphasis' : ''}`}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">
        {value}
        {unit && <span className="stat-unit">{unit}</span>}
      </div>
      {hint && <div className="stat-hint">{hint}</div>}
    </div>
  );
}

export function InfoNote({ children, type = 'info' }) {
  return <div className={`info-note info-${type}`}>{children}</div>;
}
