export default function DemoBanner() {
  return (
    <div className="fixed bottom-3 right-3 z-30 max-w-xs rounded-md border border-border bg-background px-3 py-2 text-xs shadow-md">
      Demo with sample data. Changes live in server memory and reset on restart;
      uploads and AI features are off.
    </div>
  );
}
