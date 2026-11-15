export default function Loading() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-live="polite">
      {/* Title & subtitle skeleton */}
      <div className="flex flex-col gap-2">
        <div
          className="animate-pulse rounded"
          style={{ width: 220, height: 28, backgroundColor: '#E2E8F0' }}
        />
        <div
          className="animate-pulse rounded"
          style={{ width: 360, height: 16, backgroundColor: '#F1F5F9' }}
        />
      </div>

      {/* 4 Stat KPI cards skeleton */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="stat-card flex flex-col justify-between"
            style={{ minHeight: 110 }}
          >
            <div>
              <div
                className="animate-pulse rounded"
                style={{ width: '45%', height: 12, backgroundColor: '#F1F5F9', marginBottom: 10 }}
              />
              <div
                className="animate-pulse rounded"
                style={{ width: '70%', height: 26, backgroundColor: '#E2E8F0' }}
              />
            </div>
            <div
              className="animate-pulse rounded"
              style={{ width: '55%', height: 11, backgroundColor: '#F8FAFC', marginTop: 12 }}
            />
          </div>
        ))}
      </div>

      {/* Main card skeleton */}
      <div
        className="rounded-xl p-6"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
        }}
      >
        <div className="mb-6 flex items-center justify-between">
          <div
            className="animate-pulse rounded"
            style={{ width: 180, height: 20, backgroundColor: '#E2E8F0' }}
          />
          <div
            className="animate-pulse rounded"
            style={{ width: 120, height: 32, backgroundColor: '#F1F5F9' }}
          />
        </div>

        {/* Table skeleton rows */}
        <div className="flex flex-col gap-3">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((row) => (
            <div
              key={row}
              className="flex items-center justify-between rounded px-3 py-3"
              style={{
                backgroundColor: row % 2 === 0 ? '#F8FAFC' : '#FFFFFF',
                border: '1px solid #F1F5F9',
              }}
            >
              <div
                className="animate-pulse rounded"
                style={{ width: '20%', height: 16, backgroundColor: '#E2E8F0' }}
              />
              <div
                className="animate-pulse rounded"
                style={{ width: '15%', height: 16, backgroundColor: '#F1F5F9' }}
              />
              <div
                className="animate-pulse rounded"
                style={{ width: '18%', height: 16, backgroundColor: '#F1F5F9' }}
              />
              <div
                className="animate-pulse rounded"
                style={{ width: '12%', height: 16, backgroundColor: '#E2E8F0' }}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
