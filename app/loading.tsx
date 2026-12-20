import { PageSkeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <main className="mx-auto max-w-[1100px] px-4 py-12">
      <PageSkeleton />
    </main>
  );
}
