import { SelectVendor, vendorsTable } from "@/db/schema";
import { db } from "@/db/connection";
import { eq } from "drizzle-orm";
import { MapPin, User, Users } from "lucide-react";
import { FloorMapButton } from "./floor-map-button";

const SHOW_YEAR = 2026;

// Function to fetch this year's vendors
const getVendors = async () => {
    return db
        .select()
        .from(vendorsTable)
        .where(eq(vendorsTable.year, SHOW_YEAR));
};

// Function to determine the location based on the vendor location
const getLocation = (locationString: string) => {
    if (locationString.startsWith("G")) {
        return "Gym";
    } else if (locationString.startsWith("C")) {
        return "Large Cafe";
    } else if (locationString.startsWith("S")) {
        return "Small Cafe";
    }
    return "Unknown";
};

// Split "A/B" names into separate people. "Jim/Linda" + "Smith" means two
// people who share a last name; "Jim/Linda" + "Smith/Jones" pairs each first
// name with the last name in the same position.
const getOwners = (vendor: SelectVendor) => {
    const split = (name: string | null) =>
        (name ?? "")
            .split("/")
            .map((part) => part.trim())
            .filter(Boolean);
    const firstNames = split(vendor.first_name);
    const lastNames = split(vendor.last_name);
    if (firstNames.length === 0) {
        return lastNames.length ? [lastNames.join(" ")] : [];
    }
    return firstNames.map((first, i) => {
        // Fall back to the final last name when there are fewer of them.
        const last = lastNames[Math.min(i, lastNames.length - 1)];
        return last ? `${first} ${last}` : first;
    });
};

// Each person's name stays on one line; wrapping only happens between people.
const OwnerNames = ({ owners }: { owners: string[] }) =>
    owners.map((owner, i) => (
        <span key={i}>
            <span className="whitespace-nowrap">
                {owner}
                {i < owners.length - 1 && " &"}
            </span>
            {i < owners.length - 1 && " "}
        </span>
    ));

const ROOM_ORDER = ["Gym", "Large Cafe", "Small Cafe"];
const roomRank = (location: string) => {
    const index = ROOM_ORDER.indexOf(location);
    return index === -1 ? ROOM_ORDER.length : index;
};

const toAnchor =(location: string) => location.toLowerCase().replace(" ", "-");

export async function Vendors() {
    // Fetch vendors directly here in the server component
    const vendors: SelectVendor[] = await getVendors();

    let locationsToVendors: { [key: string]: SelectVendor[] } = {};
    vendors.forEach((vendor) => {
        const location = getLocation(vendor.location);
        if (!locationsToVendors[location]) {
            locationsToVendors[location] = [];
        }
        locationsToVendors[location].push(vendor);
    });

    // Natural sort within each room so "G-9" < "G-10,11" < "G-12".
    Object.values(locationsToVendors).forEach((roomVendors) =>
        roomVendors.sort((a, b) =>
            a.location.localeCompare(b.location, undefined, { numeric: true }),
        ),
    );

    // Fixed room order; anything unexpected (e.g. "Unknown") goes last.
    const locations = Object.keys(locationsToVendors).sort(
        (a, b) => roomRank(a) - roomRank(b),
    );

    return (
        <>
            <p className="mt-6 text-lg text-muted-foreground">
                {vendors.length} vendors across {locations.length}{" "}
                {locations.length === 1 ? "room" : "rooms"}
            </p>

            {/* Jump links: a single row that scrolls sideways on narrow screens. */}
            <nav className="-mx-4 mt-4 flex scrollbar-none gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0 [&::-webkit-scrollbar]:hidden">
                {locations.map((location) => (
                    <a
                        key={location}
                        href={`#${toAnchor(location)}`}
                        className="shrink-0 rounded-full border bg-card px-4 py-1.5 text-sm font-medium whitespace-nowrap transition-colors hover:border-primary/40 hover:bg-secondary"
                    >
                        {location}{" "}
                        <span className="text-muted-foreground">
                            {locationsToVendors[location].length}
                        </span>
                    </a>
                ))}
            </nav>

            {locations.map((location) => (
                <section
                    key={location}
                    id={toAnchor(location)}
                    className="mt-12 scroll-mt-20 md:mt-16"
                >
                    <div className="sticky top-16 z-10 -mx-4 flex items-center justify-between gap-4 border-b bg-background/85 px-4 py-4 backdrop-blur-xl md:-mx-8 md:px-8">
                        <div className="flex items-center gap-3">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                                <MapPin className="h-5 w-5" />
                            </span>
                            <h2 className="font-display text-3xl font-medium">
                                {location}
                            </h2>
                        </div>
                        <FloorMapButton location={location} />
                    </div>

                    <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {locationsToVendors[location].map((vendor) => {
                            const owners = getOwners(vendor);
                            const OwnerIcon = owners.length > 1 ? Users : User;
                            return (
                                <li
                                    key={vendor.id}
                                    className="flex flex-col justify-between gap-6 rounded-2xl border bg-card p-6 shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/5"
                                >
                                    <span className="text-xl leading-snug font-semibold">
                                        {vendor.vendor_name || (
                                            <OwnerNames owners={owners} />
                                        )}
                                    </span>
                                    <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
                                        <span className="flex min-w-0 items-start gap-1.5">
                                            <OwnerIcon className="mt-0.5 h-4 w-4 shrink-0" />
                                            <span>
                                                <OwnerNames owners={owners} />
                                            </span>
                                        </span>
                                        <span className="shrink-0 rounded-full bg-secondary px-2.5 py-0.5 font-mono text-xs font-semibold whitespace-nowrap text-foreground">
                                            {vendor.location}
                                        </span>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                </section>
            ))}
        </>
    );
}
