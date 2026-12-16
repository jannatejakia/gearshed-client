export default function Loading() {
  return (
    <div className="grid min-h-56 place-items-center" role="status">
      <span aria-hidden="true" className="loading loading-spinner loading-lg text-primary" />
      <span className="sr-only">Loading</span>
    </div>
  );
}
