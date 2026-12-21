import { ToolGridSkeleton } from "@/components/ui/skeleton";

export default function BrowseLoading() {
  return (
    <main className="mx-auto max-w-[1100px] px-4 py-12">
      <div className="h-9 w-48 skel" />
      <div className="mt-8">
        <ToolGridSkeleton />
      </div>
    </main>
  );
}
