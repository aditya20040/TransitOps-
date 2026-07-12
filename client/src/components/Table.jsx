import { Inbox } from 'lucide-react';

/**
 * Generic table.
 * columns: [{ key, label, render?: (row) => node, width? }]
 */
export default function Table({ columns, rows, loading, emptyMessage = 'No records found' }) {
  if (loading) {
    return (
      <div className="table-wrap">
        <div className="center-loader"><div className="spinner" /></div>
      </div>
    );
  }

  if (!rows || rows.length === 0) {
    return (
      <div className="table-wrap">
        <div className="table-empty">
          <Inbox size={28} style={{ marginBottom: 10, opacity: 0.5 }} />
          <div>{emptyMessage}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map(col => <th key={col.key} style={{ width: col.width }}>{col.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={row.id || i}>
              {columns.map(col => (
                <td key={col.key}>{col.render ? col.render(row) : (row[col.key] ?? '—')}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
