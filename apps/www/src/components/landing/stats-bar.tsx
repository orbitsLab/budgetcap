export function StatsBar() {
  const stats = [
    { value: '₹14.2M+', label: 'Monthly Volume Tracked' },
    { value: '25,000+', label: 'Active Envelopes' },
    { value: '99.9%', label: 'Uptime & Real-time Sync' },
    { value: '4.9★', label: 'App Rating' },
  ];

  return (
    <div className="border-y border-border/60 bg-muted/30 py-12">
      <div className="container max-w-6xl px-4 sm:px-8 mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {stats.map((stat) => (
            <div key={stat.label} className="space-y-1">
              <div className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
                {stat.value}
              </div>
              <div className="text-xs sm:text-sm text-muted-foreground font-medium">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
