"use client";

import { useEffect, useState } from "react";
import { OutageZoneMap } from "@/components/OutageZoneMap";
import { CardSkeleton } from "@/components/StateViews";
import { TechnicianShell } from "@/components/TechnicianShell";
import { listOutages } from "@/lib/api";
import type { OutageZone } from "@/lib/types";

export default function TechnicianMapPage() {
  const [zones, setZones] = useState<OutageZone[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listOutages()
      .then(setZones)
      .finally(() => setLoading(false));
  }, []);

  return (
    <TechnicianShell title="Field Dispatch Map">
      <main className="px-gutter-md py-gutter-lg flex flex-col gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">
            Active Field Zones
          </h1>
          <p className="font-body text-body-sm text-on-surface-variant">
            Street &amp; satellite view with Google Maps navigation links
          </p>
        </div>
        {loading ? (
          <CardSkeleton lines={5} />
        ) : (
          <OutageZoneMap zones={zones} heightClass="h-[460px]" />
        )}
      </main>
    </TechnicianShell>
  );
}
