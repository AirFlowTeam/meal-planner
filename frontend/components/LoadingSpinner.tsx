export default function LoadingSpinner() {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <div className="w-12 h-12 border-4 border-gray-200 border-t-primary rounded-full animate-spin" />
      <p className="text-gray-500 text-sm">Пожалуйста, подождите...</p>
    </div>
  );
}
