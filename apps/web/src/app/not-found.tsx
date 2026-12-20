import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function RootNotFound() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-4 py-16 font-sans text-foreground antialiased">
      <h1 className="text-3xl font-semibold tracking-tight">Page not found.</h1>
      <p className="mt-4 text-muted-foreground">
        That page does not exist or has moved.
      </p>
      <div className="mt-8">
        <Button asChild>
          <Link href="/en">Continue in English</Link>
        </Button>
      </div>
    </div>
  );
}