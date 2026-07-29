const ManagerTable = ({
  columns = [],
  rows = [],
  getRowKey,
  renderRow,
  emptyText = 'Không có dữ liệu.',
  className = ''
}) => {
  return (
    <div className={['overflow-hidden rounded-lg border border-outline-variant/50 bg-surface-container-lowest shadow-sm', className].join(' ')}>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="bg-surface-container text-on-surface-variant">
            <tr>
              {columns.map((column) => (
                <th key={column.key || column.label} className={['px-4 py-3 font-extrabold', column.className || ''].join(' ')}>
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/30">
            {rows.length > 0 ? (
              rows.map((row, index) => {
                if (renderRow) {
                  return renderRow(row, index);
                }

                return (
                  <tr key={getRowKey?.(row, index) || row.id || index} className="hover:bg-surface-container/50">
                    {columns.map((column) => (
                      <td key={column.key || column.label} className={['px-4 py-3 text-on-surface', column.cellClassName || ''].join(' ')}>
                        {column.render ? column.render(row, index) : row[column.key]}
                      </td>
                    ))}
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={Math.max(columns.length, 1)} className="px-4 py-10 text-center text-sm font-medium text-on-surface-variant">
                  {emptyText}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ManagerTable;
