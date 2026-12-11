import { Vendors } from "./vendors";

export const revalidate = 3600;

// Server component that fetches vendors and renders them
export default async function Page() {
    return (
        <div className="mx-auto max-w-7xl px-4 pt-10 pb-20 md:px-8 md:pt-24 md:pb-24">
            <p className="text-sm font-semibold tracking-[0.2em] text-primary uppercase">
                Find vendors
            </p>
            <h1 className="mt-3 max-w-4xl font-display text-[2.75rem] leading-[1.05] font-medium tracking-tight sm:text-5xl md:text-7xl">
                Meet our 2026 vendors!
            </h1>
            <Vendors />
        </div>
    );
}
